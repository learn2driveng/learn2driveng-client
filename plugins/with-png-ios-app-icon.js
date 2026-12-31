const { IOSConfig, withXcodeProject } = require("@expo/config-plugins");

function usesLiquidGlassIcon(config) {
  const iosIcon = config.ios?.icon;
  return typeof iosIcon === "string" && iosIcon.endsWith(".icon");
}

function findExpoIconFileRef(project) {
  const fileRefs = project.pbxFileReferenceSection();
  for (const [key, value] of Object.entries(fileRefs)) {
    if (key.endsWith("_comment") || !value || typeof value !== "object") {
      continue;
    }
    const name = `${value.name ?? ""} ${value.path ?? ""}`;
    if (name.includes("expo.icon")) {
      return key;
    }
  }
  return null;
}

function stripExpoIconResourceEntries(project) {
  const resources = project.hash.project.objects.PBXResourcesBuildPhase ?? {};
  for (const [key, phase] of Object.entries(resources)) {
    if (key.endsWith("_comment") || !phase?.files) {
      continue;
    }
    phase.files = phase.files.filter(
      (entry) => !String(entry.comment ?? "").includes("expo.icon"),
    );
  }
}

function removeDefaultExpoIcon(project, projectName) {
  const fileRef = findExpoIconFileRef(project);
  const file = {
    fileRef,
    basename: "expo.icon",
    path: `${projectName}/expo.icon`,
    group: "Resources",
  };

  if (fileRef) {
    project.removeFromPbxResourcesBuildPhase(file);
    project.removeFromPbxBuildFileSection(file);
    project.removeFromPbxFileReferenceSection(file);

    const groupKey =
      project.findPBXGroupKey({ name: projectName }) ??
      project.findPBXGroupKey({ path: projectName });
    if (groupKey) {
      project.removeFromPbxGroup(file, groupKey);
    }
  }

  stripExpoIconResourceEntries(project);
}

function withPngIosAppIcon(config) {
  return withXcodeProject(config, (mod) => {
    if (usesLiquidGlassIcon(mod)) {
      return mod;
    }

    const project = mod.modResults;
    const projectName = mod.modRequest.projectName;
    const [, target] = IOSConfig.Target.findNativeTargetByName(
      project,
      projectName,
    );
    const configurations = IOSConfig.XcodeUtils.getBuildConfigurationsForListId(
      project,
      target.buildConfigurationList,
    );

    for (const [, buildConfig] of configurations) {
      if (buildConfig?.buildSettings) {
        buildConfig.buildSettings.ASSETCATALOG_COMPILER_APPICON_NAME = "AppIcon";
      }
    }

    removeDefaultExpoIcon(project, projectName);
    return mod;
  });
}

module.exports = withPngIosAppIcon;
