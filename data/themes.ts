// Map themes.
//
// A theme gives every plate state its fill: either a flat color or a
// tileable PNG pattern that RegionMap renders as one continuous
// picture behind the whole map (each region's shape crops the part of
// the picture behind it). The Default theme is the original Game Rules
// palette as flat colors. Fall patterns every state with the
// images in assets/themes/. This module only defines what themes exist;
// the picker lives in HamburgerMenu and the choice persists with the
// trip (data/persistence.ts). Winter patterns every state
// with tiles drawn by scripts/generate-winter-tiles.py.

import type { ImageSourcePropType } from "react-native";
import type { PlateState } from "./regions";

export type ThemeFill =
  | { kind: "color"; color: string }
  | { kind: "pattern"; image: ImageSourcePropType };

export interface MapTheme {
  id: string;
  name: string;
  fills: Record<PlateState, ThemeFill>;
}

export const DEFAULT_THEME: MapTheme = {
  id: "default",
  name: "Default",
  fills: {
    unseen: { kind: "color", color: "#D5D5D5" },
    car: { kind: "color", color: "#E53935" },
    truck: { kind: "color", color: "#1E88E5" },
    both: { kind: "color", color: "#8E24AA" },
  },
};

export const FALL_THEME: MapTheme = {
  id: "fall",
  name: "Fall",
  fills: {
    unseen: {
      kind: "pattern",
      image: require("../assets/themes/fall-unseen.png"),
    },
    car: {
      kind: "pattern",
      image: require("../assets/themes/fall-car.png"),
    },
    truck: {
      kind: "pattern",
      image: require("../assets/themes/fall-truck.png"),
    },
    both: {
      kind: "pattern",
      image: require("../assets/themes/fall-both.png"),
    },
  },
};

export const WINTER_THEME: MapTheme = {
  id: "winter",
  name: "Winter",
  fills: {
    unseen: {
      kind: "pattern",
      image: require("../assets/themes/winter-unseen.png"),
    },
    car: {
      kind: "pattern",
      image: require("../assets/themes/winter-car.png"),
    },
    truck: {
      kind: "pattern",
      image: require("../assets/themes/winter-truck.png"),
    },
    both: {
      kind: "pattern",
      image: require("../assets/themes/winter-both.png"),
    },
  },
};

export const THEMES: MapTheme[] = [DEFAULT_THEME, FALL_THEME, WINTER_THEME];

/** Resolves a stored theme id to a theme; anything unknown (or a save
 *  from before themes existed) gets the Default theme. */
export function themeById(id: string | undefined | null): MapTheme {
  return THEMES.find((theme) => theme.id === id) ?? DEFAULT_THEME;
}
