// Unit tests for hidden bonus change detection (Task 5).
// After each region state change, diffBonuses reports which of the 12 named
// bonus groups and which every-10 milestones were newly earned or lost.

import { REGIONS, type Region } from "../regions";
import { advanceRegion } from "../tapCycle";
import { diffBonuses } from "../bonuses";

const freshRegions = (): Region[] => REGIONS.map((r) => ({ ...r }));

// Returns a copy of regions with the given region advanced one tap.
const tapped = (regions: Region[], id: string): Region[] => {
  const next = regions.map((r) => ({ ...r }));
  const index = next.findIndex((r) => r.id === id);
  next[index] = advanceRegion(next[index]);
  return next;
};

const tapTimes = (regions: Region[], id: string, times: number): Region[] => {
  let next = regions;
  for (let i = 0; i < times; i++) {
    next = tapped(next, id);
  }
  return next;
};

const emptyDelta = () => ({
  earnedGroups: [],
  lostGroups: [],
  earnedMilestones: [],
  lostMilestones: [],
});

describe("named bonus groups", () => {
  test("completing West Coast reports it as earned", () => {
    let regions = freshRegions();
    regions = tapTimes(regions, "OR", 1);
    regions = tapTimes(regions, "WA", 1);
    const before = regions;
    const after = tapped(regions, "CA");

    const delta = diffBonuses(before, after);
    expect(delta.earnedGroups.map((g) => g.id)).toEqual(["west-coast"]);
    expect(delta.lostGroups).toEqual([]);
    expect(delta.earnedMilestones).toEqual([]);
    expect(delta.lostMilestones).toEqual([]);
  });

  test("clearing a region that breaks a group reports it as lost", () => {
    let regions = freshRegions();
    regions = tapTimes(regions, "CA", 1);
    regions = tapTimes(regions, "OR", 1);
    regions = tapTimes(regions, "WA", 1);
    // CA: car -> truck -> both -> unseen (clear).
    const before = regions;
    const after = tapTimes(regions, "CA", 3);

    const delta = diffBonuses(before, after);
    expect(delta.lostGroups.map((g) => g.id)).toEqual(["west-coast"]);
    expect(delta.earnedGroups).toEqual([]);
  });

  test("a tap that changes no bonus state reports an empty delta", () => {
    const regions = freshRegions();
    const after = tapped(regions, "CA");
    expect(diffBonuses(regions, after)).toEqual(emptyDelta());
  });

  test("identical states report an empty delta", () => {
    const regions = freshRegions();
    expect(diffBonuses(regions, regions)).toEqual(emptyDelta());
  });
});

describe("every-10-regions counter", () => {
  // Nine unique regions, no named group complete.
  const nineIds = ["TX", "NY", "FL", "OH", "IL", "GA", "NC", "VA", "PA"];

  test("reaching 10 unique regions earns the milestone", () => {
    let regions = freshRegions();
    for (const id of nineIds) {
      regions = tapTimes(regions, id, 1);
    }
    const after = tapped(regions, "CA");

    const delta = diffBonuses(regions, after);
    expect(delta.earnedMilestones).toEqual([
      { uniqueRegions: 10, points: 20 },
    ]);
    expect(delta.lostMilestones).toEqual([]);
    expect(delta.earnedGroups).toEqual([]);
  });

  test("dropping below 10 unique regions loses the milestone", () => {
    let regions = freshRegions();
    for (const id of nineIds) {
      regions = tapTimes(regions, id, 1);
    }
    regions = tapTimes(regions, "CA", 1);
    // CA: car -> truck -> both -> unseen (clear).
    const after = tapTimes(regions, "CA", 3);

    const delta = diffBonuses(regions, after);
    expect(delta.lostMilestones).toEqual([{ uniqueRegions: 10, points: 20 }]);
    expect(delta.earnedMilestones).toEqual([]);
  });
});

describe("combined changes", () => {
  test("one tap can earn a milestone and a group together", () => {
    // OR + WA car, plus 7 other unique regions = 9 unique, no group complete.
    let regions = freshRegions();
    for (const id of ["OR", "WA", "TX", "NY", "FL", "OH", "IL", "GA", "NC"]) {
      regions = tapTimes(regions, id, 1);
    }
    const after = tapped(regions, "CA");

    const delta = diffBonuses(regions, after);
    expect(delta.earnedGroups.map((g) => g.id)).toEqual(["west-coast"]);
    expect(delta.earnedMilestones).toEqual([
      { uniqueRegions: 10, points: 20 },
    ]);
    expect(delta.lostGroups).toEqual([]);
    expect(delta.lostMilestones).toEqual([]);
  });
});
