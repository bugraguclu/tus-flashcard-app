import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hasLegalIdentityPlaceholders } from './legal-identity.mjs';
import { missingFromNativeManifest, privacyManifestProblems } from './privacyManifest.ts';
import { validateSourceRegistry } from './referenceAudit.ts';

const app = JSON.parse(fs.readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const eas = JSON.parse(fs.readFileSync(new URL('../eas.json', import.meta.url), 'utf8'));
const sources = JSON.parse(fs.readFileSync(new URL('../docs/anki-reference-sources.json', import.meta.url), 'utf8'));
const failures = [];
const warnings = [];
const requireValue = (condition, message) => { if (!condition) failures.push(message); };
const projectRoot = fileURLToPath(new URL('..', import.meta.url));
const appStoreReleaseCheck = process.argv.includes('--app-store');
const WIDGET = { appGroup: `group.${app.ios?.bundleIdentifier}` };
const privacyBuild = { paymentRequired: eas.build?.production?.env?.EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED === 'true' };

function readProjectFile(relativePath) {
    return fs.readFileSync(path.join(projectRoot, relativePath), 'utf8');
}

function plistHasBoolean(contents, key, expected) {
    const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const booleanTag = expected ? 'true' : 'false';
    return new RegExp(`<key>\\s*${escapedKey}\\s*</key>\\s*<${booleanTag}\\s*/>`).test(contents);
}

function verifyGeneratedNativeIos() {
    const iosRoot = path.join(projectRoot, 'ios');
    if (!fs.existsSync(iosRoot)) return;

    const appDirectories = fs.readdirSync(iosRoot, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && !['Pods', 'TusAnkimWidget'].includes(entry.name))
        .map((entry) => path.join(iosRoot, entry.name));
    const nativeAppDirectory = appDirectories.find((directory) => fs.existsSync(path.join(directory, 'Info.plist')));

    requireValue(Boolean(nativeAppDirectory), 'Generated ios project is missing the application Info.plist');
    if (!nativeAppDirectory) return;

    const infoPlist = fs.readFileSync(path.join(nativeAppDirectory, 'Info.plist'), 'utf8');
    // A pinned Light trait leaves keyboards, form sheets and native scroll indicators white
    // while the app renders its dark palette, so the shipped plist must not carry one.
    requireValue(
        !/<key>\s*UIUserInterfaceStyle\s*<\/key>\s*<string>\s*Light\s*<\/string>/.test(infoPlist),
        'Generated iOS Info.plist must not force the Light interface style while dark mode ships',
    );
    requireValue(plistHasBoolean(infoPlist, 'NSAllowsArbitraryLoads', false), 'Generated iOS Info.plist must disable arbitrary network loads');
    requireValue(plistHasBoolean(infoPlist, 'NSAllowsLocalNetworking', false), 'Generated iOS Info.plist must disable local-network access');
    requireValue(plistHasBoolean(infoPlist, 'LSSupportsOpeningDocumentsInPlace', false), 'Generated iOS Info.plist must declare copied import handling');
    requireValue(
        infoPlist.includes('<key>NSPhotoLibraryAddUsageDescription</key>'),
        'Generated iOS Info.plist is missing NSPhotoLibraryAddUsageDescription; regenerate it with npx expo prebuild --platform ios',
    );
    requireValue(infoPlist.includes('<string>com.tusankim.apkg</string>'), 'Generated iOS Info.plist is missing .apkg Files hand-off');
    requireValue(infoPlist.includes('<string>com.tusankim.colpkg</string>'), 'Generated iOS Info.plist is missing .colpkg Files hand-off');
    for (const extension of ['apkg', 'colpkg']) {
        requireValue(
            infoPlist.includes(`<string>application/vnd.tusankim.${extension}</string>`),
            `Generated iOS Info.plist is missing the .${extension} picker MIME type; regenerate it with npx expo prebuild --platform ios`,
        );
    }

    // An iPad window can be resized and turned any way; App Store Connect rejects a multitasking
    // iPad app (ITMS-90474) without all four orientations. The iPhone list must stay upright.
    requireValue(plistHasBoolean(infoPlist, 'UIRequiresFullScreen', false), 'Generated iOS Info.plist must allow resizable iPad windows');
    const orientations = (key) => infoPlist.match(new RegExp(`<key>\\s*${key}\\s*</key>\\s*<array>([\\s\\S]*?)</array>`))?.[1] ?? '';
    for (const orientation of ['Portrait', 'PortraitUpsideDown', 'LandscapeLeft', 'LandscapeRight']) {
        requireValue(
            orientations('UISupportedInterfaceOrientations~ipad').includes(`<string>UIInterfaceOrientation${orientation}</string>`),
            `Generated iOS Info.plist is missing the iPad orientation ${orientation}; regenerate it with npx expo prebuild --platform ios`,
        );
    }
    requireValue(!orientations('UISupportedInterfaceOrientations').includes('Landscape'), 'iPhone must stay portrait in the generated iOS Info.plist');

    requireValue(plistHasBoolean(infoPlist, 'NSSupportsLiveActivities', true), 'Generated iOS Info.plist must support Live Activities (the Kronometre on the lock screen)');
    requireValue(infoPlist.includes(`<string>${WIDGET.appGroup}</string>`), 'Generated iOS Info.plist does not name the widget app group; regenerate it with npx expo prebuild --platform ios');
    // An ios/ folder generated before a declaration changed is stale, not wrong in the repository:
    // it only stops an App Store check.
    const nativePrivacyManifest = path.join(nativeAppDirectory, 'PrivacyInfo.xcprivacy');
    const undeclared = missingFromNativeManifest(
        fs.existsSync(nativePrivacyManifest) ? fs.readFileSync(nativePrivacyManifest, 'utf8') : '',
        privacyBuild,
    );
    if (undeclared.length > 0) {
        const message = `Generated PrivacyInfo.xcprivacy does not declare ${undeclared.join(', ')}; it was generated before app.json changed`;
        if (appStoreReleaseCheck) failures.push(message);
        else warnings.push(message);
    }

    const entitlementFile = fs.readdirSync(nativeAppDirectory)
        .find((fileName) => fileName.endsWith('.entitlements'));
    requireValue(Boolean(entitlementFile), 'Generated iOS project is missing application entitlements');
    if (entitlementFile) {
        const entitlements = fs.readFileSync(path.join(nativeAppDirectory, entitlementFile), 'utf8');
        requireValue(
            entitlements.includes('<key>com.apple.developer.default-data-protection</key>')
                && entitlements.includes('<string>NSFileProtectionComplete</string>'),
            'Generated iOS entitlements must enable NSFileProtectionComplete',
        );
        requireValue(entitlements.includes(`<string>${WIDGET.appGroup}</string>`), 'Generated iOS entitlements are missing the widget app group');
    }

    const widgetDirectory = path.join(iosRoot, 'TusAnkimWidget');
    requireValue(fs.existsSync(path.join(widgetDirectory, 'Info.plist')), 'Generated ios project is missing the widget extension; regenerate it with npx expo prebuild --platform ios');
    const projectDirectory = fs.readdirSync(iosRoot).find((name) => name.endsWith('.xcodeproj'));
    const project = projectDirectory ? fs.readFileSync(path.join(iosRoot, projectDirectory, 'project.pbxproj'), 'utf8') : '';
    requireValue(project.includes('TusAnkimWidget.appex in Copy Files'), 'Generated ios project does not embed the widget extension');
}

/**
 * The widget extension and the app must name the same app group, or the widget stays empty with no
 * error anywhere, and its bundle identifier must sit under the app's, or the store refuses the
 * build. Only the one snapshot file may be readable on a locked phone.
 */
function verifyWidgetExtension() {
    const plugin = plugins.find((entry) => Array.isArray(entry) && entry[0] === './modules/study-widget/app.plugin.js');
    requireValue(plugin?.[1]?.bundleIdentifier === `${app.ios?.bundleIdentifier}.widget`, 'The widget bundle identifier must be the app identifier followed by .widget');
    requireValue(plugin?.[1]?.appGroup === WIDGET.appGroup, 'The widget app group must be group. followed by the app identifier');

    const store = readProjectFile('modules/study-widget/ios/StudyWidgetStore.swift');
    requireValue(store.includes('.completeFileProtectionUntilFirstUserAuthentication'), 'The widget snapshot must stay readable while the phone is locked');
    const module = readProjectFile('modules/study-widget/ios/StudyWidgetModule.swift');
    requireValue(module.includes('pushType: nil'), 'The Kronometre Live Activity must not register for push updates');
    const widgetSources = ['StudyWidgetBundle', 'StudySnapshot', 'StudyWidget', 'StudyWidgetView', 'StudyLiveActivity'];
    for (const name of widgetSources) {
        requireValue(fs.existsSync(path.join(projectRoot, 'modules/study-widget/widget', `${name}.swift`)), `Missing widget source: ${name}.swift`);
    }
}

requireValue(typeof app.ios?.bundleIdentifier === 'string' && app.ios.bundleIdentifier.length > 0, 'Missing iOS bundle identifier');
requireValue(typeof app.ios?.buildNumber === 'string' && app.ios.buildNumber.length > 0, 'Missing iOS build number');
requireValue(app.ios?.supportsTablet === true, 'iPad is a release target, so ios.supportsTablet must be true');
requireValue(!app.ios?.requireFullScreen, 'iPad windows must stay resizable: remove ios.requireFullScreen');
requireValue(app.orientation === 'portrait', 'iPhone must stay portrait');
requireValue(app.ios?.config?.usesNonExemptEncryption === false, 'Encryption export declaration must be explicit');
// Everything the account and its sync send must be declared; scripts/privacyManifest.ts says what that is.
failures.push(...privacyManifestProblems(app.ios?.privacyManifests, privacyBuild));
requireValue(Array.isArray(app.platforms) && app.platforms.includes('ios') && !app.platforms.includes('android'), 'Only iOS may be a release platform');
requireValue(app.ios?.entitlements?.['com.apple.developer.default-data-protection'] === 'NSFileProtectionComplete', 'Complete iOS file protection is required');
requireValue(app.ios?.infoPlist?.NSAppTransportSecurity?.NSAllowsArbitraryLoads === false, 'Arbitrary network loads must stay disabled');
requireValue(app.ios?.infoPlist?.NSAppTransportSecurity?.NSAllowsLocalNetworking === false, 'Local-network access must stay disabled');
requireValue(app.ios?.infoPlist?.LSSupportsOpeningDocumentsInPlace === false, 'Imported files must be copied instead of edited in place');
requireValue(app.ios?.infoPlist?.NSUserActivityTypes?.includes('com.tusankim.deck-shortcut'), 'Deck Shortcuts user activity is missing');
// The whiteboard's Save hands a PNG to the share sheet, whose Save Image crashes the app when
// this purpose string is absent.
requireValue(
    typeof app.ios?.infoPlist?.NSPhotoLibraryAddUsageDescription === 'string'
        && app.ios.infoPlist.NSPhotoLibraryAddUsageDescription.trim().length > 0,
    'Save Image in the share sheet needs NSPhotoLibraryAddUsageDescription',
);

// The app ships a Light/Dark/System preference, and ThemeGate pushes the explicit choices to
// UIKit via Appearance.setColorScheme. That override is only honoured when the process itself
// is allowed to adopt a dark trait.
requireValue(app.userInterfaceStyle === 'automatic', 'Dark mode ships, so userInterfaceStyle must be "automatic"');

const plugins = app.plugins ?? [];
const pluginNames = plugins.map((plugin) => Array.isArray(plugin) ? plugin[0] : plugin);
for (const required of ['expo-router', 'expo-sqlite', 'expo-image-picker', 'expo-audio', 'expo-notifications', 'expo-splash-screen']) {
    requireValue(pluginNames.includes(required), `Missing required Expo plugin: ${required}`);
}

// The launch image is held until startup finishes, so it must come from the plugin (which also
// carries the dark variant) rather than the legacy top-level key.
requireValue(app.splash === undefined, 'Configure the splash screen through the expo-splash-screen plugin, not the legacy "splash" key');
const splashPlugin = plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-splash-screen');
requireValue(
    typeof splashPlugin?.[1]?.backgroundColor === 'string' && typeof splashPlugin?.[1]?.dark?.backgroundColor === 'string',
    'Splash screen needs both a light and a dark background colour',
);

const documentTypes = app.ios?.infoPlist?.CFBundleDocumentTypes ?? [];
const declaredTypes = new Set(documentTypes.flatMap((entry) => entry.LSItemContentTypes ?? []));
requireValue(declaredTypes.has('com.tusankim.apkg'), 'iOS Files hand-off is missing .apkg');
requireValue(declaredTypes.has('com.tusankim.colpkg'), 'iOS Files hand-off is missing .colpkg');
requireValue(documentTypes.every((entry) => entry.CFBundleTypeRole === 'Viewer'), 'Imported iOS files must use the Viewer role');

failures.push(...validateSourceRegistry(sources));
for (const doc of sources.requiredDocs ?? []) {
    requireValue(fs.existsSync(new URL(`../${doc}`, import.meta.url)), `Missing required compatibility document: ${doc}`);
}

const publicPagePaths = ['docs/index.html', 'docs/privacy.html', 'docs/support.html', 'docs/terms.html'];
for (const pagePath of publicPagePaths) {
    requireValue(fs.existsSync(path.join(projectRoot, pagePath)), `Missing App Store public page: ${pagePath}`);
}

const productionPaymentRequired = eas.build?.production?.env?.EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED;
const previewPaymentRequired = eas.build?.preview?.env?.EXPO_PUBLIC_BKA_CATALOG_PAYMENT_REQUIRED;
requireValue(productionPaymentRequired === previewPaymentRequired, 'Preview and production catalog payment modes must match for release QA');

if (productionPaymentRequired === 'false') {
    const activeDeliveryText = [
        readProjectFile('docs/app-store/metadata-tr.md'),
        readProjectFile('docs/support.html'),
    ].join('\n');
    const paidClaims = [
        /tek ödeme/i,
        /tek seferlik satın alma/i,
        /satın almayı geri yükle/i,
        /Apple processes payments/i,
        /restore purchase/i,
    ];
    for (const pattern of paidClaims) {
        requireValue(!pattern.test(activeDeliveryText), `Payment-disabled release material still contains an active paid-flow claim: ${pattern}`);
    }
}

const legalPages = [readProjectFile('docs/privacy.html'), readProjectFile('docs/app-store/metadata-tr.md')].join('\n');
if (hasLegalIdentityPlaceholders(legalPages)) {
    const message = 'App Store legal identity still contains publisher/address/contact placeholders';
    if (appStoreReleaseCheck) failures.push(message);
    else warnings.push(`${message}; run npm run verify:app-store before submission`);
}

/**
 * The paid catalog must reach the store as the encrypted container, never as a readable .apkg.
 * A build that ships the plain package hands the whole product to anyone who unzips the IPA.
 */
function verifyCatalogAtRest() {
    const packedPath = path.join(projectRoot, 'assets/catalog/bka-tus-complete.tuspack');
    const masterPath = path.join(projectRoot, 'assets/catalog/bka-tus-complete.apkg');

    if (!fs.existsSync(packedPath)) {
        failures.push('Missing assets/catalog/bka-tus-complete.tuspack; run npm run pack:catalog');
        return;
    }

    const header = Buffer.alloc(8);
    const handle = fs.openSync(packedPath, 'r');
    try {
        fs.readSync(handle, header, 0, 8, 0);
    } finally {
        fs.closeSync(handle);
    }
    requireValue(header.toString('latin1') === 'TUSPACK1', 'Packed catalog is not a TUSPACK container; run npm run pack:catalog');

    // Only the container may be bundled: a second require would make Metro ship the plain
    // package alongside it, which is exactly what the container exists to prevent.
    const assetModule = readProjectFile('lib/bkaCatalogAsset.ts');
    requireValue(
        !/require\([^)]*\.apkg['"]\)/.test(assetModule),
        'lib/bkaCatalogAsset.ts must not require the plain .apkg; that bundles the readable catalog',
    );

    if (fs.existsSync(masterPath) && fs.statSync(masterPath).mtimeMs > fs.statSync(packedPath).mtimeMs) {
        failures.push('Catalog master .apkg is newer than the packed container; run npm run pack:catalog');
    }
}

verifyCatalogAtRest();
verifyWidgetExtension();
verifyGeneratedNativeIos();

if (failures.length) {
    console.error(failures.map((failure) => `- ${failure}`).join('\n'));
    process.exit(1);
}

if (warnings.length) console.warn(warnings.map((warning) => `- ${warning}`).join('\n'));

console.log('iOS configuration and Anki compatibility registry verified.');
