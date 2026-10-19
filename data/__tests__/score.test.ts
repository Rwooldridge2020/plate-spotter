// Unit tests for the score calculation engine (Task 4).
// Score is always derived from what's on screen:
//   10 per marked plate type per region,
//   +20 every time unique marked regions reach a multiple of 10,
//   + points for each currently-complete hidden bonus group.
// Values come from the Game Rules & Data page in Notion.

import { REGIONS, type Region } from "../regions";
import { advanceRegion } from "../tapCycle";
import { BONUS_GROUPS } from "../bonusGroups";
import {
  computeScore,
  countUniqueMarkedRegions,
  getCompletedBonusGroups,
  EVERY_TEN_BONUS_POINTS,
} from "../score";

// Fresh deep copy: every region unseen, nothing marked.
const freshRegions = (): Region[] => REGIONS.map((r) => ({ ...r }));

const tapTimes = (regions: Region[], id: string, times: number): void => {
  const index = regions.findIndex((r) => r.id === id);
  for (let i = 0; i < times; i++) {
    regions[index] = advanceRegion(regions[index]);
  }
};

describe("computeScore basics", () => {
  test("empty trip scores 0", () => {
    expect(computeScore(freshRegions())).toBe(0);
  });

  test("marking car on one region scores 10", () => {
    const regions = freshRegions();
    tapTimes(regions, "CA", 1);
    expect(computeScore(regions)).toBe(10);
  });

  test("marking both on one region scores 20", () => {
    const regions = freshRegions();
    tapTimes(regions, "CA", 3);
    expect(computeScore(regions)).toBe(20);
  });

  test("full board, every region both: 1220 plates + 120 every-10 + 375 groups = 1715", () => {
    const regions = freshRegions();
    for (const region of regions) {
      tapTimes(regions, region.id, 3);
    }
    expect(countUniqueMarkedRegions(regions)).toBe(61);
    expect(computeScore(regions)).toBe(1715);
  });
});

describe("hidden bonus groups", () => {
  test("completing West Coast adds its bonus", () => {
    const regions = freshRegions();
    tapTimes(regions, "CA", 1);
    tapTimes(regions, "OR", 1);
    tapTimes(regions, "WA", 1);
    // 3 plates x 10 + West Coast 20
    expect(computeScore(regions)).toBe(50);
    expect(getCompletedBonusGroups(regions).map((g) => g.id)).toEqual([
      "west-coast",
    ]);
  });

  test("clearing a region that breaks a completed bonus group subtracts it", () => {
    const regions = freshRegions();
    tapTimes(regions, "CA", 1);
    tapTimes(regions, "OR", 1);
    tapTimes(regions, "WA", 1);
    expect(computeScore(regions)).toBe(50);

    // Tap CA three more times: car -> truck -> both -> unseen (clear).
    tapTimes(regions, "CA", 3);
    // OR + WA car only; West Coast no longer complete.
    expect(computeScore(regions)).toBe(20);
    expect(getCompletedBonusGroups(regions)).toEqual([]);
  });

  test("a region counts toward several bonus groups at once", () => {
    const regions = freshRegions();
    tapTimes(regions, "CA", 3); // both
    tapTimes(regions, "AZ", 1);
    tapTimes(regions, "NM", 1);
    tapTimes(regions, "TX", 1);
    tapTimes(regions, "OR", 1);
    tapTimes(regions, "WA", 1);
    // Plates: 20 + 5 x 10 = 70. Southern Border +20, West Coast +20.
    // Southwest is NOT complete (UT, CO, NV missing).
    expect(computeScore(regions)).toBe(110);
    expect(
      getCompletedBonusGroups(regions)
        .map((g) => g.id)
        .sort()
    ).toEqual(["southern-border", "west-coast"]);
  });
});

