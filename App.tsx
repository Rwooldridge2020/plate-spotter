// Plate Spotter app root.
// Task 8: map taps wired to the state engine.
// Task 10: Map/List toggle in the top bar.
// Task 11: Trip/Score panel (Current Trip + High Score).
// Task 12: hidden bonus pop-up notifications.
// Task 13: Reset Trip (full reset to gray, High Score unchanged).
// Task 14: local persistence via AsyncStorage.
// Task 15: hamburger menu (Reset Trip, About, theme placeholder).
// Task 16: Share Map — view-shot capture of the map with a Current Trip
// score badge overlaid (badge renders only during capture), shared as a
// PNG through expo-sharing's native share sheet.
// Task 25: Share image reworked — the capture now shows the full map
// with a stats footer below it (Current Trip points + regions spotted)
// instead of the Task 16 badge overlaid on the map. The footer renders
// only during capture, so it exists only in the shared image.
// Task 28: map fills come from the active theme (data/themes.ts) —
// flat colors (Default) or tiled PNG patterns (Fall, Winter). The theme picker
// and persistence arrive in Task 29.
// Task 26: count text uses the singular at exactly 1 ("1 region
// spotted", "1 State") in the share footer, the fallback share text,
// and the milestone pop-up template.
// Task 29: the hamburger menu's Theme entry opens a theme picker;
// switching applies live (no trip reset) and the choice persists.
// Task 18: light haptic tap feedback via expo-haptics; no sound.
// Task 19: color key below the map, above the compact state list.
// Task 24: Google Maps-style + / - zoom buttons on the map, with
// drag-to-pan while zoomed in (data/mapZoom.ts owns the math).
// Task 21: "[Region name] unlocked" pop-up when a tap enters a bonus
// region for the first time since the trip started or was reset.
// Task 31: Reset High Score in the hamburger menu, directly under
// Reset Trip. Reset Trip and Reset High Score both ask for
// confirmation (Cancel leaves everything as it is; Reset applies
// that action only).
//
// App owns the trip's region state. Every tap — on the SVG map, the
// compact list, or the full list — routes through advanceRegion
// (data/tapCycle.ts), and the new PlateState flows straight back down as
// props, so colors update live with no confirmation step. The region
// state lives above the Map/List switch, so toggling views never loses
// or resets it; both views always reflect the same underlying data.
// Scores are derived from the region state on every render via the
// score engine (data/score.ts) — never accumulated. High Score is kept
// separately: a tap raises it when the Current Trip passes it. Reset
// Trip does not touch it. Reset High Score sets it back to 0 and
// leaves the trip alone; that 0 is what gets saved. Each tap also runs
// bonus detection (data/bonuses.ts): newly earned bonuses queue a brief
// pop-up with the exact Game Rules text; lost bonuses show nothing.
// Reset Trip and Reset High Score both open the same confirm dialog
// first. After Reset, a trip reset restores every region to unseen
// (score and count derive back to 0, bonuses become earnable again)
// and clears queued pop-ups; High Score is untouched. A high-score
// reset sets High Score back to 0 and does not change marked regions.
// Cancel writes nothing. State is persisted locally with
// AsyncStorage after every change (data/storage.ts) and restored on
// launch, so the trip and High Score survive a full app restart.
// Share Map (hamburger menu) captures the map on-device with
// react-native-view-shot — a stats footer (Task 25) renders below the
// map only during the capture — and opens the native share sheet via
// expo-sharing; from List view it switches to Map first. No upload.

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

/** "1 region" / "2 regions" — singular only for exactly 1 (Task 26). */
function counted(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Reads a Blob as a data URL (web-only helper). */
function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Loads an image element from a URL and waits for it (web-only). */
function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("share image failed to load"));
    image.src = src;
  });
}

/**
 * Web-only map capture. view-shot's web backend (html2canvas) drops
 * SVG <pattern> fills, so a themed map exported as a blank outline.
 * Instead, the PNG is built from the map's own live SVG: the node is
 * cloned, its pattern images are inlined as data URIs (an SVG used as
 * an <img> may not load external resources), and the clone is drawn
 * to a canvas over a white background with the stats footer band
 * drawn below it — the same composition the native capture produces
 * with the footer View. Only called when Platform.OS === "web".
 */
