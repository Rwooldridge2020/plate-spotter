// The shared confirm dialog (Task 31). Cancel and Reset are the two
// paths; each fires only its own callback. Reset Trip and Reset High
// Score both use this dialog.

import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { ConfirmResetDialog } from "../ConfirmResetDialog";
import { resetConfirmation } from "../../data/reset";

function press(renderer: TestRenderer.ReactTestRenderer, label: string) {
  const button = renderer.root.findAll((node) => {
    if (typeof node.type === "string") return false;
    const name = node.type.displayName ?? node.type.name;
    return name === "Pressable" && node.props.accessibilityLabel === label;
  })[0];
  if (!button) {
    throw new Error(`No button labeled ${label}`);
  }
  act(() => {
    button.props.onPress();
  });
}

describe("ConfirmResetDialog", () => {
  it("Cancel changes nothing: it calls onCancel and not onConfirm", () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const copy = resetConfirmation("highScore");
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(
        <ConfirmResetDialog
          visible
          title={copy.title}
          message={copy.message}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      );
    });
    press(renderer!, "Cancel");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("Reset confirms: it calls onConfirm and not onCancel", () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const copy = resetConfirmation("trip");
    let renderer: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(
        <ConfirmResetDialog
          visible
          title={copy.title}
          message={copy.message}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />
      );
    });
    press(renderer!, "Reset");
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
