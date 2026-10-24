// Reset Trip and Reset High Score (Task 31).
// Cancel keeps the snapshot and the saved record. Confirm applies one
// action: high score back to its starting value with the trip untouched,
// or the trip cleared with the high score untouched. The confirmed
// high-score reset is written through AsyncStorage and read back, which
// is the same path a restart uses.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { buildRegions, toPersistedData } from "../persistence";
import {
  STARTING_HIGH_SCORE,
  applyResetChoice,
  freshRegionMap,
  raiseHighScore,
  resetConfirmation,
  type ResetSnapshot,
} from "../reset";
import { computeScore } from "../score";
import { loadPersistedData, savePersistedData } from "../storage";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

function markedSnapshot(): ResetSnapshot {
  const regions = buildRegions({
    highScore: 0,
    regionStates: { CA: "both", NY: "car" },
  });
  return { highScore: 340, regions };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe("Reset High Score confirmation", () => {
  it("cancel changes nothing and leaves the saved record in place", async () => {
    const snapshot = markedSnapshot();
    await savePersistedData(
      toPersistedData(snapshot.highScore, snapshot.regions, "fall")
    );

    const after = applyResetChoice("cancel", "highScore", snapshot);
    expect(after).toBe(snapshot);

    const loaded = await loadPersistedData();
    expect(loaded).toEqual({
      highScore: 340,
      regionStates: { CA: "both", NY: "car" },
      themeId: "fall",
    });
  });

  it("confirm sets the high score back to the start, keeps the trip, and that reloads", async () => {
    const snapshot = markedSnapshot();
    const currentScore = computeScore(Object.values(snapshot.regions));
    expect(currentScore).toBeGreaterThan(STARTING_HIGH_SCORE);

    const after = applyResetChoice("confirm", "highScore", snapshot);
    expect(after.highScore).toBe(STARTING_HIGH_SCORE);
    expect(after.regions).toBe(snapshot.regions);
    expect(computeScore(Object.values(after.regions))).toBe(currentScore);

    await savePersistedData(
      toPersistedData(after.highScore, after.regions, "fall")
    );
    const loaded = await loadPersistedData();
    expect(loaded).toEqual({
      highScore: STARTING_HIGH_SCORE,
      regionStates: { CA: "both", NY: "car" },
      themeId: "fall",
    });

    // A later tap can raise it again; the stored reset itself does not.
    expect(raiseHighScore(loaded?.highScore ?? -1, currentScore)).toBe(
      currentScore
    );
    expect(loaded?.highScore).toBe(STARTING_HIGH_SCORE);
  });
});

describe("Reset Trip confirmation", () => {
  it("cancel changes nothing and leaves the saved record in place", async () => {
    const snapshot = markedSnapshot();
    await savePersistedData(
      toPersistedData(snapshot.highScore, snapshot.regions, "default")
    );

    const after = applyResetChoice("cancel", "trip", snapshot);
    expect(after).toBe(snapshot);

    const loaded = await loadPersistedData();
    expect(loaded).toEqual({
      highScore: 340,
      regionStates: { CA: "both", NY: "car" },
      themeId: "default",
    });
  });

  it("confirm clears every region and keeps the high score", async () => {
    const snapshot = markedSnapshot();
    const after = applyResetChoice("confirm", "trip", snapshot);

    expect(after.highScore).toBe(340);
    expect(after.regions).not.toBe(snapshot.regions);
    expect(Object.keys(after.regions)).toHaveLength(61);
    expect(
      Object.values(after.regions).every((region) => region.state === "unseen")
    ).toBe(true);
    expect(after.regions).toEqual(freshRegionMap());

    await savePersistedData(toPersistedData(after.highScore, after.regions));
    const loaded = await loadPersistedData();
    expect(loaded).toEqual({ highScore: 340, regionStates: {} });
  });
});

describe("reset confirmation copy", () => {
  it("names the action and what each reset will do", () => {
    expect(resetConfirmation("trip")).toEqual({
      title: "Reset Trip?",
      message:
        "Every region goes back to gray and this trip's score goes back to 0. Your High Score stays.",
    });
    expect(resetConfirmation("highScore")).toEqual({
      title: "Reset High Score?",
      message:
        "Your High Score goes back to 0. The current trip and its marked regions stay as they are.",
    });
  });
});

describe("raiseHighScore", () => {
  it("rises only when the current trip passes it", () => {
    expect(raiseHighScore(100, 140)).toBe(140);
    expect(raiseHighScore(100, 100)).toBe(100);
    expect(raiseHighScore(100, 40)).toBe(100);
    expect(raiseHighScore(STARTING_HIGH_SCORE, 0)).toBe(STARTING_HIGH_SCORE);
  });
});
