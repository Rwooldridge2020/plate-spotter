// Trip/Score panel (Task 11; Reset Trip button added by Task 13).
//
// Shows Current Trip score, High Score, the unique region count this
// trip, and a next-milestone indicator for the count-based every-10
// bonus. All numbers are computed by the score engine (data/score.ts)
// and passed in as props — this component holds no state, so the panel
// updates immediately on every region change. Hidden geographic bonus
// groups are never listed or tracked here (Game Rules: bonuses stay
// hidden); only the every-10 milestone is indicated, per the task spec.
// The Reset Trip button asks the parent to reset. App shows the
// shared confirm dialog before anything is cleared.

import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  EVERY_TEN_BONUS_INTERVAL,
  EVERY_TEN_BONUS_POINTS,
} from "../data/score";

export interface ScorePanelProps {
  /** Current Trip score, derived from the regions on screen. */
  currentScore: number;
  /** Best trip score so far. Only ever increases. */
  highScore: number;
  /** Regions with at least one plate marked this trip. */
  uniqueRegionCount: number;
  /** When provided, a Reset Trip button is shown. App confirms first. */
  onResetTrip?: () => void;
}

export function ScorePanel({
  currentScore,
  highScore,
  uniqueRegionCount,
  onResetTrip,
}: ScorePanelProps) {
  const nextMilestone =
    (Math.floor(uniqueRegionCount / EVERY_TEN_BONUS_INTERVAL) + 1) *
    EVERY_TEN_BONUS_INTERVAL;
  const regionsToGo = nextMilestone - uniqueRegionCount;

  return (
    <View style={styles.panel}>
      <View style={styles.scores}>
        <View style={styles.scoreBlock}>
          <Text style={styles.label}>Current Trip</Text>
          <Text style={styles.value}>{currentScore}</Text>
        </View>
        <View style={styles.scoreBlock}>
          <Text style={styles.label}>High Score</Text>
          <Text style={styles.value}>{highScore}</Text>
        </View>
        <View style={styles.scoreBlock}>
          <Text style={styles.label}>Regions</Text>
          <Text style={styles.value}>{uniqueRegionCount}</Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.milestone}>
          Next milestone: {nextMilestone} regions (+{EVERY_TEN_BONUS_POINTS})
          — {regionsToGo} to go
        </Text>
        {onResetTrip && (
          <Pressable
            onPress={onResetTrip}
            style={styles.resetButton}
            accessibilityRole="button"
            accessibilityLabel="Reset Trip"
          >
            <Text style={styles.resetText}>Reset Trip</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: "#F5F5F5",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#CCCCCC",
  },
  scores: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  scoreBlock: {
    alignItems: "center",
    flex: 1,
  },
  label: {
    fontSize: 12,
    color: "#666666",
  },
  value: {
    fontSize: 20,
    fontWeight: "bold",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  milestone: {
    fontSize: 12,
    color: "#666666",
    flex: 1,
  },
  resetButton: {
    borderWidth: 1,
    borderColor: "#999999",
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginLeft: 8,
  },
  resetText: {
    fontSize: 12,
    color: "#333333",
  },
});
