/**
 * Adds the widget extension to the generated iOS project: a small SwiftUI target with no
 * dependencies, the app group it shares with the app, and Live Activity support. `ios/` is
 * generated (`npx expo prebuild`) and never committed; the sources live in `../widget` and the two
 * files both targets compile in `../ios`.
 */
const fs = require('node:fs');
const path = require('node:path');
const {
    withDangerousMod,
    withEntitlementsPlist,
    withInfoPlist,
    withXcodeProject,
} = require('expo/config-plugins');

const TARGET = 'TusAnkimWidget';
const MODULE_ROOT = path.join(__dirname, '..');
/** Compiled into the app (through the pod) and into the extension. */
const SHARED_SOURCES = ['StudyActivityAttributes.swift', 'StudyWidgetStore.swift'];
/** `StudyWidgetStore.swift` reads the group from here in both targets. */
const APP_GROUP_INFO_KEY = 'TusAnkimAppGroup';
const APP_GROUPS_ENTITLEMENT = 'com.apple.security.application-groups';
const DEPLOYMENT_TARGET = '16.4';

const ownSources = () => fs.readdirSync(path.join(MODULE_ROOT, 'widget')).filter((name) => name.endsWith('.swift')).sort();
const widgetSources = () => [...ownSources(), ...SHARED_SOURCES];