async function captureMapImageOnWeb(
  container: unknown,
  footerText: string
): Promise<File> {
  const root = container as HTMLElement | null;
  const svg = root?.querySelector("svg");
  if (!svg) {
    throw new Error("map SVG not found");
  }
  const rect = svg.getBoundingClientRect();
  const scale = 2;
  const width = Math.max(1, Math.round(rect.width * scale));
  const mapHeight = Math.max(1, Math.round(rect.height * scale));
  const footerHeight = Math.round(width * 0.11);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(mapHeight));
  for (const image of Array.from(clone.querySelectorAll("image"))) {
    const href =
      image.getAttribute("href") ?? image.getAttribute("xlink:href");
    if (href && !href.startsWith("data:")) {
      const blob = await (await fetch(href)).blob();
      const dataUrl = await blobToDataUrl(blob);
      image.setAttribute("href", dataUrl);
      image.removeAttribute("xlink:href");
    }
  }

  const svgUrl = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], {
      type: "image/svg+xml;charset=utf-8",
    })
  );
  try {
    const drawn = await loadImageElement(svgUrl);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = mapHeight + footerHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("canvas is not available");
    }
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(drawn, 0, 0, width, mapHeight);
    ctx.fillStyle = "#CCCCCC";
    ctx.fillRect(0, mapHeight, canvas.width, Math.max(1, scale));
    ctx.fillStyle = "#333333";
    ctx.font = `bold ${Math.round(width * 0.04)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(footerText, canvas.width / 2, mapHeight + footerHeight / 2);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
    if (!blob) {
      throw new Error("canvas produced no image");
    }
    return new File([blob], "plate-spotter-map.png", { type: "image/png" });
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

/**
 * Web-only image sharing. expo-sharing cannot share files on web (its
 * shareAsync passes the image to navigator.share as a `url`, which
 * browsers reject), so the PNG File is shared through the Web Share
 * API. Where the browser cannot share files (older Safari, some
 * desktops), the image is handed over as a download instead — still
 * an image, never a text share.
 */
async function shareFileOnWeb(file: File): Promise<void> {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Plate Spotter map" });
    } catch (error) {
      // The user dismissing the share sheet is not a failure.
      if (error instanceof Error && error.name === "AbortError") return;
      throw error;
    }
    return;
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = "plate-spotter-map.png";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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
  // Task 28: the active map theme. Task 29: the picker (hamburger
  // menu) sets it and it persists with the rest of the save data.
  const [theme, setTheme] = useState<MapTheme>(DEFAULT_THEME);
  // Task 16: the map container is the view-shot capture target; the
  // Task 25 stats footer renders only while a capture is in flight,
  // and a share requested from List view is deferred until the Map is
  // on screen.
  const mapCaptureRef = useRef<ComponentRef<typeof View>>(null);
  const [capturing, setCapturing] = useState(false);
  const pendingShareRef = useRef(false);
  // Task 24: map zoom state (buttons + drag-to-pan). The pan responder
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
    // Task 18: light haptic on every region tap, no sound. expo-haptics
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
      // Task 21: first entry into a bonus region announces itself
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

  // Task 29: switching themes re-skins the map in place — regions,
  // score, and zoom are untouched — and the save effect above stores
  // the choice for the next launch.
  const handleMenuSelectTheme = (id: string) => {
    setMenuOpen(false);
    setTheme(themeById(id));
  };

  // Task 16: capture the map (Task 25 stats footer visible only for
  // the capture) and open the native share sheet with the PNG. Fully
  // on-device.
  // Task 24: the capture always shows the full map — the current zoom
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
      // the Map view has rendered (see the effect below).
      pendingShareRef.current = true;
      setView("map");
      return;
    }
    void shareMap();
  };

  // Completes a Share requested from List view once the Map is showing.
  useEffect(() => {
    if (view !== "map" || !pendingShareRef.current) return;
    pendingShareRef.current = false;
    const timer = setTimeout(() => void shareMap(), 400);
    return () => clearTimeout(timer);
    // shareMap is intentionally re-created per render; the share is
    // triggered by the view change only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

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
            <View style={styles.map} ref={mapCaptureRef} collapsable={false}>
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
  // Task 25: footer strip captured below the map in the shared image.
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
