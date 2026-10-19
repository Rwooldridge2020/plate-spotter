// Tap-cycle logic for the Plate Spotter app.
// Source of truth: Game Rules & Data page in Notion.
// The single 5-step tap cycle: Unseen → Car → Truck → Both → Unseen (clear).
// There is no long-press gesture; the tap cycle is the only interaction.

import type { PlateState, Region } from "./regions";

/**
 * Pure function: takes a region's current PlateState and returns the next
 * state in the tap cycle: unseen → car → truck → both → unseen.
 */
export function nextPlateState(current: PlateState): PlateState {
  switch (current) {
    case "unseen":
      return "car";
    case "car":
      return "truck";
    case "truck":
      return "both";
    case "both":
      return "unseen";
    default:
      throw new Error(`Invalid PlateState: ${current}`);
  }
}

/**
 * Returns a new Region advanced one step through the tap cycle,
 * keeping carSeen/truckSeen in sync with the new state.
 * Does not mutate the input region.
 */
export function advanceRegion(region: Region): Region {
  const next = nextPlateState(region.state);
  return {
    ...region,
    state: next,
    carSeen: next === "car" || next === "both",
    truckSeen: next === "truck" || next === "both",
  };
}
