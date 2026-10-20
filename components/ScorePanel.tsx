// Trip/Score panel (Task 11).
//
// Shows Current Trip score, High Score, the unique region count this
// trip, and a next-milestone indicator for the count-based every-10
// bonus. All numbers are computed by the score engine (data/score.ts)
// and passed in as props — this component holds no state, so the panel
// updates immediately on every region change. Hidden geographic bonus
// groups are never listed or tracked here (Game Rules: bonuses stay
// hidden); only the every-10 milestone is indicated, per the task spec.

import React from "react";
import { StyleSheet, Text, View } from "react-native";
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
}

export function ScorePanel({
  currentScore,
  highScore,
  uniqueRegionCount,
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
      <Text style={styles.milestone}>
        Next milestone: {nextMilestone} regions (+{EVERY_TEN_BONUS_POINTS}) —{" "}
        {regionsToGo} to go
      </Text>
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
  milestone: {
    fontSize: 12,
    color: "#666666",
    textAlign: "center",
    marginTop: 4,
  },
});
