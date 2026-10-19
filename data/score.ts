// Score calculation engine (Task 4).
// The score is ALWAYS derived from what's on screen — never an accumulating
// ledger. computeScore recomputes the Current Trip score from scratch from
// the full set of region states:
//
//   10 points per marked plate type per region
//   (car and truck score separately; a "both" region contributes 20)
//   + 20 every time unique marked regions reach a multiple of 10
//   + points for every currently-complete hidden bonus group
//
// A region counts as marked with at least one plate (car and/or truck).
// A region may count toward several bonus groups at once.
// Source of truth for all values: Game Rules & Data page in Notion.

import type { Region } from "./regions";
import { BONUS_GROUPS, type BonusGroup } from "./bonusGroups";

export const POINTS_PER_PLATE = 10;
export const EVERY_TEN_BONUS_POINTS = 20;
export const EVERY_TEN_BONUS_INTERVAL = 10;

/** Number of regions with at least one plate marked. */
export function countUniqueMarkedRegions(regions: readonly Region[]): number {
  let count = 0;
  for (const region of regions) {
    if (region.carSeen || region.truckSeen) {
      count++;
    }
  }
  return count;
}

/**
 * Bonus groups currently complete: every listed region has at least one
 * plate marked. Used by the score engine and by bonus detection (Task 5).
 */
export function getCompletedBonusGroups(
  regions: readonly Region[]
): BonusGroup[] {
  const marked = new Set<string>();
  for (const region of regions) {
    if (region.carSeen || region.truckSeen) {
      marked.add(region.id);
    }
  }
  return BONUS_GROUPS.filter((group) =>
    group.regionIds.every((id) => marked.has(id))
  );
}

/**
 * Current Trip score, recomputed from scratch from the given region states.
 * Recomputing after any single region change always matches an incremental
 * add/subtract of that change (see unit tests).
 */
export function computeScore(regions: readonly Region[]): number {
  let score = 0;

  for (const region of regions) {
    if (region.carSeen) {
      score += POINTS_PER_PLATE;
    }
    if (region.truckSeen) {
      score += POINTS_PER_PLATE;
    }
  }

  const uniqueCount = countUniqueMarkedRegions(regions);
  score +=
    EVERY_TEN_BONUS_POINTS * Math.floor(uniqueCount / EVERY_TEN_BONUS_INTERVAL);

  for (const group of getCompletedBonusGroups(regions)) {
    score += group.points;
  }

  return score;
}
