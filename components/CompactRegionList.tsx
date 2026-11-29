// Compact tappable name list for small/hard-to-tap map regions.
//
// On the map these regions are true-size and tiny (RI, DE, DC, CT,
// NJ, VT, NH, MA, PE), so this list is the guaranteed-tappable fallback.
//
// Deliberately presentational like RegionMap: it takes each region's current
// PlateState as props, shows each row's state dot in the active theme, and exposes
// an onRegionPress(id) callback. App wires taps into the state engine —
// do not add state logic here.

import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PlateState } from "../data/regions";
import { REGIONS } from "../data/regions";
import { DEFAULT_THEME, type MapTheme } from "../data/themes";
import { StateSwatch } from "./StateSwatch";

// IDs of regions too small to tap reliably on the map, in rough
// north-to-south geographic order (PE last — it's Canadian).
export const COMPACT_REGION_IDS = [
  "VT",
  "NH",
  "MA",
  "RI",
  "CT",
  "NJ",
  "DE",
  "DC",
  "PE",
] as const;

export interface CompactRegionListProps {
  /** Current PlateState per region ID; missing IDs render as unseen. */
  regionStates: Record<string, PlateState>;
  /** Called with the region ID when its row is tapped. */
  onRegionPress: (id: string) => void;
  /** The active theme; each row's dot shows that state's theme fill. */
  theme?: MapTheme;
}

const regionNameById: Record<string, string> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.name])
);

export function CompactRegionList({
  regionStates,
  onRegionPress,
  theme = DEFAULT_THEME,
}: CompactRegionListProps) {
  return (
    <View>
      {COMPACT_REGION_IDS.map((id) => {
        const state: PlateState = regionStates[id] ?? "unseen";
        return (
          <Pressable
            key={id}
            onPress={() => onRegionPress(id)}
            style={styles.row}
            accessibilityRole="button"
            accessibilityLabel={`${regionNameById[id] ?? id}, ${state}`}
          >
            <StateSwatch theme={theme} state={state} style={styles.swatch} />
            <Text style={styles.name}>{regionNameById[id] ?? id}</Text>
            <Text style={styles.abbr}>{id}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#CCCCCC",
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#000000",
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  abbr: {
    fontSize: 14,
    color: "#666666",
    marginLeft: 8,
  },
});
