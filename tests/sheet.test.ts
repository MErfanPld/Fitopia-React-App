import { test } from "node:test";
import assert from "node:assert/strict";
import { isSheetMessage, swipeIntent } from "../src/utils/sheetBridge.ts";

test("swipe up on half sheet expands; small moves ignored", () => {
  assert.equal(swipeIntent(40, "half", 0), "expand");
  assert.equal(swipeIntent(10, "half", 0), null);
  assert.equal(swipeIntent(40, "full", 0), null, "full sheet: content scrolls instead");
});
test("swipe down at top of full sheet shrinks; not while scrolled", () => {
  assert.equal(swipeIntent(-40, "full", 0), "shrink");
  assert.equal(swipeIntent(-40, "full", 120), null);
  assert.equal(swipeIntent(-40, "half", 0), null);
});
test("message guard", () => {
  assert.ok(isSheetMessage({ type: "fitopia-sheet", request: "expand" }));
  assert.ok(!isSheetMessage({ type: "other" }));
  assert.ok(!isSheetMessage(null));
});
