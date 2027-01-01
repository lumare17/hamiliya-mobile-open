const {
  withInfoPlist,
  withAndroidManifest,
  withAppBuildGradle,
  AndroidConfig,
} = require("expo/config-plugins");

/** Registered before dev-client; Expo evaluates mod actions in reverse, so policy runs last. */
module.exports = function withNativePolicy(
  config,
  { development = false } = {},
) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.NSAppTransportSecurity = development
      ? {
          NSAllowsArbitraryLoads: false,
          NSAllowsLocalNetworking: true,
          NSExceptionDomains: {
            localhost: {
              NSIncludesSubdomains: true,
              NSExceptionAllowsInsecureHTTPLoads: true,
            },
          },
        }
      : { NSAllowsArbitraryLoads: false };
    if (development) {
      mod.modResults.NSLocalNetworkUsageDescription =
        "Подключение к локальному серверу разработки Хамилии.";
    } else {
      // This app has no production local-network feature.
      delete mod.modResults.NSLocalNetworkUsageDescription;
      delete mod.modResults.NSBonjourServices;
    }
    // Saving selected images needs add-only access, never access to existing photos.
    delete mod.modResults.NSPhotoLibraryUsageDescription;
    return mod;
  });
  config = withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(
      mod.modResults,
    );
    application.$["android:usesCleartextTraffic"] = development
      ? "true"
      : "false";
    delete application.$["android:requestLegacyExternalStorage"];
    const permissions = mod.modResults.manifest["uses-permission"] ?? [];
    const writePermission = permissions.find(
      (entry) =>
        entry.$["android:name"] === "android.permission.WRITE_EXTERNAL_STORAGE" &&
        entry.$["tools:node"] !== "remove",
    );
    if (writePermission) {
      writePermission.$["android:maxSdkVersion"] = "28";
      writePermission.$["tools:replace"] = "android:maxSdkVersion";
    }
    return mod;
  });

  return withAppBuildGradle(config, (mod) => {
    if (mod.modResults.language !== "groovy") {
      throw new Error("HAMILIYA bundle metadata inputs require the reviewed Groovy Android template.");
    }
    const begin = "// @generated begin hamiliya-bundle-metadata-inputs";
    const end = "// @generated end hamiliya-bundle-metadata-inputs";
    const contents = mod.modResults.contents;
    const begins = contents.split(begin).length - 1;
    const ends = contents.split(end).length - 1;
    if (begins !== ends || begins > 1) {
      throw new Error("HAMILIYA bundle metadata input markers are incomplete or duplicated.");
    }
    const existing = /^[\t ]*\/\/ @generated begin hamiliya-bundle-metadata-inputs\r?\n[\s\S]*?^[\t ]*\/\/ @generated end hamiliya-bundle-metadata-inputs(?:\r?\n|$)/gm;
    if ([...contents.matchAll(existing)].length !== begins) {
      throw new Error("HAMILIYA bundle metadata input markers must be ordered on separate lines.");
    }
    const clean = contents.replace(existing, "").trimEnd();
    const block = `${begin}
// JSON/YAML metadata and dependency changes must invalidate the embedded JS bundle.
tasks.withType(com.facebook.react.tasks.BundleHermesCTask).configureEach {
    inputs.files(
        rootProject.file("../package.json"),
        rootProject.file("../app.json"),
        rootProject.file("../app.config.js"),
        rootProject.file("../pnpm-lock.yaml")
    ).withPropertyName("hamiliyaPublicMetadata")
     .withPathSensitivity(org.gradle.api.tasks.PathSensitivity.RELATIVE)
}
${end}`;
    mod.modResults.contents = `${clean}\n\n${block}\n`;
    return mod;
  });
};
