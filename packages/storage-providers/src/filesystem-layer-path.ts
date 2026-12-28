/** The same physical target is used for file I/O and Git staging. */
export function filesystemLayerPath(
  filePath: string,
  baseLayer: string,
  layer: string,
): string {
  return layer === baseLayer
    ? filePath
    : `${filePath}.${encodeURIComponent(layer)}.json`;
}
