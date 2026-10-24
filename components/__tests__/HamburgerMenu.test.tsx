// Reset High Score sits directly under Reset Trip in the menu (Task 31).

import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import type { MapTheme } from "../../data/themes";
import { HamburgerMenu } from "../HamburgerMenu";

function pressables(renderer: TestRenderer.ReactTestRenderer) {
  return renderer.root.findAll((node) => {
    if (typeof node.type === "string") return false;
    const name = node.type.displayName ?? node.type.name;
    return name === "Pressable";
  });
}

const themes: MapTheme[] = [
  {
    id: "default",
    name: "Default",
    fills: {
      unseen: { kind: "color", color: "#D5D5D5" },
      car: { kind: "color", color: "#E53935" },
      truck: { kind: "color", color: "#1E88E5" },
      both: { kind: "color", color: "#8E24AA" },
    },
  },
];

function renderMenu(
  onResetTrip: () => void,
  onResetHighScore: () => void
): TestRenderer.ReactTestRenderer {
  let renderer: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <HamburgerMenu
        open
        onToggle={() => {}}
        onResetTrip={onResetTrip}
        onShare={() => {}}
        onAbout={() => {}}
        onResetHighScore={onResetHighScore}
        themes={themes}
        activeThemeId="default"
        onSelectTheme={() => {}}
      />
    );
  });
  return renderer!;
}

describe("HamburgerMenu reset actions", () => {
  it("lists Reset High Score directly under Reset Trip", () => {
    const renderer = renderMenu(() => {}, () => {});
    const labels = pressables(renderer).map(
      (node) => node.props.accessibilityLabel
    );
    const trip = labels.indexOf("Reset Trip");
    const highScore = labels.indexOf("Reset High Score");
    expect(trip).toBeGreaterThanOrEqual(0);
    expect(highScore).toBe(trip + 1);
  });

  it("pressing Reset High Score calls onResetHighScore and not onResetTrip", () => {
    const onResetTrip = jest.fn();
    const onResetHighScore = jest.fn();
    const renderer = renderMenu(onResetTrip, onResetHighScore);
    const item = pressables(renderer).find(
      (node) => node.props.accessibilityLabel === "Reset High Score"
    );
    act(() => {
      item?.props.onPress();
    });
    expect(onResetHighScore).toHaveBeenCalledTimes(1);
    expect(onResetTrip).not.toHaveBeenCalled();
  });
});