describe("every-10-regions bonus", () => {
  const tenIds = ["CA", "TX", "NY", "FL", "OH", "IL", "GA", "NC", "VA", "PA"];

  test("reaching 10 unique regions adds +20", () => {
    const regions = freshRegions();
    for (const id of tenIds) {
      tapTimes(regions, id, 1);
    }
    expect(countUniqueMarkedRegions(regions)).toBe(10);
    // 10 plates x 10 + every-10 bonus 20. No named group completes
    // with this particular set.
    expect(computeScore(regions)).toBe(120);
  });

  test("clearing a region that drops below a multiple of 10 removes the bonus", () => {
    const regions = freshRegions();
    for (const id of tenIds) {
      tapTimes(regions, id, 1);
    }
    expect(computeScore(regions)).toBe(120);

    // Clear CA: car -> truck -> both -> unseen.
    tapTimes(regions, "CA", 3);
    expect(countUniqueMarkedRegions(regions)).toBe(9);
    expect(computeScore(regions)).toBe(90);
  });
});

describe("recompute matches incremental add/subtract", () => {
  test("a tap sequence tallied incrementally always equals a full recompute", () => {
    const regions = freshRegions();
    let incremental = 0;

    const completedIds = () =>
      new Set(getCompletedBonusGroups(regions).map((g) => g.id));
    const groupPoints = (ids: Set<string>) =>
      BONUS_GROUPS.filter((g) => ids.has(g.id)).reduce(
        (sum, g) => sum + g.points,
        0
      );

    const tapAndCheck = (id: string) => {
      const index = regions.findIndex((r) => r.id === id);
      const before = regions[index];
      const beforePlates =
        (before.carSeen ? 10 : 0) + (before.truckSeen ? 10 : 0);
      const beforeUnique = countUniqueMarkedRegions(regions);
      const beforeGroups = completedIds();

      const after = advanceRegion(before);
      regions[index] = after;
      const afterPlates =
        (after.carSeen ? 10 : 0) + (after.truckSeen ? 10 : 0);
      const afterUnique = countUniqueMarkedRegions(regions);
      const afterGroups = completedIds();

      const plateDelta = afterPlates - beforePlates;
      const everyTenDelta =
        EVERY_TEN_BONUS_POINTS * Math.floor(afterUnique / 10) -
        EVERY_TEN_BONUS_POINTS * Math.floor(beforeUnique / 10);
      const gained = [...afterGroups].filter((g) => !beforeGroups.has(g));
      const lost = [...beforeGroups].filter((g) => !afterGroups.has(g));
      const groupDelta =
        groupPoints(new Set(gained)) - groupPoints(new Set(lost));

      incremental += plateDelta + everyTenDelta + groupDelta;
      expect(incremental).toBe(computeScore(regions));
    };

    // Walk CA through a full cycle, complete West Coast, complete
    // Southern Border, then break it again, then earn Southwest.
    tapAndCheck("CA"); // car
    tapAndCheck("CA"); // truck
    tapAndCheck("OR"); // car
    tapAndCheck("WA"); // car
    tapAndCheck("CA"); // both
    tapAndCheck("TX"); // car
    tapAndCheck("NM"); // car
    tapAndCheck("AZ"); // car -> Southern Border completes
    tapAndCheck("CA"); // unseen -> Southern Border lost
    tapAndCheck("NV"); // car
    tapAndCheck("UT"); // car
    tapAndCheck("CO"); // car -> Southwest completes
    tapAndCheck("OR"); // truck
    tapAndCheck("OR"); // both
    tapAndCheck("OR"); // unseen -> West Coast lost
  });
});

describe("bonus group data integrity", () => {
  test("exactly the 12 named groups from the Game Rules page", () => {
    expect(BONUS_GROUPS).toHaveLength(12);
  });

  test("every listed region ID exists in REGIONS with no duplicates per group", () => {
    const validIds = new Set(REGIONS.map((r) => r.id));
    for (const group of BONUS_GROUPS) {
      expect(group.regionIds.length).toBeGreaterThan(0);
      expect(new Set(group.regionIds).size).toBe(group.regionIds.length);
      for (const id of group.regionIds) {
        expect(validIds.has(id)).toBe(true);
      }
    }
  });
});
