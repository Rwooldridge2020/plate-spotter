// Compact tappable name list for small/hard-to-tap map regions (Task 7).
//
// On the Task 6 map these regions are true-size and tiny (RI, DE, DC, CT,
// NJ, VT, NH, MA, PE), so this list is the guaranteed-tappable fallback
// accepted by the Task 6 acceptance criteria.
//
// Deliberately presentational like RegionMap: it takes each region's current
// PlateState as props, colors rows per the Game Rules palette, and exposes
// an onRegionPress(id) callback. Wiring taps into the state engine is a
// later task — do not add state logic here.

import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { PlateState } from "../data/regions";
import { REGIONS } from "../data/regions";
import { STATE_COLORS } from "./RegionMap";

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
}

const regionNameById: Record<string, string> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.name])
);

export function CompactRegionList({
  regionStates,
  onRegionPress,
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
            <View
              style={[styles.swatch, { backgroundColor: STATE_COLORS[state] }]}
            />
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
