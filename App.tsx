// Plate Spotter app root.
// Task 8: map taps wired to the state engine.
// Task 10: Map/List toggle in the top bar.
// Task 11: Trip/Score panel (Current Trip + High Score).
//
// App owns the trip's region state. Every tap — on the SVG map, the
// compact list, or the full list — routes through advanceRegion
// (data/tapCycle.ts), and the new PlateState flows straight back down as
// props, so colors update live with no confirmation step. The region
// state lives above the Map/List switch, so toggling views never loses
// or resets it; both views always reflect the same underlying data.
// Scores are derived from the region state on every render via the
// score engine (data/score.ts) — never accumulated. High Score is kept
// separately: it rises whenever the Current Trip score passes it and is
// never lowered (a Reset Trip must not touch it). Bonuses and
// persistence land in later tasks.

import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CompactRegionList } from "./components/CompactRegionList";
import { RegionListView } from "./components/RegionListView";
import { RegionMap } from "./components/RegionMap";
import { ScorePanel } from "./components/ScorePanel";
import { REGIONS, type PlateState, type Region } from "./data/regions";
import { computeScore, countUniqueMarkedRegions } from "./data/score";
import { advanceRegion } from "./data/tapCycle";

type ViewMode = "map" | "list";

function initialRegions(): Record<string, Region> {
  return Object.fromEntries(
    REGIONS.map((region) => [region.id, { ...region }])
  );
}

export default function App() {
  const [regions, setRegions] =
    useState<Record<string, Region>>(initialRegions);
  const [view, setView] = useState<ViewMode>("map");
  const [highScore, setHighScore] = useState(0);

  const regionStates = useMemo<Record<string, PlateState>>(
    () =>
      Object.fromEntries(
        Object.values(regions).map((region) => [region.id, region.state])
      ),
    [regions]
  );

  const regionList = useMemo(() => Object.values(regions), [regions]);
  const currentScore = useMemo(
    () => computeScore(regionList),
    [regionList]
  );
  const uniqueRegionCount = useMemo(
    () => countUniqueMarkedRegions(regionList),
    [regionList]
  );

  // High Score only ever rises: whenever the Current Trip passes it.
  useEffect(() => {
    if (currentScore > highScore) {
      setHighScore(currentScore);
    }
  }, [currentScore, highScore]);

  const handleRegionPress = (id: string) => {
    setRegions((prev) => {
      const region = prev[id];
      if (!region) return prev;
      return { ...prev, [id]: advanceRegion(region) };
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Plate Spotter</Text>
        <View style={styles.toggle}>
          {(["map", "list"] as const).map((mode) => {
            const active = view === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => setView(mode)}
                style={[styles.toggleSegment, active && styles.toggleActive]}
                accessibilityRole="button"
                accessibilityLabel={`${mode === "map" ? "Map" : "List"} view`}
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.toggleText,
                    active && styles.toggleTextActive,
                  ]}
                >
                  {mode === "map" ? "Map" : "List"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <ScorePanel
        currentScore={currentScore}
        highScore={highScore}
        uniqueRegionCount={uniqueRegionCount}
      />
      {view === "map" ? (
        <>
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
        </>
      ) : (
        <RegionListView
          regionStates={regionStates}
          onRegionPress={handleRegionPress}
        />
      )}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginTop: 48,
    marginBottom: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
  },
  toggle: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#999999",
    borderRadius: 8,
    overflow: "hidden",
  },
  toggleSegment: {
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  toggleActive: {
    backgroundColor: "#333333",
  },
  toggleText: {
    fontSize: 14,
    color: "#333333",
  },
  toggleTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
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
