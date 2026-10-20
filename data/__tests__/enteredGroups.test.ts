// Unit tests for bonus-region entry detection (Task 21).
// diffEnteredGroups reports the bonus groups that gained their first
// marked region in a change — the "[Region name] unlocked" pop-ups.

import { REGIONS, type Region } from "../regions";
import { advanceRegion } from "../tapCycle";
import { diffEnteredGroups } from "../bonuses";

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

const enteredIds = (prev: Region[], next: Region[]) =>
  diffEnteredGroups(prev, next).map((g) => g.id);

describe("diffEnteredGroups", () => {
  test("first tap on Maine enters New England, East Coast, and Northern Border", () => {
    const before = freshRegions();
    const after = tapped(before, "ME");
    expect(enteredIds(before, after)).toEqual([
      "new-england",
      "east-coast",
      "northern-border",
    ]);
  });

  test("first tap on California enters West Coast and Southern Border", () => {
    const before = freshRegions();
    const after = tapped(before, "CA");
    expect(enteredIds(before, after)).toEqual([
      "west-coast",
      "southern-border",
    ]);
  });

  test("a truck-only mark also counts as entering", () => {
    const before = freshRegions();
    const after = tapTimes(before, "TX", 2); // unseen -> car -> truck
    expect(enteredIds(before, after)).toContain("southwest");
  });

  test("a second state in an already-entered group enters nothing new", () => {
    let regions = freshRegions();
    regions = tapped(regions, "ME");
    const before = regions;
    const after = tapped(before, "NH");
    expect(enteredIds(before, after)).toEqual([]);
  });

  test("states in no bonus group enter nothing", () => {
    for (const id of ["WY", "KY", "TN", "AR", "WV"]) {
      const before = freshRegions();
      const after = tapped(before, id);
      expect(enteredIds(before, after)).toEqual([]);
    }
  });

  test("clearing the only marked state and re-marking it fires again", () => {
    let regions = freshRegions();
    regions = tapped(regions, "ME"); // entered
    const cleared = tapTimes(regions, "ME", 3); // car -> truck -> both -> unseen
    expect(enteredIds(regions, cleared)).toEqual([]);
    const remarked = tapped(cleared, "ME");
    expect(enteredIds(cleared, remarked)).toEqual([
      "new-england",
      "east-coast",
      "northern-border",
    ]);
  });

  test("no re-fire while another group member stays marked", () => {
    let regions = freshRegions();
    regions = tapped(regions, "ME");
    regions = tapped(regions, "NH"); // New England now has ME + NH
    const meCleared = tapTimes(regions, "ME", 3); // NH still marked
    const meRemarked = tapped(meCleared, "ME");
    // New England / East Coast / Northern Border all still have NH (and
    // Northern Border + East Coast also still count NH), so re-marking
    // Maine enters nothing.
    expect(enteredIds(meCleared, meRemarked)).toEqual([]);
  });

  test("an unchanged state enters nothing", () => {
    const regions = tapped(freshRegions(), "ME");
    expect(enteredIds(regions, regions)).toEqual([]);
  });
});
