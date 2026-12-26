import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * React Native speaks "radio button, unchecked" for a radio row and looks its translation up in a
 * bundle named `RCTI18nStrings`, which its public release ships empty. The app's own iOS module
 * carries the Turkish words, under the keys React Native computes from the English ones.
 */
const root = process.cwd();
const MODULE = path.join(root, 'modules/deck-shortcuts/ios');
const VIEW = path.join(root, 'node_modules/react-native/React/Fabric/Mounting/ComponentViews/View/RCTViewComponentView.mm');

const MASK = (1n << 64n) - 1n;
const P1 = 11400714785074694791n;
const P2 = 14029467366897019727n;
const P3 = 1609587929392839161n;
const P4 = 9650029242287828579n;
const P5 = 2870177450012600261n;
const rotl = (value: bigint, bits: bigint) => ((value << bits) | (value >> (64n - bits))) & MASK;
const round = (acc: bigint, input: bigint) => (rotl((acc + input * P2) & MASK, 31n) * P1) & MASK;

/** xxHash64 with seed 0, as React/FBXXHashUtils.h computes it. */
function xxHash64(text: string): bigint {
    const data = Buffer.from(text, 'utf8');
    let at = 0;
    let hash: bigint;
    if (data.length >= 32) {
        const lanes = [(P1 + P2) & MASK, P2, 0n, (-P1) & MASK];
        for (; at + 32 <= data.length; at += 32) {
            for (let lane = 0; lane < 4; lane++) lanes[lane] = round(lanes[lane], data.readBigUInt64LE(at + lane * 8));
        }
        hash = (rotl(lanes[0], 1n) + rotl(lanes[1], 7n) + rotl(lanes[2], 12n) + rotl(lanes[3], 18n)) & MASK;
        for (const lane of lanes) hash = ((hash ^ round(0n, lane)) * P1 + P4) & MASK;
    } else {
        hash = P5;
    }
    hash = (hash + BigInt(data.length)) & MASK;
    for (; at + 8 <= data.length; at += 8) hash = (rotl(hash ^ round(0n, data.readBigUInt64LE(at)), 27n) * P1 + P4) & MASK;
    if (at + 4 <= data.length) {
        hash = (rotl(hash ^ ((BigInt(data.readUInt32LE(at)) * P1) & MASK), 23n) * P2 + P3) & MASK;
        at += 4;
    }
    for (; at < data.length; at++) hash = (rotl(hash ^ ((BigInt(data[at]) * P5) & MASK), 11n) * P1) & MASK;
    hash = ((hash ^ (hash >> 33n)) * P2) & MASK;
    hash = ((hash ^ (hash >> 29n)) * P3) & MASK;
    return hash ^ (hash >> 32n);
}

function stringKey(text: string, description: string): string {
    const symbols = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
    let number = xxHash64(`${text}|${description}`) & 0xffffffffffffn;
    let key = '';
    do {
        key = symbols[Number(number % 64n)] + key;
        number /= 64n;
    } while (number > 0n);
    return key;
}

function readStrings(locale: string): Record<string, string> {
    const file = fs.readFileSync(path.join(MODULE, `strings/${locale}.lproj/Localizable.strings`), 'utf8');
    return Object.fromEntries([...file.matchAll(/^"([^"]+)" = "([^"]+)";$/gm)].map((match) => [match[1], match[2]]));
}

describe('native accessibility strings', () => {
    const spoken = [...fs.readFileSync(VIEW, 'utf8').matchAll(/RCTLocalizedString\(\s*"([^"]*)",\s*"([^"]*)"/g)]
        .map((match) => ({ text: match[1], key: stringKey(match[1], match[2]) }));

    it('has a Turkish word for every state React Native speaks', () => {
        const turkish = readStrings('tr');
        expect(spoken.map(({ text }) => text)).toContain('radio button');
        expect(spoken.filter(({ key }) => !turkish[key])).toEqual([]);
        expect(Object.keys(turkish).sort()).toEqual(spoken.map(({ key }) => key).sort());
    });

    it('leaves English to React Native and is packaged under the name it looks up', () => {
        // Without an English folder iOS would fall back to the Turkish one on an English iPhone.
        expect(readStrings('en')).toEqual({});
        expect(fs.readFileSync(path.join(MODULE, 'DeckShortcuts.podspec'), 'utf8'))
            .toContain("s.resource_bundles = { 'RCTI18nStrings' => ['strings/*.lproj'] }");
        expect(fs.readFileSync(path.join(root, 'node_modules/react-native/React/I18n/RCTLocalizedString.mm'), 'utf8'))
            .toContain('@"RCTI18nStrings"');
    });
});
