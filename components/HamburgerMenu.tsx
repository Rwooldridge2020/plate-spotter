// Minimal hamburger menu (Task 15; Share entry added by Task 16).
//
// A ☰ button for the top bar with a small dropdown: Reset Trip, Share
// Map, an About / How Scoring Works entry, and a disabled Theme
// placeholder (future theme selector — deliberately not functional
// yet, per the task spec). The dropdown is anchored to the button and
// floats above the screen content; App renders a backdrop that closes
// it on any outside tap. This component owns no app state beyond
// open/closed, which App controls so menu actions can coordinate with
// the screen.

import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export interface HamburgerMenuProps {
  /** Whether the dropdown is open. */
  open: boolean;
  /** Toggles the dropdown. */
  onToggle: () => void;
  /** Closes the dropdown, then resets the trip. */
  onResetTrip: () => void;
  /** Closes the dropdown, then shares the map image. */
  onShare: () => void;
  /** Closes the dropdown, then opens the About screen. */
  onAbout: () => void;
}

export function HamburgerMenu({
  open,
  onToggle,
  onResetTrip,
  onShare,
  onAbout,
}: HamburgerMenuProps) {
  return (
    <View style={styles.anchor}>
      <Pressable
        onPress={onToggle}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Menu"
        accessibilityState={{ expanded: open }}
      >
        <Text style={styles.icon}>☰</Text>
      </Pressable>
      {open && (
        <View style={styles.dropdown}>
          <Pressable
            onPress={onResetTrip}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel="Reset Trip"
          >
            <Text style={styles.itemText}>Reset Trip</Text>
          </Pressable>
          <Pressable
            onPress={onShare}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel="Share map"
          >
            <Text style={styles.itemText}>Share Map</Text>
          </Pressable>
          <Pressable
            onPress={onAbout}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel="About and how scoring works"
          >
            <Text style={styles.itemText}>About / How Scoring Works</Text>
          </Pressable>
          <View style={[styles.item, styles.itemLast]} accessibilityElementsHidden>
            <Text style={styles.itemTextDisabled}>Theme (coming soon)</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: "relative",
    zIndex: 30,
  },
  button: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  icon: {
    fontSize: 22,
    color: "#333333",
  },
  dropdown: {
    position: "absolute",
    top: 40,
    left: 0,
    width: 250,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CCCCCC",
    borderRadius: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    zIndex: 30,
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#CCCCCC",
  },
  itemLast: {
    borderBottomWidth: 0,
  },
  itemText: {
    fontSize: 15,
    color: "#333333",
  },
  itemTextDisabled: {
    fontSize: 15,
    color: "#999999",
  },
});
