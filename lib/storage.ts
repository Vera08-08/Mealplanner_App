// On-device persistence (proposal NFR: planner and grocery list work offline).
// Everything is JSON under a versioned prefix so the format can change later.
// TODO(backend): sync these values with the API when online.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { Dispatch, SetStateAction, useCallback, useEffect, useRef, useState } from "react";

const PREFIX = "nourish:v1:";
const SAVE_DELAY_MS = 250;

export async function loadValue<T>(key: string): Promise<T | undefined> {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    return raw == null ? undefined : (JSON.parse(raw) as T);
  } catch (e) {
    console.warn(`Could not read "${key}" from storage`, e);
    return undefined;
  }
}

export async function saveValue(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (e) {
    console.warn(`Could not save "${key}" to storage`, e);
  }
}

/**
 * useState that loads its value from storage and saves every change
 * (debounced). If `key` changes (e.g. another account signs in) it saves the
 * old value under the old key and loads the new one, without remounting.
 * `ready` is false while the value for the current key is loading; the
 * returned value is `initial` until then.
 */
export function usePersistentState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [state, setState] = useState<{ key: string | null; value: T }>({ key: null, value: initial });
  const ready = state.key === key;
  const value = ready ? state.value : initial;

  const latest = useRef(state);
  latest.current = state;
  const initialRef = useRef(initial);

  // Load whenever the key changes.
  useEffect(() => {
    let cancelled = false;
    loadValue<T>(key).then((stored) => {
      if (!cancelled) setState({ key, value: stored !== undefined ? stored : initialRef.current });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  // Save after changes settle (only once this key's value has loaded).
  useEffect(() => {
    if (state.key === null) return;
    const t = setTimeout(() => saveValue(state.key!, state.value), SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [state]);

  // Flush the pending save when the key changes or the component unmounts.
  useEffect(() => {
    return () => {
      const { key: k, value: v } = latest.current;
      if (k !== null) saveValue(k, v);
    };
  }, [key]);

  const set: Dispatch<SetStateAction<T>> = useCallback(
    (next) =>
      setState((s) => {
        // Ignore writes for a key that hasn't loaded yet; they'd be overwritten.
        if (s.key === null) return s;
        const v = typeof next === "function" ? (next as (prev: T) => T)(s.value) : next;
        return { key: s.key, value: v };
      }),
    [],
  );

  return [value, set, ready];
}