const plist = (body) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
${body}
</dict>
</plist>
`;

const infoPlist = (appGroup) => plist(`	<key>CFBundleDevelopmentRegion</key>
	<string>tr</string>
	<key>CFBundleLocalizations</key>
	<array>
		<string>tr</string>
		<string>en</string>
	</array>
	<key>CFBundleDisplayName</key>
	<string>TusAnkim</string>
	<key>CFBundleExecutable</key>
	<string>$(EXECUTABLE_NAME)</string>
	<key>CFBundleIdentifier</key>
	<string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
	<key>CFBundleInfoDictionaryVersion</key>
	<string>6.0</string>
	<key>CFBundleName</key>
	<string>$(PRODUCT_NAME)</string>
	<key>CFBundlePackageType</key>
	<string>$(PRODUCT_BUNDLE_PACKAGE_TYPE)</string>
	<key>CFBundleShortVersionString</key>
	<string>$(MARKETING_VERSION)</string>
	<key>CFBundleVersion</key>
	<string>$(CURRENT_PROJECT_VERSION)</string>
	<key>NSExtension</key>
	<dict>
		<key>NSExtensionPointIdentifier</key>
		<string>com.apple.widgetkit-extension</string>
	</dict>
	<key>${APP_GROUP_INFO_KEY}</key>
	<string>${appGroup}</string>`);

const entitlements = (appGroup) => plist(`	<key>${APP_GROUPS_ENTITLEMENT}</key>
	<array>
		<string>${appGroup}</string>
	</array>`);

function writeTargetFiles(iosRoot, appGroup) {
    const directory = path.join(iosRoot, TARGET);
    fs.rmSync(directory, { recursive: true, force: true });
    fs.mkdirSync(directory, { recursive: true });
    for (const name of ownSources()) fs.copyFileSync(path.join(MODULE_ROOT, 'widget', name), path.join(directory, name));
    for (const name of SHARED_SOURCES) fs.copyFileSync(path.join(MODULE_ROOT, 'ios', name), path.join(directory, name));
    fs.writeFileSync(path.join(directory, 'Info.plist'), infoPlist(appGroup));
    fs.writeFileSync(path.join(directory, `${TARGET}.entitlements`), entitlements(appGroup));
}

/** Adds the target once; a second prebuild over the same project finds it and leaves it alone. */
function addTarget(project, { bundleIdentifier, version, buildNumber, appleTeamId }) {
    if (project.pbxTargetByName(TARGET) || project.pbxTargetByName(`"${TARGET}"`)) return;

    // `addTarget` fills these sections only when they exist, and a fresh project has neither.
    const { objects } = project.hash.project;
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};

    const target = project.addTarget(TARGET, 'app_extension', TARGET, bundleIdentifier);
    const files = widgetSources();
    project.addBuildPhase(files, 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);

    const group = project.addPbxGroup([...files, 'Info.plist', `${TARGET}.entitlements`], TARGET, TARGET);
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);

    const settings = {
        PRODUCT_NAME: `"$(TARGET_NAME)"`,
        PRODUCT_BUNDLE_IDENTIFIER: `"${bundleIdentifier}"`,
        INFOPLIST_FILE: `"${TARGET}/Info.plist"`,
        GENERATE_INFOPLIST_FILE: 'NO',
        CODE_SIGN_ENTITLEMENTS: `"${TARGET}/${TARGET}.entitlements"`,
        CODE_SIGN_STYLE: 'Automatic',
        MARKETING_VERSION: `"${version}"`,
        CURRENT_PROJECT_VERSION: `"${buildNumber}"`,
        IPHONEOS_DEPLOYMENT_TARGET: DEPLOYMENT_TARGET,
        TARGETED_DEVICE_FAMILY: '"1"',
        SWIFT_VERSION: '5.0',
        APPLICATION_EXTENSION_API_ONLY: 'YES',
        SKIP_INSTALL: 'YES',
        ...(appleTeamId ? { DEVELOPMENT_TEAM: appleTeamId } : {}),
    };
    const configurations = project.pbxXCBuildConfigurationSection();
    const list = project.pbxXCConfigurationList()[target.pbxNativeTarget.buildConfigurationList];
    for (const { value } of list.buildConfigurations) {
        const configuration = configurations[value];
        Object.assign(configuration.buildSettings, settings, configuration.name === 'Debug'
            ? { SWIFT_OPTIMIZATION_LEVEL: '"-Onone"', SWIFT_ACTIVE_COMPILATION_CONDITIONS: 'DEBUG' }
            : { SWIFT_OPTIMIZATION_LEVEL: '"-O"', SWIFT_COMPILATION_MODE: 'wholemodule' });
    }
}

/** EAS signs an extension it is told about before the native project exists. */
function declareForEas(config, bundleIdentifier, appGroup) {
    const eas = config.extra?.eas ?? {};
    const ios = eas.build?.experimental?.ios ?? {};
    const others = (ios.appExtensions ?? []).filter((extension) => extension.targetName !== TARGET);
    const extension = {
        targetName: TARGET,
        bundleIdentifier,
        entitlements: { [APP_GROUPS_ENTITLEMENT]: [appGroup] },
    };
    return {
        ...config,
        extra: {
            ...config.extra,
            eas: {
                ...eas,
                build: {
                    ...eas.build,
                    experimental: {
                        ...eas.build?.experimental,
                        ios: { ...ios, appExtensions: [...others, extension] },
                    },
                },
            },
        },
    };
}

module.exports = function withStudyWidget(config, { bundleIdentifier, appGroup } = {}) {
    if (!bundleIdentifier || !appGroup) throw new Error('study-widget needs bundleIdentifier and appGroup');
    if (!bundleIdentifier.startsWith(`${config.ios?.bundleIdentifier}.`)) {
        throw new Error('The widget bundle identifier must start with the app’s own');
    }

    let next = declareForEas(config, bundleIdentifier, appGroup);
    next = withInfoPlist(next, (mod) => {
        mod.modResults.NSSupportsLiveActivities = true;
        mod.modResults[APP_GROUP_INFO_KEY] = appGroup;
        return mod;
    });
    next = withEntitlementsPlist(next, (mod) => {
        const groups = mod.modResults[APP_GROUPS_ENTITLEMENT] ?? [];
        mod.modResults[APP_GROUPS_ENTITLEMENT] = [...new Set([...groups, appGroup])];
        return mod;
    });
    next = withDangerousMod(next, ['ios', (mod) => {
        writeTargetFiles(mod.modRequest.platformProjectRoot, appGroup);
        return mod;
    }]);
    return withXcodeProject(next, (mod) => {
        addTarget(mod.modResults, {
            bundleIdentifier,
            version: mod.version ?? '1.0.0',
            buildNumber: mod.ios?.buildNumber ?? '1',
            appleTeamId: mod.ios?.appleTeamId,
        });
        return mod;
    });
};
