import { useRef } from 'react';

/** A ref to the latest render's value, for callbacks that outlive a render. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}
