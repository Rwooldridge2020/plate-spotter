// Plate Spotter app root.
//
// App owns the trip's region state, High Score, theme, and map zoom.
// Every tap — on the SVG map, the compact list, or the full list —
// routes through advanceRegion (data/tapCycle.ts), and the new
// PlateState flows straight back down as props. The region state lives
// above the Map/List switch, so toggling views never loses it.
//
// Scores are derived from the region state on every render
// (data/score.ts), never accumulated. High Score rises only when a tap
// takes the Current Trip past it. Each tap also runs bonus detection
// (data/bonuses.ts): newly earned bonuses and first entries into a
// bonus region queue a brief pop-up; lost bonuses show nothing.
//
// Reset Trip and Reset High Score both confirm first (data/reset.ts).
// State is saved with AsyncStorage after every change (data/storage.ts)
// and restored on launch.
//
// Share Map captures the full map with a stats footer below it (shown
// only during the capture) and opens the share sheet — view-shot +
// expo-sharing on native, share/webShare.ts on web. From List view it
// switches to Map first. No upload.

import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import {
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { captureRef } from "react-native-view-shot";
import { captureMapImageOnWeb, shareFileOnWeb } from "./share/webShare";
import {
  SafeAreaProvider,
  initialWindowMetrics,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { AboutScreen } from "./components/AboutScreen";
import { BonusPopup } from "./components/BonusPopup";
import { ConfirmResetDialog } from "./components/ConfirmResetDialog";
import { CompactRegionList } from "./components/CompactRegionList";
import { HamburgerMenu } from "./components/HamburgerMenu";
import { MapLegend } from "./components/MapLegend";
import { MapZoomControls } from "./components/MapZoomControls";
import { RegionListView } from "./components/RegionListView";
import { RegionMap } from "./components/RegionMap";
import { ScorePanel } from "./components/ScorePanel";
import { diffBonuses, diffEnteredGroups } from "./data/bonuses";
import {
  IDENTITY_ZOOM,
  MAP_FRAME,
  MAX_ZOOM,
  MIN_ZOOM,
  panZoom,
  zoomStep,
  type MapZoom,
} from "./data/mapZoom";
import { buildRegions, toPersistedData } from "./data/persistence";
import { type PlateState, type Region } from "./data/regions";
import {
  STARTING_HIGH_SCORE,
  applyResetChoice,
  freshRegionMap,
  raiseHighScore,
  resetConfirmation,
  type ResetAction,
  type ResetChoice,
} from "./data/reset";
import { computeScore, countUniqueMarkedRegions } from "./data/score";
import { loadPersistedData, savePersistedData } from "./data/storage";
import { advanceRegion } from "./data/tapCycle";
import { DEFAULT_THEME, THEMES, themeById, type MapTheme } from "./data/themes";

type ViewMode = "map" | "list";

/**
 * Smallest gap above the top bar. On devices whose status bar, notch
 * or Dynamic Island is taller, the top bar moves down to clear it.
 */
const TOP_BAR_MIN_MARGIN = 48;

/** How long each bonus pop-up stays on screen. */
const POPUP_DURATION_MS = 3000;

/** "1 region" / "2 regions" — singular only for exactly 1. */
function counted(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function PlateSpotter() {
  const insets = useSafeAreaInsets();
  const [regions, setRegions] =
    useState<Record<string, Region>>(freshRegionMap);
  const [view, setView] = useState<ViewMode>("map");
  const [highScore, setHighScore] = useState(STARTING_HIGH_SCORE);
  // Which reset the confirm dialog is asking about, or null when closed.
  const [pendingReset, setPendingReset] = useState<ResetAction | null>(null);
  const [popupQueue, setPopupQueue] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [aboutVisible, setAboutVisible] = useState(false);
  // The active map theme. The picker (hamburger
  // menu) sets it and it persists with the rest of the save data.
  const [theme, setTheme] = useState<MapTheme>(DEFAULT_THEME);
  // The map container is the view-shot capture target; the
  // stats footer renders only while a capture is in flight,
  // and a share requested from List view is deferred until the Map is
  // on screen.
  const mapCaptureRef = useRef<ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);
  const pendingShareRef = useRef(false);
  // Map zoom state (buttons + drag-to-pan). The pan responder
  // is created once, so it reads the live zoom and the map's on-screen
  // size through refs.
  const [mapZoom, setMapZoom] = useState<MapZoom>(IDENTITY_ZOOM);
  const mapZoomRef = useRef(mapZoom);
  const mapSizeRef = useRef({ width: 0, height: 0 });
  const panStartRef = useRef<MapZoom | null>(null);

  useEffect(() => {
    mapZoomRef.current = mapZoom;
  }, [mapZoom]);

  // Drag-to-pan: only claims a gesture once it has clearly moved (so
  // plain taps still reach the regions) and only while zoomed in.
  const mapPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_event, gesture) =>
        mapZoomRef.current.scale > MIN_ZOOM &&
        (Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8),
      onPanResponderGrant: () => {
        panStartRef.current = mapZoomRef.current;
      },
      onPanResponderMove: (_event, gesture) => {
        const start = panStartRef.current;
        const { width, height } = mapSizeRef.current;
        if (!start || width === 0 || height === 0) return;
        // Screen pixels -> viewBox units (the map letterboxes with
        // aspect "meet", so one factor covers both axes).
        const pxPerUnit = Math.min(
          width / MAP_FRAME.width,
          height / MAP_FRAME.height
        );
        setMapZoom(
          panZoom(start, gesture.dx / pxPerUnit, gesture.dy / pxPerUnit)
        );
      },
      onPanResponderRelease: () => {
        panStartRef.current = null;
      },
      onPanResponderTerminate: () => {
        panStartRef.current = null;
      },
    })
  ).current;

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

  // Restore the persisted trip and High Score once, on launch.
  // The stored High Score is used as-is. Do not raise it to the
  // current trip here: Reset High Score persists 0 even while this
  // trip is still marked, and a restart must come back as 0.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const persisted = await loadPersistedData();
      if (!cancelled && persisted) {
        setRegions(buildRegions(persisted));
        setHighScore(persisted.highScore);
        setTheme(themeById(persisted.themeId));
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
    void savePersistedData(toPersistedData(highScore, regions, theme.id));
  }, [loaded, regions, highScore, theme]);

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
    // Light haptic on every region tap, no sound. expo-haptics
    // uses the platform's standard light-impact API (Taptic Engine on
    // iOS, Vibrator on Android, Vibration API on web — a no-op where
    // the browser doesn't support it). Every tap in every view routes
    // through this handler, so feedback is consistent everywhere.
    // Best-effort only: a haptics failure must never break a tap.
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => {}
    );
    const nextRegions = { ...regions, [id]: advanceRegion(region) };
    // Bonus detection runs on every change; only newly earned bonuses
    // pop up. Newly lost bonuses intentionally show nothing.
    const nextList = Object.values(nextRegions);
    const nextScore = computeScore(nextList);
    const delta = diffBonuses(regionList, nextList);
    setRegions(nextRegions);
    // High Score rises only from a tap that passes it — not from a
    // reset, and not from restoring a saved trip.
    setHighScore((prev) => raiseHighScore(prev, nextScore));
    const messages = [
      // First entry into a bonus region announces itself
      // before any bonus the same tap may have earned.
      ...diffEnteredGroups(regionList, nextList).map(
        (group) => `${group.name} unlocked`
      ),
      ...delta.earnedGroups.map((group) => group.popupText),
      ...delta.earnedMilestones.map(
        (milestone) =>
          `${counted(milestone.uniqueRegions, "State", "States")} — +${milestone.points}`
      ),
    ];
    if (messages.length > 0) {
      setPopupQueue((queue) => [...queue, ...messages]);
    }
  };

  // Both resets confirm first. Cancel returns the same snapshot, so
  // the trip and high score are not updated and nothing is saved.
  // Confirm applies only that action (data/reset.ts).
  const handleResetDialogChoice = (choice: ResetChoice) => {
    if (pendingReset === null) return;
    const current = { highScore, regions };
    const next = applyResetChoice(choice, pendingReset, current);
    if (next.regions !== current.regions) {
      setRegions(next.regions);
      setPopupQueue([]);
    }
    if (next.highScore !== current.highScore) {
      setHighScore(next.highScore);
    }
    setPendingReset(null);
  };

  const handleResetTrip = () => {
    setPendingReset("trip");
  };

  const handleMenuResetTrip = () => {
    setMenuOpen(false);
    setPendingReset("trip");
  };

  const handleMenuResetHighScore = () => {
    setMenuOpen(false);
    setPendingReset("highScore");
  };

  const handleMenuAbout = () => {
    setMenuOpen(false);
    setAboutVisible(true);
  };

  // Switching themes re-skins the map in place — regions,
  // score, and zoom are untouched — and the save effect above stores
  // the choice for the next launch.
  const handleMenuSelectTheme = (id: string) => {
    setMenuOpen(false);
    setTheme(themeById(id));
  };

  // Capture the map (stats footer visible only for
  // the capture) and open the native share sheet with the PNG. Fully
  // on-device.
  // The capture always shows the full map — the current zoom
  // is parked for the shot and restored afterwards, and the zoom
  // buttons never render while capturing.
  const shareMap = async () => {
    if (!mapCaptureRef.current) return;
    const zoomBeforeShare = mapZoom;
    setMapZoom(IDENTITY_ZOOM);
    setCapturing(true);
    try {
      // Two frames so the parked full-map state is committed before
      // the capture.
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve())
        )
      );
      if (Platform.OS === "web") {
        // Web: build the PNG from the map's own SVG (see
        // captureMapImageOnWeb) — the view-shot/html2canvas capture
        // drops SVG pattern fills and exported themed maps blank.
        const footerText = `Plate Spotter — Current Trip: ${currentScore} points · ${counted(uniqueRegionCount, "region", "regions")} spotted`;
        const file = await captureMapImageOnWeb(
          mapCaptureRef.current,
          footerText
        );
        await shareFileOnWeb(file);
        return;
      }
      const uri = await captureRef(mapCaptureRef, {
        format: "png",
        quality: 1,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "image/png",
          dialogTitle: "Share my Plate Spotter map",
        });
        return;
      }
      throw new Error("Image sharing is not available here");
    } catch {
      // Fallback where image sharing can't run (e.g. a browser without
      // file sharing): share the trip summary as text rather than
      // dropping the tap on the floor.
      try {
        await Share.share({
          message: `Plate Spotter — Current Trip: ${currentScore} points, ${counted(uniqueRegionCount, "region", "regions")} spotted.`,
        });
      } catch {
        // Sharing is best-effort; never crash over it.
      }
    } finally {
      setCapturing(false);
      setMapZoom(zoomBeforeShare);
    }
  };

  const handleMenuShare = () => {
    setMenuOpen(false);
    if (view !== "map") {
      // The capture needs the map on screen: switch first, share once
      // the Map view has been laid out (handleMapLayout below).
      pendingShareRef.current = true;
      setView("map");
      return;
    }
    void shareMap();
  };

  // Completes a Share requested from List view. The map container's
  // first layout after the switch means it is mounted and sized;
  // shareMap then waits two more frames before capturing.
  const handleMapLayout = () => {
    if (!pendingShareRef.current) return;
    pendingShareRef.current = false;
    void shareMap();
  };

  const confirmation =
    pendingReset === null ? null : resetConfirmation(pendingReset);

  return (
    <View style={styles.container}>
      {menuOpen && (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setMenuOpen(false)}
          accessibilityLabel="Close menu"
        />
      )}
      <View
        style={[
          styles.topBar,
          { marginTop: Math.max(TOP_BAR_MIN_MARGIN, insets.top + 8) },
        ]}
      >
        <View style={styles.topBarLeft}>
          <HamburgerMenu
            open={menuOpen}
            onToggle={() => setMenuOpen((value) => !value)}
            onResetTrip={handleMenuResetTrip}
            onResetHighScore={handleMenuResetHighScore}
            onShare={handleMenuShare}
            onAbout={handleMenuAbout}
            themes={THEMES}
            activeThemeId={theme.id}
            onSelectTheme={handleMenuSelectTheme}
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
            <View
              style={styles.map}
              ref={mapCaptureRef}
              collapsable={false}
              onLayout={handleMapLayout}
            >
              <View
                style={styles.mapArea}
                onLayout={(event) => {
                  mapSizeRef.current = event.nativeEvent.layout;
                }}
                {...mapPanResponder.panHandlers}
              >
                {/* Mount after restore so the SVG's first fills are the
                    saved selections. */}
                {loaded ? (
                  <RegionMap
                    regionStates={regionStates}
                    onRegionPress={handleRegionPress}
                    zoom={mapZoom}
                    theme={theme}
                  />
                ) : null}
                {!capturing && (
                  <View style={styles.zoomControls}>
                    <MapZoomControls
                      canZoomIn={mapZoom.scale < MAX_ZOOM}
                      canZoomOut={mapZoom.scale > MIN_ZOOM}
                      onZoomIn={() => setMapZoom((zoom) => zoomStep(zoom, 1))}
                      onZoomOut={() => setMapZoom((zoom) => zoomStep(zoom, -1))}
                    />
                  </View>
                )}
              </View>
              {capturing && Platform.OS !== "web" && (
                <View style={styles.shareFooter} pointerEvents="none">
                  <Text style={styles.shareFooterText}>
                    Plate Spotter — Current Trip: {currentScore} points ·{" "}
                    {counted(uniqueRegionCount, "region", "regions")} spotted
                  </Text>
                </View>
              )}
            </View>
            <MapLegend theme={theme} />
            <ScrollView style={styles.list}>
              <CompactRegionList
                regionStates={regionStates}
                onRegionPress={handleRegionPress}
                theme={theme}
              />
            </ScrollView>
          </>
        ) : (
          <RegionListView
            regionStates={regionStates}
            onRegionPress={handleRegionPress}
            theme={theme}
          />
        )}
        <BonusPopup message={popupQueue[0] ?? null} />
      </View>
      <AboutScreen
        visible={aboutVisible}
        onClose={() => setAboutVisible(false)}
      />
      <ConfirmResetDialog
        visible={confirmation !== null}
        title={confirmation?.title ?? ""}
        message={confirmation?.message ?? ""}
        onCancel={() => handleResetDialogChoice("cancel")}
        onConfirm={() => handleResetDialogChoice("confirm")}
      />
      <StatusBar style="auto" />
    </View>
  );
}

// The provider measures the device's safe area (status bar, notch,
// Dynamic Island). initialWindowMetrics lets the first frame render
// with the right insets instead of waiting for a measurement.
export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <PlateSpotter />
    </SafeAreaProvider>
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
  mapArea: {
    flex: 1,
  },
  zoomControls: {
    position: "absolute",
    right: 12,
    bottom: 12,
  },
  // Footer strip captured below the map in the shared image.
  shareFooter: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#CCCCCC",
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  shareFooterText: {
    color: "#333333",
    fontSize: 15,
    fontWeight: "bold",
  },
  list: {
    maxHeight: "40%",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "#CCCCCC",
  },
});
