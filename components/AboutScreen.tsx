// About / How Scoring Works screen (Task 15).
//
// A plain-language summary of the rules. Every fact here comes from the
// Game Rules & Data page — nothing is invented. The hidden bonus groups
// are deliberately NOT listed: the rules say bonuses stay hidden and
// only announce themselves with a pop-up when earned.

import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

export interface AboutScreenProps {
  visible: boolean;
  onClose: () => void;
}

export function AboutScreen({ visible, onClose }: AboutScreenProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <Text style={styles.title}>About Plate Spotter</Text>
        <ScrollView style={styles.body}>
          <Text style={styles.heading}>How to play</Text>
          <Text style={styles.text}>
            Spot license plates while you travel. When you see one, tap its
            state or province on the map (or in the list): one tap for a car
            plate, two taps for a truck, three for both, and a fourth tap
            clears it.
          </Text>
          <Text style={styles.heading}>Colors</Text>
          <Text style={styles.text}>
            Gray means not spotted yet, red means car, blue means truck, and
            purple means {"you've"} spotted both.
          </Text>
          <Text style={styles.heading}>How scoring works</Text>
          <Text style={styles.text}>
            You earn 10 points for each plate type in each region, so a
            region with both car and truck is worth 20. Every time the
            number of regions {"you've"} spotted reaches another 10, you earn
            +20 more.
          </Text>
          <Text style={styles.text}>
            Completing certain groups of regions earns hidden bonus points.
            {"There's"} no list to chase — a pop-up tells you whenever {"you've"}
            earned one.
          </Text>
          <Text style={styles.heading}>High Score and resets</Text>
          <Text style={styles.text}>
            Your High Score is your best trip score. It goes up when the
            current trip beats it. Reset Trip clears the whole board back
            to gray so you can start a fresh trip, and it does not change
            your High Score. Reset High Score, in the menu next to Reset
            Trip, sets the High Score back to 0 and leaves this {"trip's"}
            marked regions as they are. Both ask you to confirm: Cancel
            changes nothing, and Reset applies that action only.
          </Text>
          <Text style={styles.text}>
            Everything is stored on this device only — the game works fully
            offline.
          </Text>
        </ScrollView>
        <Pressable
          onPress={onClose}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    paddingTop: 64,
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 16,
  },
  body: {
    flex: 1,
  },
  heading: {
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 4,
  },
  text: {
    fontSize: 15,
    lineHeight: 22,
    color: "#333333",
    marginBottom: 8,
  },
  closeButton: {
    borderWidth: 1,
    borderColor: "#999999",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 16,
  },
  closeText: {
    fontSize: 16,
    color: "#333333",
  },
});
