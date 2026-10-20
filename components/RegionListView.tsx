// Full scrollable list of all 61 regions (Task 9 — List View screen).
//
// Deliberately presentational like RegionMap and CompactRegionList: it
// takes each region's current PlateState as props, shows a color indicator
// matching that state (Game Rules palette via STATE_COLORS), and exposes
// an onRegionPress(id) callback. App owns the state, so rows tapped here
// cycle through the same tap-cycle logic and stay in sync with Map View.
// The Map/List toggle that switches to this screen is Task 10.

import React from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { REGIONS, type PlateState, type Region } from "../data/regions";
import { STATE_COLORS } from "./RegionMap";

export interface RegionListViewProps {
  /** Current PlateState per region ID; missing IDs render as unseen. */
  regionStates: Record<string, PlateState>;
  /** Called with the region ID when its row is tapped. */
  onRegionPress: (id: string) => void;
}

export function RegionListView({
  regionStates,
  onRegionPress,
}: RegionListViewProps) {
  const renderRow = ({ item }: { item: Region }) => {
    const state: PlateState = regionStates[item.id] ?? "unseen";
    return (
      <Pressable
        onPress={() => onRegionPress(item.id)}
        style={styles.row}
        accessibilityRole="button"
        accessibilityLabel={`${item.name}, ${state}`}
      >
        <View
          style={[styles.swatch, { backgroundColor: STATE_COLORS[state] }]}
        />
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.abbr}>{item.id}</Text>
      </Pressable>
    );
  };

  return (
    <FlatList
      data={REGIONS}
      keyExtractor={(item) => item.id}
      renderItem={renderRow}
    />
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
