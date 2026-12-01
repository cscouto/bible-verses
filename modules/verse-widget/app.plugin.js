// Adds the iOS widget extension to the Xcode project that `npx expo prebuild` makes.
// The Android widget needs no plugin: it is in the library in ./android, which Expo links.
const { withEntitlementsPlist, withInfoPlist, withXcodeProject } = require('expo/config-plugins');
const plist = require('@expo/plist').default;
const fs = require('fs');
const path = require('path');

const TARGET = 'VerseWidget';
const GROUPS_KEY = 'com.apple.security.application-groups';
/** The app and the widget read the app group from this key of their Info.plist. */
const GROUP_KEY = 'VerseWidgetAppGroup';

const FONTS = [
  '@expo-google-fonts/im-fell-dw-pica/400Regular/IMFellDWPica_400Regular.ttf',
  '@expo-google-fonts/im-fell-dw-pica/400Regular_Italic/IMFellDWPica_400Regular_Italic.ttf',
  '@expo-google-fonts/im-fell-dw-pica-sc/400Regular/IMFellDWPicaSC_400Regular.ttf',
];

function appGroup(config) {
  return `group.${config.ios.bundleIdentifier}`;
}

/** The Info.plist of the widget extension. Its version must be the version of the app. */
function widgetInfoPlist(config) {
  return {
    CFBundleDevelopmentRegion: '$(DEVELOPMENT_LANGUAGE)',
    CFBundleDisplayName: config.name,
    CFBundleExecutable: '$(EXECUTABLE_NAME)',
    CFBundleIdentifier: '$(PRODUCT_BUNDLE_IDENTIFIER)',
    CFBundleInfoDictionaryVersion: '6.0',
    CFBundleName: '$(PRODUCT_NAME)',
    CFBundlePackageType: '$(PRODUCT_BUNDLE_PACKAGE_TYPE)',
    CFBundleShortVersionString: config.version,
    CFBundleVersion: config.ios.buildNumber ?? '1',
    NSExtension: { NSExtensionPointIdentifier: 'com.apple.widgetkit-extension' },
    UIAppFonts: FONTS.map((font) => path.basename(font)),
    [GROUP_KEY]: appGroup(config),
  };
}

/** The build settings of the widget target. The values have the quotes that the project file needs. */
function widgetBuildSettings(config, deploymentTarget) {
  const settings = {
    APPLICATION_EXTENSION_API_ONLY: 'YES',
    CODE_SIGN_ENTITLEMENTS: `${TARGET}/${TARGET}.entitlements`,
    CODE_SIGN_STYLE: 'Automatic',
    GENERATE_INFOPLIST_FILE: 'NO',
    INFOPLIST_FILE: `${TARGET}/Info.plist`,
    IPHONEOS_DEPLOYMENT_TARGET: deploymentTarget,
    PRODUCT_BUNDLE_IDENTIFIER: `"${config.ios.bundleIdentifier}.widget"`,
    PRODUCT_NAME: '"$(TARGET_NAME)"',
    SWIFT_VERSION: '5.0',
    TARGETED_DEVICE_FAMILY: '"1"',
  };
  if (config.ios.appleTeamId) settings.DEVELOPMENT_TEAM = config.ios.appleTeamId;
  return settings;
}

function configurations(project, target) {
  const list = project.pbxXCConfigurationList()[target.buildConfigurationList];
  return list.buildConfigurations.map((item) => project.pbxXCBuildConfigurationSection()[item.value]);
}

function hasTarget(project) {
  const targets = project.pbxNativeTargetSection();
  return Object.values(targets).some((target) => target.name === TARGET || target.name === `"${TARGET}"`);
}

/**
 * Adds the widget target. The Swift files, the fonts and the verses stay where they are in the repository.
 * The project has only references to them, so there is one copy of each file.
 */
