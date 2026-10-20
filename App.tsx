// Plate Spotter app root.
// Task 8: map taps wired to the state engine.
// Task 10: Map/List toggle in the top bar.
// Task 11: Trip/Score panel (Current Trip + High Score).
// Task 12: hidden bonus pop-up notifications.
// Task 13: Reset Trip (full reset to gray, High Score unchanged).
// Task 14: local persistence via AsyncStorage.
// Task 15: hamburger menu (Reset Trip, About, theme placeholder).
// Task 16: Share (map image + score via the native share sheet).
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
// never lowered (a Reset Trip must not touch it). Each tap also runs
// bonus detection (data/bonuses.ts): newly earned bonuses queue a brief
// pop-up with the exact Game Rules text; lost bonuses show nothing.
// Reset Trip restores every region to unseen (score and count derive
// back to 0, bonuses become earnable again) and clears queued pop-ups;
// High Score is untouched. State is persisted locally with
// AsyncStorage after every change (data/storage.ts) and restored on
// launch, so the trip and High Score survive a full app restart.
// Share snapshots the map on-device (react-native-view-shot) with the
// Current Trip score overlaid, then hands the PNG to the native share
// sheet (expo-sharing) — no server or network upload is involved.

import { StatusBar } from "expo-status-bar";
import * as Sharing from "expo-sharing";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import { AboutScreen } from "./components/AboutScreen";
import { BonusPopup } from "./components/BonusPopup";
import { CompactRegionList } from "./components/CompactRegionList";
import { HamburgerMenu } from "./components/HamburgerMenu";
import { RegionListView } from "./components/RegionListView";
import { RegionMap } from "./components/RegionMap";
import { ScorePanel } from "./components/ScorePanel";
import { diffBonuses } from "./data/bonuses";
import { buildRegions, toPersistedData } from "./data/persistence";
import { REGIONS, type PlateState, type Region } from "./data/regions";
import { computeScore, countUniqueMarkedRegions } from "./data/score";
import { loadPersistedData, savePersistedData } from "./data/storage";
import { advanceRegion } from "./data/tapCycle";

type ViewMode = "map" | "list";

/** How long each bonus pop-up stays on screen. */
const POPUP_DURATION_MS = 3000;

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
  const [popupQueue, setPopupQueue] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutVisible, setAboutVisible] = useState(false);
  const [sharing, setSharing] = useState(false);
  const mapCaptureRef = useRef<ComponentRef<typeof View>>(null);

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

  // Restore the persisted trip and High Score once, on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const persisted = await loadPersistedData();
      if (!cancelled && persisted) {
        setRegions(buildRegions(persisted));
        setHighScore(persisted.highScore);
      }
      if (!cancelled) {
        setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save after every change — but only once the stored data has been
  // loaded, so the initial empty state can't overwrite it on launch.
  useEffect(() => {
    if (!loaded) return;
    void savePersistedData(toPersistedData(highScore, regions));
  }, [loaded, regions, highScore]);

  // Show queued bonus pop-ups one at a time, auto-dismissing each.
  useEffect(() => {
    if (popupQueue.length === 0) return;
    const timer = setTimeout(() => {
      setPopupQueue((queue) => queue.slice(1));
    }, POPUP_DURATION_MS);
    return () => clearTimeout(timer);
  }, [popupQueue]);

  const handleRegionPress = (id: string) => {
    const region = regions[id];
    if (!region) return;
    const nextRegions = { ...regions, [id]: advanceRegion(region) };
    // Bonus detection runs on every change; only newly earned bonuses
    // pop up. Newly lost bonuses intentionally show nothing.
    const delta = diffBonuses(regionList, Object.values(nextRegions));
    setRegions(nextRegions);
    const messages = [
      ...delta.earnedGroups.map((group) => group.popupText),
      ...delta.earnedMilestones.map(
        (milestone) =>
          `${milestone.uniqueRegions} Regions — +${milestone.points}`
      ),
    ];
    if (messages.length > 0) {
      setPopupQueue((queue) => [...queue, ...messages]);
    }
  };

  // Reset Trip: every region back to unseen, no confirmation dialog.
  // Bonuses derive from region state, so they become earnable again;
  // High Score is deliberately not touched.
  const handleResetTrip = () => {
    setRegions(initialRegions());
    setPopupQueue([]);
  };

  const handleMenuResetTrip = () => {
    setMenuOpen(false);
    handleResetTrip();
  };

  const handleMenuAbout = () => {
    setMenuOpen(false);
    setAboutVisible(true);
  };

  const handleMenuShare = () => {
    setMenuOpen(false);
    // The snapshot captures the map, so make sure it's on screen.
    if (view !== "map") {
      setView("map");
    }
    setSharing(true);
  };

  // Snapshot the map (with the score overlay rendered while `sharing`)
  // and open the native share sheet. Runs after the overlay paints.
  useEffect(() => {
    if (!sharing) return;
    let live = true;
    (async () => {
      // Brief pause so a just-switched-to map and the score overlay
      // are painted before the snapshot is taken.
      await new Promise((resolve) => setTimeout(resolve, 150));
      try {
        const uri = await captureRef(mapCaptureRef, {
          format: "png",
          quality: 1,
        });
        if (live && (await Sharing.isAvailableAsync())) {
          await Sharing.shareAsync(uri, {
            mimeType: "image/png",
            dialogTitle: "Share my Plate Spotter map",
          });
        }
      } catch {
        // Capture/share failure or dismissal: nothing to undo.
      }
      if (live) {
        setSharing(false);
      }
    })();
    return () => {
      live = false;
    };
  }, [sharing]);

  return (
    <View style={styles.container}>
      {menuOpen && (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setMenuOpen(false)}
          accessibilityLabel="Close menu"
        />
      )}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <HamburgerMenu
            open={menuOpen}
            onToggle={() => setMenuOpen((value) => !value)}
            onResetTrip={handleMenuResetTrip}
            onShare={handleMenuShare}
            onAbout={handleMenuAbout}
          />
          <Text style={styles.title}>Plate Spotter</Text>
        </View>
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
        onResetTrip={handleResetTrip}
      />
      <View style={styles.body}>
        {view === "map" ? (
          <>
            <View style={styles.map} ref={mapCaptureRef} collapsable={false}>
              <RegionMap
                regionStates={regionStates}
                onRegionPress={handleRegionPress}
              />
              {sharing && (
                <View style={styles.shareBadge} pointerEvents="none">
                  <Text style={styles.shareBadgeText}>
                    Plate Spotter · Current Trip: {currentScore}
                  </Text>
                </View>
              )}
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
        <BonusPopup message={popupQueue[0] ?? null} />
      </View>
      <AboutScreen
        visible={aboutVisible}
        onClose={() => setAboutVisible(false)}
      />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  body: {
    flex: 1,
  },
  menuBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginTop: 48,
    marginBottom: 8,
    zIndex: 30,
  },
  topBarLeft: {
    flexDirection: "row",
    alignItems: "center",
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
  shareBadge: {
    position: "absolute",
    left: 12,
    bottom: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#CCCCCC",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  shareBadgeText: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333333",
  },
  list: {
    maxHeight: "40%",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#CCCCCC",
  },
});
