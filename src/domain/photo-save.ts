export class PhotoPermissionError extends Error {
  readonly canAskAgain: boolean;
  constructor(canAskAgain: boolean) {
    super("Photo library add permission denied");
    this.name = "PhotoPermissionError";
    this.canAskAgain = canAskAgain;
  }
}

/** Add only a selected original. Leaving the screen cancels work before writing. */
export async function saveSelectedPhoto(options: {
  needsPermission: boolean;
  isActive: () => boolean;
  requestPermission: () => Promise<{ granted: boolean; canAskAgain: boolean }>;
  resolveFile: () => Promise<string>;
  writeFile: (uri: string) => Promise<unknown>;
}): Promise<boolean> {
  if (!options.isActive()) return false;
  if (options.needsPermission) {
    const permission = await options.requestPermission();
    if (!options.isActive()) return false;
    if (!permission.granted)
      throw new PhotoPermissionError(permission.canAskAgain);
  }
  const uri = await options.resolveFile();
  if (!options.isActive()) return false;
  if (!/^file:\/\/\/.+\.jpe?g$/i.test(uri))
    throw new Error("A local original JPEG is required");
  await options.writeFile(uri);
  return true;
}
