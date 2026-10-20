// Google Maps-style + / - zoom buttons for the Map view (Task 24).
// Presentational: App owns the zoom state and passes handlers in.
// Rendered as a small white stacked pair, bottom-right of the map;
// a button greys out when its zoom limit is reached.

import { Pressable, StyleSheet, Text, View } from "react-native";

export interface MapZoomControlsProps {
  canZoomIn: boolean;
  canZoomOut: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function MapZoomControls({
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
}: MapZoomControlsProps) {
  return (
    <View style={styles.container}>
      <Pressable
        style={styles.button}
        onPress={onZoomIn}
        disabled={!canZoomIn}
        accessibilityRole="button"
        accessibilityLabel="Zoom in"
      >
        <Text style={[styles.label, !canZoomIn && styles.labelDisabled]}>
          +
        </Text>
      </Pressable>
      <View style={styles.divider} />
      <Pressable
        style={styles.button}
        onPress={onZoomOut}
        disabled={!canZoomOut}
        accessibilityRole="button"
        accessibilityLabel="Zoom out"
      >
        <Text style={[styles.label, !canZoomOut && styles.labelDisabled]}>
          {"−"}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#CCCCCC",
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 3,
  },
  button: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 24,
    lineHeight: 26,
    color: "#333333",
  },
  labelDisabled: {
    color: "#BBBBBB",
  },
  divider: {
    height: 1,
    backgroundColor: "#CCCCCC",
  },
});
