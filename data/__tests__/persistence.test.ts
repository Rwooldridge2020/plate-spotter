// Tests for the local persistence format (Task 14).
// Covers the serialize/parse round trip, defensive parsing of corrupt
// or foreign data, and rebuilding full Region records from saved states.

import {
  buildRegions,
  parsePersisted,
  serializePersisted,
  toPersistedData,
  type PersistedData,
} from "../persistence";
import { REGIONS } from "../regions";

describe("serialize/parse round trip", () => {
  it("restores high score and region states exactly", () => {
    const data: PersistedData = {
      highScore: 340,
      regionStates: { CA: "both", NY: "car", ON: "truck" },
    };
    expect(parsePersisted(serializePersisted(data))).toEqual(data);
  });

  it("restores an empty trip", () => {
    const data: PersistedData = { highScore: 0, regionStates: {} };
    expect(parsePersisted(serializePersisted(data))).toEqual(data);
  });

  // Task 29: the active theme id rides along in the same record.
  it("restores the theme id", () => {
    const data: PersistedData = {
      highScore: 10,
      regionStates: {},
      themeId: "fall",
    };
    expect(parsePersisted(serializePersisted(data))).toEqual(data);
  });

  it("loads a pre-theme save with no theme id", () => {
    const legacy = JSON.stringify({ highScore: 50, regionStates: {} });
    expect(parsePersisted(legacy)).toEqual({
      highScore: 50,
      regionStates: {},
    });
  });
});

describe("parsePersisted defensive parsing", () => {
  it("returns null when nothing is stored", () => {
    expect(parsePersisted(null)).toBeNull();
  });

  it("returns null for corrupt JSON", () => {
    expect(parsePersisted("{not json")).toBeNull();
  });

  it("returns null for non-object JSON", () => {
    expect(parsePersisted("42")).toBeNull();
    expect(parsePersisted('"hello"')).toBeNull();
  });

  it("drops unknown region IDs and invalid states", () => {
    const parsed = parsePersisted(
      JSON.stringify({
        highScore: 100,
        regionStates: { CA: "both", XX: "car", TX: "purple", FL: 3 },
      })
    );
    expect(parsed).toEqual({
      highScore: 100,
      regionStates: { CA: "both" },
    });
  });

  it("sanitizes a bad high score to 0", () => {
    expect(parsePersisted('{"highScore": -5}')?.highScore).toBe(0);
    expect(parsePersisted('{"highScore": "lots"}')?.highScore).toBe(0);
    expect(parsePersisted('{"highScore": 12.9}')?.highScore).toBe(12);
    expect(parsePersisted("{}")?.highScore).toBe(0);
  });
});

describe("buildRegions", () => {
  it("rebuilds all 61 regions with saved states and derived flags", () => {
    const regions = buildRegions({
      highScore: 0,
      regionStates: { CA: "both", TX: "truck", FL: "car" },
    });
    expect(Object.keys(regions)).toHaveLength(61);
    expect(regions.CA).toMatchObject({
      state: "both",
      carSeen: true,
      truckSeen: true,
    });
    expect(regions.TX).toMatchObject({
      state: "truck",
      carSeen: false,
      truckSeen: true,
    });
    expect(regions.FL).toMatchObject({
      state: "car",
      carSeen: true,
      truckSeen: false,
    });
    expect(regions.WY).toMatchObject({
      state: "unseen",
      carSeen: false,
      truckSeen: false,
    });
  });

  it("keeps seed names", () => {
    const regions = buildRegions({ highScore: 0, regionStates: {} });
    expect(regions.ON.name).toBe("Ontario");
  });
});

describe("toPersistedData", () => {
  it("omits unseen regions and keeps the high score", () => {
    const regions = buildRegions({
      highScore: 0,
      regionStates: { CA: "car", PE: "both" },
    });
    expect(toPersistedData(275, regions)).toEqual({
      highScore: 275,
      regionStates: { CA: "car", PE: "both" },
    });
  });

  it("round-trips through buildRegions", () => {
    const original = REGIONS.map((r) => ({ ...r }));
    const marked = buildRegions({
      highScore: 0,
      regionStates: { AK: "both", HI: "car", QC: "truck" },
    });
    const restored = buildRegions(toPersistedData(0, marked));
    expect(restored).toEqual(marked);
    expect(original).toHaveLength(61);
  });
});
