// Local persistence format (Task 14).
//
// Everything worth keeping across an app restart is the High Score plus
// each region's current PlateState. Current Trip score, unique region
// count, and bonus completion are all derived from the region states
// (data/score.ts, data/bonuses.ts), so they restore exactly and are
// never stored. The storage calls live in data/storage.ts; this module
// is pure so the format can be unit-tested without a device.
//
// Parsing is defensive: corrupt or hand-edited data must never crash
// the app or resurrect impossible states. Unknown region IDs and
// invalid state values are dropped; a bad High Score becomes 0.

import { REGIONS, type PlateState, type Region } from "./regions";

/** AsyncStorage key for the single persisted record. */
export const STORAGE_KEY = "plate-spotter/persisted-v1";

export interface PersistedData {
  highScore: number;
  /** PlateState per region ID; regions at "unseen" may be omitted. */
  regionStates: Record<string, PlateState>;
  /** Active map theme id (Task 29). Absent in saves from before
   *  themes existed; those load as the Default theme. */
  themeId?: string;
}

const PLATE_STATES: readonly string[] = ["unseen", "car", "truck", "both"];
const KNOWN_REGION_IDS: ReadonlySet<string> = new Set(
  REGIONS.map((region) => region.id)
);

export function serializePersisted(data: PersistedData): string {
  return JSON.stringify(data);
}

/**
 * Parses stored JSON into PersistedData, or returns null when there is
 * nothing usable stored (no record yet, or unparseable content).
 */
export function parsePersisted(json: string | null): PersistedData | null {
  if (json === null) {
    return null;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof raw !== "object" || raw === null) {
    return null;
  }
  const record = raw as Record<string, unknown>;

  const highScore =
    typeof record.highScore === "number" &&
    Number.isFinite(record.highScore) &&
    record.highScore > 0
      ? Math.floor(record.highScore)
      : 0;

  const regionStates: Record<string, PlateState> = {};
  const rawStates = record.regionStates;
  if (typeof rawStates === "object" && rawStates !== null) {
    for (const [id, value] of Object.entries(
      rawStates as Record<string, unknown>
    )) {
      if (
        KNOWN_REGION_IDS.has(id) &&
        typeof value === "string" &&
        PLATE_STATES.includes(value)
      ) {
        regionStates[id] = value as PlateState;
      }
    }
  }
  const themeId =
    typeof record.themeId === "string" && record.themeId.length > 0
      ? record.themeId
      : undefined;
  return { highScore, regionStates, ...(themeId ? { themeId } : {}) };
}

/** Extracts the persistable shape from the app's live state. */
export function toPersistedData(
  highScore: number,
  regions: Record<string, Region>,
  themeId?: string
): PersistedData {
  const regionStates: Record<string, PlateState> = {};
  for (const region of Object.values(regions)) {
    if (region.state !== "unseen") {
      regionStates[region.id] = region.state;
    }
  }
  return { highScore, regionStates, ...(themeId ? { themeId } : {}) };
}

/** Rebuilds full Region records from persisted states over the seed data. */
export function buildRegions(
  persisted: PersistedData
): Record<string, Region> {
  const regions: Record<string, Region> = {};
  for (const seed of REGIONS) {
    const state = persisted.regionStates[seed.id] ?? "unseen";
    regions[seed.id] = {
      ...seed,
      state,
      carSeen: state === "car" || state === "both",
      truckSeen: state === "truck" || state === "both",
    };
  }
  return regions;
}
