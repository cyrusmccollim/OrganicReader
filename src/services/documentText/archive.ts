import { strFromU8, strToU8, unzipSync } from 'fflate';
import RNFS from 'react-native-fs';

export interface Archive {
  /** Contents of a UTF-8 entry, or null when the archive has no such entry. */
  readText(name: string): string | null;
}

export function openArchive(bytes: Uint8Array): Archive {
  const entries = unzipSync(bytes);
  return {
    readText: name => (entries[name] ? strFromU8(entries[name]) : null),
  };
}

export async function readArchive(path: string): Promise<Archive> {
  const base64 = await RNFS.readFile(path, 'base64');
  return openArchive(strToU8(atob(base64), true));
}
