import { SYNC_KINDS } from '../lib/syncContract.ts';
import type { SyncKind } from '../lib/syncContract.ts';

/*
 * What the app sends to the account server, in Apple's terms. `npm run verify:ios` and
 * `lib/privacyManifest.test.ts` compare it with app.json, so a declaration cannot be dropped while
 * the code still sends the data, and a new kind of synced object fails until it is classified here.
 *
 * The constants are Apple's own, including the lowercase "or" in `PhotosorVideos`:
 * https://developer.apple.com/documentation/bundleresources/app-privacy-configuration/nsprivacycollecteddatatypes/nsprivacycollecteddatatype
 * Definitions: https://developer.apple.com/app-store/app-privacy-details/
 */

const PREFIX = 'NSPrivacyCollectedDataType';
const APP_FUNCTIONALITY = 'NSPrivacyCollectedDataTypePurposeAppFunctionality';

/** Data types without Apple's prefix, with the names App Store Connect shows for them. */
export const APP_PRIVACY_LABELS = {
    Name: 'Contact Info › Name',
    EmailAddress: 'Contact Info › Email Address',
    PhotosorVideos: 'User Content › Photos or Videos',
    AudioData: 'User Content › Audio Data',
    OtherUserContent: 'User Content › Other User Content',
    UserID: 'Identifiers › User ID',
    DeviceID: 'Identifiers › Device ID',
    ProductInteraction: 'Usage Data › Product Interaction',
    PurchaseHistory: 'Purchases › Purchase History',
} as const;

export type CollectedDataType = keyof typeof APP_PRIVACY_LABELS;

/** Every account (lib/accountContract.ts); Google and Apple sign-in hand over the same three. */
const ACCOUNT_DATA: readonly CollectedDataType[] = ['Name', 'EmailAddress', 'UserID'];

/** The random id each syncing device sends (SYNC_DEVICE_HEADER). */
const SYNC_DEVICE_DATA: readonly CollectedDataType[] = ['DeviceID'];

/** The files notes use (lib/mediaContract.ts). */
const MEDIA_DATA: readonly CollectedDataType[] = ['PhotosorVideos', 'AudioData'];

/** What each kind of synced object holds. Answers and study sessions say how the app is used. */
export const SYNC_KIND_DATA: Record<SyncKind, readonly CollectedDataType[]> = {
    ntype: ['OtherUserContent'],
    preset: ['OtherUserContent'],
    cpreset: ['OtherUserContent'],
    deck: ['OtherUserContent'],
    cdeck: ['OtherUserContent'],
    note: ['OtherUserContent'],
    cnote: ['OtherUserContent'],
    card: ['OtherUserContent', 'ProductInteraction'],
    ccard: ['ProductInteraction'],
    rev: ['ProductInteraction'],
    sess: ['OtherUserContent', 'ProductInteraction'],
    set: ['OtherUserContent', 'ProductInteraction'],
};

export interface PrivacyBuild {
    /** The build sells the card pack: RevenueCat and the account server then learn of a purchase. */
    paymentRequired: boolean;
}

/** The types the app must declare: no fewer, no more. */
export function collectedDataTypes({ paymentRequired }: PrivacyBuild): CollectedDataType[] {
    return [...new Set<CollectedDataType>([
        ...ACCOUNT_DATA,
        ...SYNC_DEVICE_DATA,
        ...MEDIA_DATA,
        ...Object.values(SYNC_KIND_DATA).flat(),
        ...(paymentRequired ? ['PurchaseHistory' as const] : []),
    ])];
}

interface DeclaredType {
    NSPrivacyCollectedDataType?: unknown;
    NSPrivacyCollectedDataTypeLinked?: unknown;
    NSPrivacyCollectedDataTypeTracking?: unknown;
    NSPrivacyCollectedDataTypePurposes?: unknown;
}

export interface PrivacyManifest {
    NSPrivacyTracking?: unknown;
    NSPrivacyTrackingDomains?: unknown;
    NSPrivacyCollectedDataTypes?: readonly DeclaredType[];
}

/** What is wrong with app.json's manifest, as sentences; empty when it matches the code. */
export function privacyManifestProblems(
    manifest: PrivacyManifest | undefined,
    build: PrivacyBuild,
    syncKinds: readonly string[] = SYNC_KINDS,
): string[] {
    const problems: string[] = [];
    for (const kind of syncKinds) {
        if (!Object.prototype.hasOwnProperty.call(SYNC_KIND_DATA, kind)) {
            problems.push(`Sync sends "${kind}" objects that scripts/privacyManifest.ts does not classify`);
        }
    }

    const declared = manifest?.NSPrivacyCollectedDataTypes ?? [];
    const names = declared.map((entry) => String(entry.NSPrivacyCollectedDataType));
    const expected = collectedDataTypes(build).map((type) => `${PREFIX}${type}`);
    for (const name of expected) {
        if (!names.includes(name)) problems.push(`Privacy manifest does not declare ${name}, which the app collects`);
    }
    for (const [index, name] of names.entries()) {
        if (names.indexOf(name) !== index) problems.push(`Privacy manifest declares ${name} twice`);
        else if (!expected.includes(name)) problems.push(`Privacy manifest declares ${name}, which nothing in scripts/privacyManifest.ts collects`);
    }
    for (const entry of declared) {
        const name = String(entry.NSPrivacyCollectedDataType);
        if (entry.NSPrivacyCollectedDataTypeLinked !== true) problems.push(`${name} is stored with the account, so it must be linked to the user`);
        if (entry.NSPrivacyCollectedDataTypeTracking !== false) problems.push(`${name} must say it is not used for tracking`);
        if (JSON.stringify(entry.NSPrivacyCollectedDataTypePurposes) !== JSON.stringify([APP_FUNCTIONALITY])) {
            problems.push(`${name} must have App Functionality as its only purpose`);
        }
    }
    if (manifest?.NSPrivacyTracking !== false) problems.push('Privacy tracking declaration must be explicit');
    if (!Array.isArray(manifest?.NSPrivacyTrackingDomains) || manifest.NSPrivacyTrackingDomains.length > 0) {
        problems.push('The app tracks nobody, so NSPrivacyTrackingDomains must be an empty list');
    }
    return problems;
}

/** Collected types that a generated ios/<app>/PrivacyInfo.xcprivacy is missing. */
export function missingFromNativeManifest(xml: string, build: PrivacyBuild): string[] {
    return collectedDataTypes(build)
        .map((type) => `${PREFIX}${type}`)
        .filter((name) => !xml.includes(`<string>${name}</string>`));
}
