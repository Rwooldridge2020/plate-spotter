// Hidden bonus change detection (Task 5).
// After every region state change, compares the bonus state before and after
// and reports which bonuses were newly earned and which were newly lost:
// the 12 named geographic groups plus the every-10-regions counter.
// Uses the exact region ID lists and values from the Game Rules & Data page.
//
// This module only reports the delta of a single change (for pop-ups in
// Task 12 and score sync). It never exposes a UI list of bonuses — no
// achievement list or progress display may be built on top of it.

import type { Region } from "./regions";
import type { BonusGroup } from "./bonusGroups";
import {
  EVERY_TEN_BONUS_INTERVAL,
  EVERY_TEN_BONUS_POINTS,
  countUniqueMarkedRegions,
  getCompletedBonusGroups,
} from "./score";

export interface EveryTenMilestone {
  /** Unique marked regions reached: 10, 20, 30, ... */
  uniqueRegions: number;
  /** Points for the milestone (always 20 per the Game Rules page). */
  points: number;
}

export interface BonusDelta {
  earnedGroups: BonusGroup[];
  lostGroups: BonusGroup[];
  earnedMilestones: EveryTenMilestone[];
  lostMilestones: EveryTenMilestone[];
}

/** Every-10 milestones reached at the given unique-region count. */
function milestonesUpTo(uniqueCount: number): EveryTenMilestone[] {
  const milestones: EveryTenMilestone[] = [];
  for (
    let n = EVERY_TEN_BONUS_INTERVAL;
    n <= uniqueCount;
    n += EVERY_TEN_BONUS_INTERVAL
  ) {
    milestones.push({ uniqueRegions: n, points: EVERY_TEN_BONUS_POINTS });
  }
  return milestones;
}

/**
 * Compares the bonus state before and after a single region state change.
 * Returns the named groups and every-10 milestones newly earned and newly
 * lost by that change. A single tap moves the unique count by at most one,
 * so at most one milestone can be earned or lost per call.
 */
export function diffBonuses(
  prevRegions: readonly Region[],
  nextRegions: readonly Region[]
): BonusDelta {
  const prevGroups = new Map(
    getCompletedBonusGroups(prevRegions).map((group) => [group.id, group])
  );
  const nextGroups = new Map(
    getCompletedBonusGroups(nextRegions).map((group) => [group.id, group])
  );

  const earnedGroups = [...nextGroups.values()].filter(
    (group) => !prevGroups.has(group.id)
  );
  const lostGroups = [...prevGroups.values()].filter(
    (group) => !nextGroups.has(group.id)
  );

  const prevMilestones = milestonesUpTo(countUniqueMarkedRegions(prevRegions));
  const nextMilestones = milestonesUpTo(countUniqueMarkedRegions(nextRegions));
  const prevReached = new Set(prevMilestones.map((m) => m.uniqueRegions));
  const nextReached = new Set(nextMilestones.map((m) => m.uniqueRegions));

  const earnedMilestones = nextMilestones.filter(
    (m) => !prevReached.has(m.uniqueRegions)
  );
  const lostMilestones = prevMilestones.filter(
    (m) => !nextReached.has(m.uniqueRegions)
  );

  return { earnedGroups, lostGroups, earnedMilestones, lostMilestones };
}
