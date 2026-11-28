// Presentational SVG map of all 61 Plate Spotter regions (Task 6).
//
// This component is deliberately stateless: it takes each region's current
// PlateState as props, colors shapes per the Game Rules palette, and exposes
// an onRegionPress(id) callback. Wiring taps into the state engine is
// Task 8's job — do not add state logic here.
//
// Colors (Game Rules & Data, source of truth):
//   unseen -> neutral light gray, car -> red, truck -> blue, both -> purple
//
// Task 28: fills come from the active theme (data/themes.ts). A theme
// fill is a flat color or a PNG pattern; patterns are SVG <Pattern>
// fills in userSpaceOnUse, i.e. one continuous tiled picture behind the
// whole map — each region's shape crops the part behind it, and the
// picture repeats for regions larger than one tile.

import React from "react";
import { Svg, Path, G, Rect, Defs, Pattern, Image as SvgImage } from "react-native-svg";
import type { PlateState } from "../data/regions";
import { MAP_VIEWBOX, REGION_PATHS } from "../data/mapPaths";
import { IDENTITY_ZOOM, type MapZoom } from "../data/mapZoom";
import { DEFAULT_THEME, type MapTheme } from "../data/themes";

const PLATE_STATES: PlateState[] = ["unseen", "car", "truck", "both"];

function defaultColor(state: PlateState): string {
  const fill = DEFAULT_THEME.fills[state];
  return fill.kind === "color" ? fill.color : "#D5D5D5";
}

// The Default theme's flat colors — the Game Rules palette. List views
// keep using these as their state dots under every theme.
export const STATE_COLORS: Record<PlateState, string> = {
  unseen: defaultColor("unseen"),
  car: defaultColor("car"),
  truck: defaultColor("truck"),
  both: defaultColor("both"),
};

// Pattern tile size in viewBox units. The theme PNGs are 512x763
// (portrait), so the tile keeps that aspect: 240x358. One tile is
// about as wide as Texas, so big regions show roughly one picture and
// the tiling repeats beyond that.
const PATTERN_TILE_WIDTH = 240;
const PATTERN_TILE_HEIGHT = 358;

const patternId = (state: PlateState) => `theme-pattern-${state}`;

export interface RegionMapProps {
  /** Current PlateState per region ID; missing IDs render as unseen. */
  regionStates: Record<string, PlateState>;
  /** Called with the region ID when its shape is tapped. */
  onRegionPress: (id: string) => void;
  /**
   * Task 24: zoom applied to the whole map (scale + translation in
   * viewBox units, computed by data/mapZoom.ts). Defaults to the full
   * map. Still purely presentational — App owns the zoom state.
   */
  zoom?: MapZoom;
  /** Task 28: the active theme supplying every state's fill. */
  theme?: MapTheme;
  /** Optional explicit size; defaults to filling the parent. */
  width?: number | string;
  height?: number | string;
}

// Alaska/Hawaii insets (per Ryan's layout, revised 2026-10-20 for
// Task 20: each inset sits in its own bordered box on the right side of
// the map, out in the Atlantic — the band below the mainland stays
// clear for Mexican states later). AK in true position overlaps
// Canada's band and HI is a tiny sliver, so both are repositioned and
// scaled. For source bbox (x1,y1)-(x2,y2), scale s, target top-left
// (tx,ty): transform = translate(tx - s*x1, ty - s*y1) scale(s).
//   AK: source bbox (542,165)-(1115,772), s=0.5  -> ~287x304 at (2098,1190)
//       (Task 20: enlarged to about the size of Texas, ~283x301)
//   HI: source bbox (1,1202)-(86,1355),   s=1.3  -> ~111x199 at (2186,1551)
// Each shape is centered in its box (INSET_BOXES below). The viewBox
// extends to x=2460 (past the data edge) so the boxes sit in open
// ocean: measured clearance is 34+ map units between any box edge and
// the nearest land.
const INSET_TRANSFORMS: Record<string, string> = {
  AK: "translate(1827,1107.5) scale(0.5)",
  HI: "translate(2184.7,-12.1) scale(1.3)",
};

// Bordered boxes behind the AK/HI insets, in viewBox coordinates.
const INSET_BOXES: Record<
  string,
  { x: number; y: number; width: number; height: number }
> = {
  AK: { x: 2080, y: 1172, width: 323, height: 340 },
  HI: { x: 2080, y: 1536, width: 323, height: 228 },
};

// Draw order for the regions. DC's square sits on top of Maryland, so
// it is drawn last.
const ORDERED_REGION_IDS = Object.keys(REGION_PATHS).sort((a, b) =>
  a === "DC" ? 1 : b === "DC" ? -1 : 0
);

export function RegionMap({
  regionStates,
  onRegionPress,
  zoom = IDENTITY_ZOOM,
  theme = DEFAULT_THEME,
  width = "100%",
  height = "100%",
}: RegionMapProps) {
  const fillFor = (state: PlateState): string => {
    const fill = theme.fills[state];
    return fill.kind === "pattern" ? `url(#${patternId(state)})` : fill.color;
  };

  // Task 24: one transform on a wrapper group zooms the whole map —
  // mainland, inset boxes, and all. Hit-testing follows the transform,
  // so taps keep landing on the right region at any zoom level.
  const zoomTransform =
    zoom.scale !== 1 || zoom.tx !== 0 || zoom.ty !== 0
      ? `translate(${zoom.tx},${zoom.ty}) scale(${zoom.scale})`
      : undefined;

  return (
    <Svg viewBox={MAP_VIEWBOX} width={width} height={height}>
      <Defs>
        {PLATE_STATES.map((state) => {
          const fill = theme.fills[state];
          if (fill.kind !== "pattern") return null;
          return (
            <Pattern
              key={state}
              id={patternId(state)}
              patternUnits="userSpaceOnUse"
              patternContentUnits="userSpaceOnUse"
              width={PATTERN_TILE_WIDTH}
              height={PATTERN_TILE_HEIGHT}
            >
              <SvgImage
                href={fill.image}
                x={0}
                y={0}
                width={PATTERN_TILE_WIDTH}
                height={PATTERN_TILE_HEIGHT}
                preserveAspectRatio="none"
              />
            </Pattern>
          );
        })}
      </Defs>
      <G transform={zoomTransform}>
        {ORDERED_REGION_IDS.map((id) => {
          const paths = REGION_PATHS[id].map((d, i) => (
            <Path
              key={`${id}-${i}`}
              d={d}
              fill={fillFor(regionStates[id] ?? "unseen")}
              stroke="#000000"
              strokeWidth={2}
              onPress={() => onRegionPress(id)}
            />
          ));
          const transform = INSET_TRANSFORMS[id];
          if (!transform) {
            return <React.Fragment key={id}>{paths}</React.Fragment>;
          }
          const box = INSET_BOXES[id];
          return (
            <React.Fragment key={id}>
              {box && (
                <Rect
                  x={box.x}
                  y={box.y}
                  width={box.width}
                  height={box.height}
                  fill="#FFFFFF"
                  stroke="#000000"
                  strokeWidth={2}
                />
              )}
              <G transform={transform}>{paths}</G>
            </React.Fragment>
          );
        })}
      </G>
    </Svg>
  );
}
