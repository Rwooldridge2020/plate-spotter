// Color key for the map (Task 19).
//
// A static legend shown in Map view directly below the map and above the
// compact state list, so players can see what each plate color means:
// light gray = Unseen, red = Car only, blue = Truck only, purple = Both.
// Swatch colors come from STATE_COLORS in RegionMap — the exact colors the
// map itself uses — so the key can never drift from the map. Purely
// presentational: no state, no presses.
//
// Task 28: swatches show the active theme's fills — a pattern swatch is
// a small crop of that state's theme image.

import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { PlateState } from "../data/regions";
import { DEFAULT_THEME, type MapTheme } from "../data/themes";

const ENTRIES: { state: PlateState; label: string }[] = [
  { state: "unseen", label: "Unseen" },
  { state: "car", label: "Car only" },
  { state: "truck", label: "Truck only" },
  { state: "both", label: "Both" },
];

export function MapLegend({ theme = DEFAULT_THEME }: { theme?: MapTheme }) {
  return (
    <View style={styles.row} accessibilityLabel="Map color key">
      {ENTRIES.map(({ state, label }) => {
        const fill = theme.fills[state];
        return (
          <View key={state} style={styles.entry}>
            {fill.kind === "pattern" ? (
              <Image
                source={fill.image}
                style={styles.swatch}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[styles.swatch, { backgroundColor: fill.color }]}
              />
            )}
            <Text style={styles.label}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: 16,
    rowGap: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  entry: {
    flexDirection: "row",
    alignItems: "center",
  },
  swatch: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 6,
    borderWidth: 1,
    borderColor: "#000000",
  },
  label: {
    fontSize: 14,
    color: "#333333",
  },
});
