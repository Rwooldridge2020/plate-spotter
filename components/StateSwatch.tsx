// One plate state's swatch in the active theme: a flat color, or a
// small crop of the state's pattern image. Shared by the map legend and
// both region lists so every key and dot matches the map's fills.

import React from "react";
import {
  Image,
  StyleSheet,
  View,
  type ImageStyle,
  type StyleProp,
} from "react-native";
import type { PlateState } from "../data/regions";
import type { MapTheme } from "../data/themes";

export interface StateSwatchProps {
  theme: MapTheme;
  state: PlateState;
  /** Size, shape, and spacing; the swatch adds only its fill. */
  style?: StyleProp<ImageStyle>;
}

export function StateSwatch({ theme, state, style }: StateSwatchProps) {
  const fill = theme.fills[state];
  if (fill.kind === "pattern") {
    return (
      <Image
        testID={`swatch-${state}`}
        source={fill.image}
        style={[styles.clip, style]}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      testID={`swatch-${state}`}
      style={[styles.clip, style, { backgroundColor: fill.color }]}
    />
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
});
