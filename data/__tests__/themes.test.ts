// Task 28: theme definitions — every theme covers all four plate
// states, the Default theme is exactly the Game Rules palette as flat
// colors, and Fall and Winter pattern every state with a distinct image
// asset.

import {
  DEFAULT_THEME,
  FALL_THEME,
  WINTER_THEME,
  THEMES,
  themeById,
  type ThemeFill,
} from "../themes";
import type { PlateState } from "../regions";

const PLATE_STATES: PlateState[] = ["unseen", "car", "truck", "both"];

describe("theme definitions", () => {
  it("every theme fills all four plate states", () => {
    for (const theme of THEMES) {
      for (const state of PLATE_STATES) {
        expect(theme.fills[state]).toBeDefined();
      }
    }
  });

  it("theme ids are unique and names are present", () => {
    const ids = THEMES.map((theme) => theme.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const theme of THEMES) {
      expect(theme.name.length).toBeGreaterThan(0);
    }
  });

  it("Default theme is the Game Rules palette as flat colors", () => {
    const expected: Record<PlateState, string> = {
      unseen: "#D5D5D5",
      car: "#E53935",
      truck: "#1E88E5",
      both: "#8E24AA",
    };
    for (const state of PLATE_STATES) {
      expect(DEFAULT_THEME.fills[state]).toEqual({
        kind: "color",
        color: expected[state],
      });
    }
  });

  it("Fall theme patterns every state with a distinct image", () => {
    const images = PLATE_STATES.map((state) => {
      const fill: ThemeFill = FALL_THEME.fills[state];
      expect(fill.kind).toBe("pattern");
      return fill.kind === "pattern" ? fill.image : null;
    });
    expect(new Set(images).size).toBe(PLATE_STATES.length);
  });

  it("Winter theme patterns every state with its own distinct image", () => {
    const fallImages = PLATE_STATES.map((state) => {
      const fill = FALL_THEME.fills[state];
      return fill.kind === "pattern" ? fill.image : null;
    });
    const images = PLATE_STATES.map((state) => {
      const fill: ThemeFill = WINTER_THEME.fills[state];
      expect(fill.kind).toBe("pattern");
      return fill.kind === "pattern" ? fill.image : null;
    });
    expect(new Set(images).size).toBe(PLATE_STATES.length);
    for (const image of images) {
      expect(fallImages).not.toContain(image);
    }
  });

  it("themeById resolves stored ids and falls back to Default", () => {
    expect(themeById("fall")).toBe(FALL_THEME);
    expect(themeById("winter")).toBe(WINTER_THEME);
    expect(themeById("default")).toBe(DEFAULT_THEME);
    expect(themeById(undefined)).toBe(DEFAULT_THEME);
    expect(themeById(null)).toBe(DEFAULT_THEME);
    expect(themeById("no-such-theme")).toBe(DEFAULT_THEME);
  });
});
