// Saved selections must be on the map's first mount. The map stays
// unmounted until AsyncStorage resolves, then mounts once with those
// states. No tap is involved.

import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import App from "../App";
import { RegionMap } from "../components/RegionMap";
import type { PersistedData } from "../data/persistence";
import { loadPersistedData } from "../data/storage";

jest.mock("../data/storage", () => ({
  loadPersistedData: jest.fn(),
  savePersistedData: jest.fn(() => Promise.resolve()),
}));

const loadPersistedDataMock = jest.mocked(loadPersistedData);

const saved: PersistedData = {
  highScore: 80,
  regionStates: { CA: "car", TX: "truck", NY: "both" },
  themeId: "default",
};

function maps(renderer: TestRenderer.ReactTestRenderer) {
  return renderer.root.findAllByType(RegionMap);
}

describe("restored map", () => {
  it("mounts RegionMap once, with the saved selections, and never before", async () => {
    let resolveLoad: (value: PersistedData | null) => void = () => {};
    loadPersistedDataMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        })
    );

    let renderer: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<App />);
    });

    expect(maps(renderer!)).toHaveLength(0);

    await act(async () => {
      resolveLoad(saved);
    });

    const mounted = maps(renderer!);
    expect(mounted).toHaveLength(1);
    expect(mounted[0].props.regionStates.CA).toBe("car");
    expect(mounted[0].props.regionStates.TX).toBe("truck");
    expect(mounted[0].props.regionStates.NY).toBe("both");
    expect(mounted[0].props.regionStates.FL).toBe("unseen");
  });
});
