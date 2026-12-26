import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    APP_PRIVACY_LABELS,
    collectedDataTypes,
    missingFromNativeManifest,
    privacyManifestProblems,
    type PrivacyManifest,
} from '../scripts/privacyManifest';
import { SYNC_KINDS } from './syncContract';

const read = (file: string) => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
const manifest = JSON.parse(read('app.json')).expo.ios.privacyManifests as Required<PrivacyManifest>;
const build = { paymentRequired: false };
const without = (type: string): PrivacyManifest => ({
    ...manifest,
    NSPrivacyCollectedDataTypes: manifest.NSPrivacyCollectedDataTypes
        .filter((entry) => entry.NSPrivacyCollectedDataType !== `NSPrivacyCollectedDataType${type}`),
});

describe('iOS privacy manifest', () => {
    it('declares exactly what the account and its sync send', () => {
        expect(privacyManifestProblems(manifest, build)).toEqual([]);
    });

    it.each(collectedDataTypes(build))('fails when %s is dropped', (type) => {
        expect(privacyManifestProblems(without(type), build))
            .toEqual([`Privacy manifest does not declare NSPrivacyCollectedDataType${type}, which the app collects`]);
    });

    it('fails when a new kind of object syncs without being classified', () => {
        expect(privacyManifestProblems(manifest, build, [...SYNC_KINDS, 'location'])).toHaveLength(1);
    });

    it('rejects a misspelled constant, tracking and a second purpose', () => {
        const [first, ...rest] = manifest.NSPrivacyCollectedDataTypes;
        const change = (entry: object) => privacyManifestProblems({ ...manifest, NSPrivacyCollectedDataTypes: [{ ...first, ...entry }, ...rest] }, build);
        expect(change({ NSPrivacyCollectedDataType: 'NSPrivacyCollectedDataTypeFullName' })).toHaveLength(2);
        expect(change({ NSPrivacyCollectedDataTypeTracking: true })).toHaveLength(1);
        expect(change({ NSPrivacyCollectedDataTypeLinked: false })).toHaveLength(1);
        expect(change({ NSPrivacyCollectedDataTypePurposes: ['NSPrivacyCollectedDataTypePurposeAnalytics'] })).toHaveLength(1);
        expect(privacyManifestProblems({ ...manifest, NSPrivacyTracking: true }, build)).toHaveLength(1);
    });

    it('asks for Purchase History once a build sells the card pack', () => {
        expect(privacyManifestProblems(manifest, { paymentRequired: true }))
            .toEqual(['Privacy manifest does not declare NSPrivacyCollectedDataTypePurchaseHistory, which the app collects']);
    });

    it('finds a generated native manifest that predates the declaration', () => {
        const xml = collectedDataTypes(build).map((type) => `<string>NSPrivacyCollectedDataType${type}</string>`).join('');
        expect(missingFromNativeManifest(xml, build)).toEqual([]);
        expect(missingFromNativeManifest(xml.replace('<string>NSPrivacyCollectedDataTypeAudioData</string>', ''), build))
            .toEqual(['NSPrivacyCollectedDataTypeAudioData']);
    });
});

describe('privacy texts', () => {
    it('the App Privacy answers list every declared type', () => {
        const answers = read('docs/app-store/iap-and-review.md');
        for (const type of collectedDataTypes(build)) {
            expect(answers).toContain(`| ${APP_PRIVACY_LABELS[type]} | \`NSPrivacyCollectedDataType${type}\` |`);
        }
    });

    it('nothing says that study data never leaves the device', () => {
        const texts = ['docs/app-store/iap-and-review.md', 'docs/privacy.html', 'README.md', 'website/src/pages/gizlilik.astro']
            .map((file) => read(file).replace(/\s+/g, ' ')).join('\n');
        for (const claim of [
            /cihazdan çıkmaz/i,
            /tarafımıza aktarılmaz/i,
            /bu medya cihazınızda kalır/i,
            /this media remains on your device/i,
            /are not synchronized/i,
        ]) expect(texts).not.toMatch(claim);
    });
});
