// Hidden bonus pop-up.
//
// A brief toast shown only when a bonus is newly earned, carrying the
// exact text from the Game Rules & Data page (supplied by App via the
// bonus detection in data/bonuses.ts). App controls how long it stays up; this
// component just renders it. It never blocks interaction
// (pointerEvents="none"), nothing is shown when a bonus is lost, and
// there is no persistent achievement list anywhere in the UI.

import React from "react";
import { StyleSheet, Text, View } from "react-native";

export interface BonusPopupProps {
  /** Pop-up text to show, or null to hide the toast. */
  message: string | null;
}

export function BonusPopup({ message }: BonusPopupProps) {
  if (message === null) {
    return null;
  }
  return (
    <View style={styles.container} pointerEvents="none">
      <View style={styles.toast}>
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 12,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  toast: {
    backgroundColor: "#333333",
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 18,
    shadowColor: "#000000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  text: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
});