function addWidgetTarget(project, config, projectRoot, iosRoot) {
  const fromIos = (file) => path.relative(iosRoot, file);
  const widgetDir = path.join(projectRoot, 'modules/verse-widget/widget');
  const dataDir = path.join(projectRoot, 'src/data');
  const swift = fs.readdirSync(widgetDir).filter((name) => name.endsWith('.swift')).sort();
  const data = fs.readdirSync(dataDir).filter((name) => name.endsWith('.json')).sort();

  const sources = swift.map((name) => fromIos(path.join(widgetDir, name)));
  const resources = [
    ...data.map((name) => fromIos(path.join(dataDir, name))),
    ...FONTS.map((font) => fromIos(path.join(projectRoot, 'node_modules', font))),
  ];

  // `addTarget` makes the dependency of the app on the widget only when these sections exist.
  const objects = project.hash.project.objects;
  objects.PBXTargetDependency = objects.PBXTargetDependency ?? {};
  objects.PBXContainerItemProxy = objects.PBXContainerItemProxy ?? {};

  const app = project.getFirstTarget();
  const deploymentTarget = configurations(project, app.firstTarget)[0].buildSettings.IPHONEOS_DEPLOYMENT_TARGET;

  const widget = project.addTarget(TARGET, 'app_extension', TARGET, `${config.ios.bundleIdentifier}.widget`);
  project.addBuildPhase(sources, 'PBXSourcesBuildPhase', 'Sources', widget.uuid);
  project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', widget.uuid);
  project.addBuildPhase(resources, 'PBXResourcesBuildPhase', 'Resources', widget.uuid);

  for (const item of configurations(project, widget.pbxNativeTarget)) {
    Object.assign(item.buildSettings, widgetBuildSettings(config, deploymentTarget));
  }

  // The group has no path of its own, so each file path starts at the ios folder.
  // `addPbxGroup` also makes a build file for each new file. These two files are not part of a build phase.
  const buildFiles = new Set(Object.keys(objects.PBXBuildFile));
  const group = project.addPbxGroup(
    [...sources, ...resources, `${TARGET}/Info.plist`, `${TARGET}/${TARGET}.entitlements`],
    TARGET,
  );
  for (const key of Object.keys(objects.PBXBuildFile)) {
    if (!buildFiles.has(key)) delete objects.PBXBuildFile[key];
  }
  delete group.pbxGroup.path;
  project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);

  // `addTarget` puts the phase that embeds the widget at the end of the app target.
  // Xcode finds a cycle when that phase comes after the script phases, so it goes after the resources.
  const phases = app.firstTarget.buildPhases;
  const embed = phases.pop();
  embed.comment = 'Embed Foundation Extensions';
  objects.PBXCopyFilesBuildPhase[embed.value].name = `"${embed.comment}"`;
  objects.PBXCopyFilesBuildPhase[`${embed.value}_comment`] = embed.comment;
  const resourcesPhase = phases.findIndex((phase) => objects.PBXResourcesBuildPhase[phase.value]);
  phases.splice(resourcesPhase + 1, 0, embed);
}

function withVerseWidget(config) {
  config = withEntitlementsPlist(config, (config) => {
    const groups = new Set(config.modResults[GROUPS_KEY] ?? []);
    groups.add(appGroup(config));
    config.modResults[GROUPS_KEY] = [...groups];
    return config;
  });

  config = withInfoPlist(config, (config) => {
    config.modResults[GROUP_KEY] = appGroup(config);
    return config;
  });

  return withXcodeProject(config, (config) => {
    const { projectRoot, platformProjectRoot } = config.modRequest;
    const dir = path.join(platformProjectRoot, TARGET);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'Info.plist'), plist.build(widgetInfoPlist(config)));
    fs.writeFileSync(
      path.join(dir, `${TARGET}.entitlements`),
      plist.build({ [GROUPS_KEY]: [appGroup(config)] }),
    );
    // A prebuild without `--clean` keeps the target of the last prebuild.
    if (!hasTarget(config.modResults)) {
      addWidgetTarget(config.modResults, config, projectRoot, platformProjectRoot);
    }
    return config;
  });
}

module.exports = withVerseWidget;
module.exports.widgetInfoPlist = widgetInfoPlist;
module.exports.widgetBuildSettings = widgetBuildSettings;
module.exports.appGroup = appGroup;
module.exports.FONTS = FONTS;
