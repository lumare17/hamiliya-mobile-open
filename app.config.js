/** Release defaults are strict. Only the development build profile enables Metro LAN access. */
module.exports = ({ config }) => {
  const variant = process.env.APP_VARIANT ?? "production";
  if (!["development", "production"].includes(variant)) {
    throw new Error("APP_VARIANT must be development or production.");
  }
  const development = variant === "development";
  const blocked = [
    "android.permission.READ_EXTERNAL_STORAGE",
    "android.permission.READ_MEDIA_IMAGES",
    "android.permission.READ_MEDIA_VIDEO",
    "android.permission.READ_MEDIA_AUDIO",
    "android.permission.READ_MEDIA_VISUAL_USER_SELECTED",
    "android.permission.ACCESS_MEDIA_LOCATION",
    ...(!development ? ["android.permission.SYSTEM_ALERT_WINDOW"] : []),
  ];
  return {
    ...config,
    android: {
      ...config.android,
      blockedPermissions: [
        ...new Set([...(config.android?.blockedPermissions ?? []), ...blocked]),
      ],
    },
    plugins: [
      // Expo mod actions run in reverse registration order. Register policy first
      // so its final native values run after dev-client's Info.plist additions.
      ["./plugins/with-native-policy.cjs", { development }],
      ...(config.plugins ?? []),
      "expo-asset",
      [
        "expo-media-library",
        {
          photosPermission: false,
          savePhotosPermission:
            "Разрешите Хамилии сохранять выбранные обои в Фото.",
          granularPermissions: [],
          isAccessMediaLocationEnabled: false,
        },
      ],
      // Outgoing image sharing only; receiving files adds no value here.
      [
        "expo-sharing",
        { ios: { enabled: false }, android: { enabled: false } },
      ],
      [
        "expo-audio",
        {
          microphonePermission: false,
          recordAudioAndroid: false,
          enableBackgroundRecording: false,
          enableBackgroundPlayback: false,
        },
      ],
      "expo-dev-client",
    ],
  };
};
