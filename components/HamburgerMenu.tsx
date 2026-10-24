// Minimal hamburger menu (Task 15; Share entry added by Task 16).
//
// A ☰ button for the top bar with a small dropdown: Reset Trip, Reset
// High Score (Task 31, directly under Reset Trip), Share Map, an About
// / How Scoring Works entry, and a Theme entry. Task 29 made Theme
// functional: it expands in place to list the themes, and picking one
// applies it immediately (App owns the theme state). The dropdown is
// anchored to the button and floats above the screen content; App
// renders a backdrop that closes it on any outside tap. This component
// owns no app state beyond open/closed (App controls it, so menu
// actions can coordinate with the screen) and whether the Theme
// section is expanded. Reset Trip and Reset High Score do not apply
// here — App asks for confirmation first.

import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { MapTheme } from "../data/themes";

export interface HamburgerMenuProps {
  /** Whether the dropdown is open. */
  open: boolean;
  /** Toggles the dropdown. */
  onToggle: () => void;
  /** Closes the dropdown, then confirms resetting the trip. */
  onResetTrip: () => void;
  /** Closes the dropdown, then confirms resetting the high score. */
  onResetHighScore: () => void;
  /** Closes the dropdown, then shares the map image. */
  onShare: () => void;
  /** Closes the dropdown, then opens the About screen. */
  onAbout: () => void;
  /** Task 29: themes the picker lists. */
  themes: MapTheme[];
  /** Task 29: the currently active theme's id (checkmarked). */
  activeThemeId: string;
  /** Task 29: closes the dropdown, then applies the chosen theme. */
  onSelectTheme: (id: string) => void;
}

export function HamburgerMenu({
  open,
  onToggle,
  onResetTrip,
  onResetHighScore,
  onShare,
  onAbout,
  themes,
  activeThemeId,
  onSelectTheme,
}: HamburgerMenuProps) {
  const [themeExpanded, setThemeExpanded] = useState(false);
  // Reopen on the top-level list every time: when the dropdown closes,
  // forget the expansion. (State adjusted during render, per React's
  // guidance, rather than in an effect.)
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setThemeExpanded(false);
  }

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
            onPress={onResetHighScore}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel="Reset High Score"
          >
            <Text style={styles.itemText}>Reset High Score</Text>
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
          <Pressable
            onPress={() => setThemeExpanded((value) => !value)}
            style={[styles.item, !themeExpanded && styles.itemLast]}
            accessibilityRole="button"
            accessibilityLabel="Theme"
            accessibilityState={{ expanded: themeExpanded }}
          >
            <Text style={styles.itemText}>
              Theme {themeExpanded ? "▾" : "▸"}
            </Text>
          </Pressable>
          {themeExpanded &&
            themes.map((theme, index) => {
              const active = theme.id === activeThemeId;
              return (
                <Pressable
                  key={theme.id}
                  onPress={() => onSelectTheme(theme.id)}
                  style={[
                    styles.item,
                    styles.themeItem,
                    index === themes.length - 1 && styles.itemLast,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Theme: ${theme.name}`}
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    style={[styles.itemText, active && styles.itemTextActive]}
                  >
                    {active ? "✓ " : "   "}
                    {theme.name}
                  </Text>
                </Pressable>
              );
            })}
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
  itemTextActive: {
    fontWeight: "bold",
  },
  themeItem: {
    paddingLeft: 28,
  },
});
