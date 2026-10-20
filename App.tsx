// Plate Spotter app root (Task 8: map taps wired to the state engine).
//
// App owns the trip's region state. Every tap — on the SVG map or on the
// compact list — routes through advanceRegion (data/tapCycle.ts), and the
// new PlateState flows straight back down as props, so colors update live
// with no confirmation step. Score, bonuses, and persistence land in later
// tasks; this state shape (Record<regionId, Region>) is what they'll use.

import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { CompactRegionList } from "./components/CompactRegionList";
import { RegionMap } from "./components/RegionMap";
import { REGIONS, type PlateState, type Region } from "./data/regions";
import { advanceRegion } from "./data/tapCycle";

function initialRegions(): Record<string, Region> {
  return Object.fromEntries(
    REGIONS.map((region) => [region.id, { ...region }])
  );
}

export default function App() {
  const [regions, setRegions] =
    useState<Record<string, Region>>(initialRegions);

  const regionStates = useMemo<Record<string, PlateState>>(
    () =>
      Object.fromEntries(
        Object.values(regions).map((region) => [region.id, region.state])
      ),
    [regions]
  );

  const handleRegionPress = (id: string) => {
    setRegions((prev) => {
      const region = prev[id];
      if (!region) return prev;
      return { ...prev, [id]: advanceRegion(region) };
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Plate Spotter</Text>
      <View style={styles.map}>
        <RegionMap
          regionStates={regionStates}
          onRegionPress={handleRegionPress}
        />
      </View>
      <ScrollView style={styles.list}>
        <CompactRegionList
          regionStates={regionStates}
          onRegionPress={handleRegionPress}
        />
      </ScrollView>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 48,
    marginBottom: 8,
  },
  map: {
    flex: 1,
  },
  list: {
    maxHeight: "40%",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#CCCCCC",
  },
});
