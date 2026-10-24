// Task 31: Reset High Score sits beside Reset Trip in the hamburger
// menu, clears only the saved High Score, and that 0 survives a restart.
// Reset Trip still leaves the High Score alone.

import { fireEvent, render, waitFor } from "@testing-library/react-native";
import type { TestInstance, TestNode } from "test-renderer";
import { HamburgerMenu } from "../HamburgerMenu";
import App from "../../App";
import {
  parsePersisted,
  serializePersisted,
  STORAGE_KEY,
  type PersistedData,
} from "../../data/persistence";
import { DEFAULT_THEME, type MapTheme } from "../../data/themes";
import AsyncStorage from "@react-native-async-storage/async-storage";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual(
    "@react-native-async-storage/async-storage/jest/async-storage-mock"
  )
);

const themes: MapTheme[] = [DEFAULT_THEME];

function textOf(node: TestNode): string {
  if (typeof node === "string") return node;
  return node.children.map(textOf).join("");
}

/** The number rendered under a score-panel label. */
function scoreValue(
  getByText: (text: string) => TestInstance,
  label: string
): string {
  const block = getByText(label).parent;
  if (!block) {
    throw new Error(`Score label "${label}" has no parent`);
  }
  const content = textOf(block);
  if (!content.startsWith(label)) {
    throw new Error(`Expected "${label}" in "${content}"`);
  }
  return content.slice(label.length);
}

async function seed(data: PersistedData): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, serializePersisted(data));
}

async function saved(): Promise<PersistedData> {
  const parsed = parsePersisted(await AsyncStorage.getItem(STORAGE_KEY));
  if (!parsed) {
    throw new Error("nothing saved");
  }
  return parsed;
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("hamburger menu", () => {
  it("places Reset High Score beside Reset Trip and only resets the high score", async () => {
    const onResetTrip = jest.fn();
    const onResetHighScore = jest.fn();
    const view = await render(
      <HamburgerMenu
        open
        onToggle={() => {}}
        onResetTrip={onResetTrip}
        onResetHighScore={onResetHighScore}
        onShare={() => {}}
        onAbout={() => {}}
        themes={themes}
        activeThemeId={DEFAULT_THEME.id}
        onSelectTheme={() => {}}
      />
    );

    expect(
      view.getAllByRole("button").map((button) => button.props.accessibilityLabel)
    ).toEqual([
      "Menu",
      "Reset Trip",
      "Reset High Score",
      "Share map",
      "About and how scoring works",
      "Theme",
    ]);

    await fireEvent.press(view.getByLabelText("Reset High Score"));
    expect(onResetHighScore).toHaveBeenCalledTimes(1);
    expect(onResetTrip).not.toHaveBeenCalled();
  });
});

describe("Reset High Score", () => {
  it("clears the saved high score, leaves the trip, and survives a restart", async () => {
    await seed({ highScore: 80, regionStates: { CA: "car" } });
    const view = await render(<App />);

    await waitFor(() => {
      expect(scoreValue(view.getByText, "High Score")).toBe("80");
      expect(scoreValue(view.getByText, "Current Trip")).toBe("10");
    });

    await fireEvent.press(view.getByLabelText("Menu"));
    await fireEvent.press(view.getByLabelText("Reset High Score"));

    expect(view.queryByLabelText("Reset High Score")).toBeNull();
    expect(scoreValue(view.getByText, "High Score")).toBe("0");
    expect(scoreValue(view.getByText, "Current Trip")).toBe("10");
    expect(scoreValue(view.getByText, "Regions")).toBe("1");

    await waitFor(async () => {
      expect(await saved()).toMatchObject({
        highScore: 0,
        regionStates: { CA: "car" },
      });
    });

    await view.unmount();
    const restarted = await render(<App />);
    await waitFor(() => {
      expect(scoreValue(restarted.getByText, "High Score")).toBe("0");
      expect(scoreValue(restarted.getByText, "Current Trip")).toBe("10");
    });

    // A later plate still raises the high score. Vermont is on the
    // compact list under the map, so the row is on screen in Map view.
    await fireEvent.press(restarted.getByLabelText("Vermont, unseen"));

    await waitFor(() => {
      expect(scoreValue(restarted.getByText, "Current Trip")).toBe("20");
      expect(scoreValue(restarted.getByText, "High Score")).toBe("20");
    });
    await waitFor(async () => {
      expect(await saved()).toMatchObject({
        highScore: 20,
        regionStates: { CA: "car", VT: "car" },
      });
    });
  });

  it("lets Reset Trip clear the board and keep the high score", async () => {
    await seed({ highScore: 80, regionStates: { CA: "car" } });
    const view = await render(<App />);

    await waitFor(() => {
      expect(scoreValue(view.getByText, "High Score")).toBe("80");
    });

    await fireEvent.press(view.getByLabelText("Menu"));
    const resetTripButtons = view.getAllByLabelText("Reset Trip");
    expect(resetTripButtons).toHaveLength(2);
    await fireEvent.press(resetTripButtons[0]);

    expect(view.queryByLabelText("Reset High Score")).toBeNull();
    expect(scoreValue(view.getByText, "High Score")).toBe("80");
    expect(scoreValue(view.getByText, "Current Trip")).toBe("0");
    expect(scoreValue(view.getByText, "Regions")).toBe("0");

    await waitFor(async () => {
      expect(await saved()).toMatchObject({
        highScore: 80,
        regionStates: {},
      });
    });
  });
});
