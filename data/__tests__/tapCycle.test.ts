// Unit tests for the tap-cycle logic.
// Covers all 4 transitions of the 5-step cycle:
// unseen → car → truck → both → unseen (clear).

import { advanceRegion, nextPlateState } from "../tapCycle";
import type { PlateState, Region } from "../regions";

describe("nextPlateState", () => {
  it("advances unseen → car", () => {
    expect(nextPlateState("unseen")).toBe("car");
  });

  it("advances car → truck", () => {
    expect(nextPlateState("car")).toBe("truck");
  });

  it("advances truck → both", () => {
    expect(nextPlateState("truck")).toBe("both");
  });

  it("advances both → unseen (clear)", () => {
    expect(nextPlateState("both")).toBe("unseen");
  });

  it("throws on an invalid state", () => {
    expect(() => nextPlateState("unknown" as PlateState)).toThrow(
      "Invalid PlateState"
    );
  });
});

describe("advanceRegion", () => {
  const base: Region = {
    id: "CA",
    name: "California",
    state: "unseen",
    carSeen: false,
    truckSeen: false,
  };

  it("walks the full cycle keeping carSeen/truckSeen in sync", () => {
    const expected: Array<[PlateState, boolean, boolean]> = [
      ["car", true, false],
      ["truck", false, true],
      ["both", true, true],
      ["unseen", false, false],
    ];

    let region = base;
    for (const [state, carSeen, truckSeen] of expected) {
      region = advanceRegion(region);
      expect(region.state).toBe(state);
      expect(region.carSeen).toBe(carSeen);
      expect(region.truckSeen).toBe(truckSeen);
    }
  });

  it("preserves the region id and name", () => {
    const region = advanceRegion(base);
    expect(region.id).toBe("CA");
    expect(region.name).toBe("California");
  });

  it("does not mutate the input region", () => {
    const region = advanceRegion(base);
    expect(base.state).toBe("unseen");
    expect(base.carSeen).toBe(false);
    expect(base.truckSeen).toBe(false);
    expect(region).not.toBe(base);
  });
});
