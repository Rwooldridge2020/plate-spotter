// Presentational SVG map of all 61 Plate Spotter regions (Task 6).
//
// This component is deliberately stateless: it takes each region's current
// PlateState as props, colors shapes per the Game Rules palette, and exposes
// an onRegionPress(id) callback. Wiring taps into the state engine is
// Task 8's job — do not add state logic here.
//
// Colors (Game Rules & Data, source of truth):
//   unseen -> neutral light gray, car -> red, truck -> blue, both -> purple

import React from "react";
import { Svg, Path, G } from "react-native-svg";
import type { PlateState } from "../data/regions";
import { MAP_VIEWBOX, REGION_PATHS } from "../data/mapPaths";

export const STATE_COLORS: Record<PlateState, string> = {
  unseen: "#D5D5D5",
  car: "#E53935",
  truck: "#1E88E5",
  both: "#8E24AA",
};

export interface RegionMapProps {
  /** Current PlateState per region ID; missing IDs render as unseen. */
  regionStates: Record<string, PlateState>;
  /** Called with the region ID when its shape is tapped. */
  onRegionPress: (id: string) => void;
  /** Optional explicit size; defaults to filling the parent. */
  width?: number | string;
  height?: number | string;
}

// Alaska/Hawaii insets (standard cartographic practice, per Ryan's layout:
// AK bottom-left below the mainland's west coast, HI to the RIGHT of AK,
// both sitting near the bottom edge below the mainland US). AK in true
// position overlaps Canada's band and HI is a tiny sliver, so both are
// repositioned. For source bbox (x1,y1)-(x2,y2), scale s, target
// top-left (tx,ty): transform = translate(tx - s*x1, ty - s*y1) scale(s).
//   AK: source bbox (542,165)-(1115,772), s=0.3  -> ~172x182 at (80,1500)
//   HI: source bbox (1,1202)-(86,1355),   s=1.3  -> ~111x199 at (370,1520)
const INSET_TRANSFORMS: Record<string, string> = {
  AK: "translate(-82.6,1450.5) scale(0.3)",
  HI: "translate(368.7,-42.6) scale(1.3)",
};

export function RegionMap({
  regionStates,
  onRegionPress,
  width = "100%",
  height = "100%",
}: RegionMapProps) {
  // DC's square sits on top of Maryland — draw it last.
  const orderedIds = Object.keys(REGION_PATHS).sort((a, b) =>
    a === "DC" ? 1 : b === "DC" ? -1 : 0
  );

  return (
    <Svg viewBox={MAP_VIEWBOX} width={width} height={height}>
      {orderedIds.map((id) => {
        const paths = REGION_PATHS[id].map((d, i) => (
          <Path
            key={`${id}-${i}`}
            d={d}
            fill={STATE_COLORS[regionStates[id] ?? "unseen"]}
            stroke="#FFFFFF"
            strokeWidth={2}
            onPress={() => onRegionPress(id)}
          />
        ));
        const transform = INSET_TRANSFORMS[id];
        return transform ? (
          <G key={id} transform={transform}>
            {paths}
          </G>
        ) : (
          <React.Fragment key={id}>{paths}</React.Fragment>
        );
      })}
    </Svg>
  );
}
