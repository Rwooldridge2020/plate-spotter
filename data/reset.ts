// Reset Trip and Reset High Score (Task 31).
//
// Both actions confirm first. Cancel returns the same snapshot, so
// nothing is written and the saved record stays as it is. Confirm
// applies only that action:
//   - trip: every region back to unseen; High Score stays
//   - high score: High Score back to its starting value (0); the
//     current trip and its marked regions stay
//
// High Score otherwise only rises, and only when a later trip score
// passes it (raiseHighScore, called from a tap). It is not recomputed
// from the current trip on load — a reset to 0 must reload as 0 even
// while this trip is still marked.

import { REGIONS, type Region } from "./regions";

/** High Score before any trip has beaten it, and after Reset High Score. */
export const STARTING_HIGH_SCORE = 0;

export type ResetAction = "trip" | "highScore";
export type ResetChoice = "cancel" | "confirm";

export interface ResetSnapshot {
  highScore: number;
  regions: Record<string, Region>;
}

/** Every region unseen. Same records a fresh launch starts from. */
export function freshRegionMap(): Record<string, Region> {
  return Object.fromEntries(
    REGIONS.map((region) => [region.id, { ...region }])
  );
}

/** Copy for the shared confirm dialog. */
export function resetConfirmation(action: ResetAction): {
  title: string;
  message: string;
} {
  if (action === "trip") {
    return {
      title: "Reset Trip?",
      message:
        "Every region goes back to gray and this trip's score goes back to 0. Your High Score stays.",
    };
  }
  return {
    title: "Reset High Score?",
    message:
      "Your High Score goes back to 0. The current trip and its marked regions stay as they are.",
  };
}

/**
 * Cancel leaves the snapshot untouched (same object). Confirm applies
 * the one action and leaves the other half of the snapshot alone.
 */
export function applyResetChoice(
  choice: ResetChoice,
  action: ResetAction,
  snapshot: ResetSnapshot
): ResetSnapshot {
  if (choice === "cancel") {
    return snapshot;
  }
  if (action === "trip") {
    return { highScore: snapshot.highScore, regions: freshRegionMap() };
  }
  return { highScore: STARTING_HIGH_SCORE, regions: snapshot.regions };
}

/** High Score rises only when the current trip passes it. */
export function raiseHighScore(
  highScore: number,
  currentScore: number
): number {
  return currentScore > highScore ? currentScore : highScore;
}
