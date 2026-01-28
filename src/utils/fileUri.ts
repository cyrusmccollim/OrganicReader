/** RNFS works on bare paths; the rest of the app stores file:// URIs. */
export function uriToPath(uri: string): string {
  return uri.replace(/^file:\/\//, '');
}

export function pathToUri(path: string): string {
  return `file://${path}`;
}
