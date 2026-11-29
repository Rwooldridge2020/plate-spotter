// List View state dots show the active theme's fills, not the
// Default palette under every theme.

import React from "react";
import { Image, View } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { RegionListView } from "../RegionListView";
import { CompactRegionList } from "../CompactRegionList";
import { DEFAULT_THEME, FALL_THEME, type MapTheme } from "../../data/themes";
import { REGIONS, type PlateState } from "../../data/regions";

const STATES: PlateState[] = ["unseen", "car", "truck", "both"];
// Mark the first rows of the full list (FlatList renders only its first
// batch in tests) and the compact list's regions.
const regionStates: Record<string, PlateState> = {
  [REGIONS[1].id]: "car",
  [REGIONS[2].id]: "truck",
  [REGIONS[3].id]: "both",
  RI: "car",
  DE: "truck",
  DC: "both",
};

function renderList(
  List: typeof RegionListView | typeof CompactRegionList,
  theme: MapTheme,
) {
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <List
        regionStates={regionStates}
        onRegionPress={() => {}}
        theme={theme}
      />,
    );
  });
  return renderer;
}

function swatch(renderer: TestRenderer.ReactTestRenderer, state: PlateState) {
  return renderer.root.findAll(
    (node) =>
      (node.type === Image || node.type === View) &&
      node.props.testID === `swatch-${state}`,
  )[0];
}

describe.each([
  ["RegionListView", RegionListView],
  ["CompactRegionList", CompactRegionList],
])("%s state dots follow the theme", (_name, List) => {
  it("uses the Default theme's flat colors", () => {
    const renderer = renderList(List, DEFAULT_THEME);
    for (const state of STATES) {
      const fill = DEFAULT_THEME.fills[state];
      if (fill.kind !== "color") throw new Error("Default should be flat");
      const dot = swatch(renderer, state);
      expect(dot.type).toBe(View);
      expect(dot.props.style).toContainEqual({ backgroundColor: fill.color });
    }
  });

  it("uses the active theme's pattern images", () => {
    const renderer = renderList(List, FALL_THEME);
    for (const state of STATES) {
      const fill = FALL_THEME.fills[state];
      if (fill.kind !== "pattern") throw new Error("Fall should be patterned");
      const dot = swatch(renderer, state);
      expect(dot.type).toBe(Image);
      expect(dot.props.source).toBe(fill.image);
    }
  });
});
