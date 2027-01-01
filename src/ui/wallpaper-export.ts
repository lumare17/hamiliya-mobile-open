import { Asset } from "expo-asset";
import { PermissionsAndroid, Platform } from "react-native";
import { saveSelectedPhoto } from "../domain/photo-save";
import { readResponseBytes } from "../network/read-response";
import type { WallpaperItem } from "./wallpaper-preview";

function wallpaperAsset(item: WallpaperItem) {
  const source: unknown = item.image;
  if (typeof source === "number" || typeof source === "string")
    return Asset.fromModule(source);
  if (
    source &&
    typeof source === "object" &&
    !Array.isArray(source) &&
    "uri" in source &&
    typeof source.uri === "string"
  )
    return Asset.fromURI(source.uri);
  throw new Error("Wallpaper asset unavailable");
}

export async function prepareWallpaperFile(
  item: WallpaperItem,
  signal: AbortSignal,
): Promise<File> {
  const source =
    "downloadUrl" in item && typeof item.downloadUrl === "string"
      ? item.downloadUrl
      : wallpaperAsset(item).uri;
  const url = new URL(source, window.location.href);
  if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol))
    throw new Error("Wallpaper download must use a local public file");
  const controller = new AbortController();
  const abort = () => controller.abort();
  const deadline = window.setTimeout(abort, 15_000);
  if (signal.aborted) abort();
  else signal.addEventListener("abort", abort, { once: true });
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    const response = await fetch(url.href, {
      signal: controller.signal,
      credentials: "omit",
    });
    if (!response.ok) throw new Error("Wallpaper download failed");
    if (new URL(response.url).origin !== window.location.origin)
      throw new Error("Wallpaper download left the local origin");
    bytes = await readResponseBytes(response, 20 * 1024 * 1024, controller.signal);
  } finally {
    controller.abort();
    window.clearTimeout(deadline);
    signal.removeEventListener("abort", abort);
  }
  const signature = bytes.subarray(0, 3);
  if (
    bytes.byteLength < 4 ||
    bytes.byteLength > 20 * 1024 * 1024 ||
    signature[0] !== 0xff ||
    signature[1] !== 0xd8 ||
    signature[2] !== 0xff
  )
    throw new Error("Wallpaper is not a JPEG file");
  return new File([bytes], `hamiliya-${item.id}.jpg`, {
    type: "image/jpeg",
  });
}

export function downloadWallpaperFile(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // The browser may consume the URL after the click handler has returned.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function saveNativeWallpaper(
  item: WallpaperItem,
  isActive: () => boolean,
) {
  const ios = Platform.OS === "ios";
  const legacyAndroid = Platform.OS === "android" && Number(Platform.Version) < 29;
  return saveSelectedPhoto({
    isActive,
    needsPermission: ios || legacyAndroid,
    requestPermission: async () => {
      if (ios) {
        // SDK58: only the legacy entry point exposes the documented add-only save.
        const MediaLibrary = await import("expo-media-library/legacy");
        return MediaLibrary.requestPermissionsAsync(true);
      }
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
      );
      return {
        granted: status === PermissionsAndroid.RESULTS.GRANTED,
        canAskAgain: status !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
      };
    },
    resolveFile: () => localWallpaperFile(item),
    writeFile: async (uri) => {
      if (ios) {
        const MediaLibrary = await import("expo-media-library/legacy");
        await MediaLibrary.saveToLibraryAsync(uri);
      } else {
        // Android10+ writes the app's own file through MediaStore without read access.
        const MediaLibrary = await import("expo-media-library");
        await MediaLibrary.Asset.create(uri);
      }
    },
  });
}

async function localWallpaperFile(item: WallpaperItem): Promise<string> {
  let asset = await wallpaperAsset(item).downloadAsync();
  // Embedded Android images may resolve to a drawable name instead of a file URI.
  // A new Asset copies that packaged resource into Expo's shareable cache file.
  if (
    Platform.OS === "android" &&
    asset.localUri &&
    !asset.localUri.startsWith("file://")
  )
    asset = await new Asset({
      name: `hamiliya-${item.id}`,
      type: "jpg",
      uri: asset.uri,
    }).downloadAsync();
  if (!asset.localUri?.startsWith("file://"))
    throw new Error("Local wallpaper file unavailable");
  return asset.localUri;
}
