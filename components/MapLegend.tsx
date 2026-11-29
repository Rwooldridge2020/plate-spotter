// Color key for the map.
//
// A static legend shown in Map view directly below the map and above the
// compact state list, so players can see what each plate color means:
// light gray = Unseen, red = Car only, blue = Truck only, purple = Both.
// Swatches show the active theme's fills (via StateSwatch) — the same
// fills the map itself uses — so the key can never drift from the map.
// A pattern swatch is a small crop of that state's theme image. Purely
// presentational: no state, no presses.

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { PlateState } from "../data/regions";
import { DEFAULT_THEME, type MapTheme } from "../data/themes";
import { StateSwatch } from "./StateSwatch";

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
        return (
          <View key={state} style={styles.entry}>
            <StateSwatch theme={theme} state={state} style={styles.swatch} />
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
