/**
 * JSON on top of AsyncStorage, with one error policy for the whole app:
 * storage failures are logged and the app carries on with in-memory state.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageKey } from './StorageKeys';

export async function loadJson<T>(key: StorageKey): Promise<T | null> {
  try {
    const json = await AsyncStorage.getItem(key);
    return json === null ? null : (JSON.parse(json) as T);
  } catch (error) {
    console.warn(`Loading ${key} failed:`, error);
    return null;
  }
}

/** Writes every entry in one transaction, so related keys never disagree. */
export async function saveJson(
  entries: Partial<Record<StorageKey, unknown>>,
): Promise<void> {
  try {
    await AsyncStorage.multiSet(
      Object.entries(entries).map(([key, value]) => [
        key,
        JSON.stringify(value),
      ]),
    );
  } catch (error) {
    console.warn(`Saving ${Object.keys(entries).join(', ')} failed:`, error);
  }
}
