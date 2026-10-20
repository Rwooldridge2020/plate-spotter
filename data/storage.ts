// AsyncStorage backing for local persistence (Task 14).
// Fully on-device — no network calls anywhere. The persisted format and
// its validation live in data/persistence.ts; these are thin wrappers.

import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  STORAGE_KEY,
  parsePersisted,
  serializePersisted,
  type PersistedData,
} from "./persistence";

/** Loads the persisted record, or null when nothing usable is stored. */
export async function loadPersistedData(): Promise<PersistedData | null> {
  try {
    return parsePersisted(await AsyncStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Saves the persisted record. Failures are ignored: the app keeps
 *  working in memory and the next change will try again. */
export async function savePersistedData(data: PersistedData): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, serializePersisted(data));
  } catch {
    // Storage unavailable/full — in-memory state is unaffected.
  }
}
