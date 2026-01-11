import { useCallback, useEffect, useRef, useState } from 'react';
import { loadJson, saveJson } from '../services/jsonStore';
import { StorageKey } from '../services/StorageKeys';

/**
 * A settings object that survives restarts. Stored values are merged over
 * `defaults` (a module constant), so fields added later are never undefined.
 */
export function usePersistedState<T extends object>(
  key: StorageKey,
  defaults: T,
): [T, (patch: Partial<T>) => void] {
  const [value, setValue] = useState(defaults);
  // Source of truth for updates, so back-to-back patches never use a stale render.
  const latest = useRef(defaults);

  useEffect(() => {
    loadJson<Partial<T>>(key).then(stored => {
      if (!stored) return;
      latest.current = { ...defaults, ...stored };
      setValue(latest.current);
    });
  }, [key, defaults]);

  const update = useCallback(
    (patch: Partial<T>) => {
      latest.current = { ...latest.current, ...patch };
      setValue(latest.current);
      saveJson({ [key]: latest.current });
    },
    [key],
  );

  return [value, update];
}
