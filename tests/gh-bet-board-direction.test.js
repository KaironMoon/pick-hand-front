import assert from "node:assert/strict";
import test from "node:test";

import { resolveBetBoardDirection, resultChipDirection, planned41hDirection } from "../src/pages/ghgame/bet-board-direction.js";

test("result chip follows the current saved manual selection even without a wager", () => {
  for (const direction of ["B", "P"]) {
    assert.equal(resultChipDirection(null, { manual: true, direction, amount: 0 }, false), direction);
  }
  assert.equal(resultChipDirection(null, undefined, false), null);
  assert.equal(resultChipDirection("P", { manual: true, direction: "B" }, true), "P");
  assert.equal(resultChipDirection(null, { direction: "B" }, false), null);
});

// The chip and BET must show the same final direction even when GH and Z oppose it.
test("GH chip follows the final board instead of independent strategy directions", () => {
  const state = {
    globalhit_aggregate: { direction: "P", amount: 0.1 },
    pick_martin: { direction: "P", amount: 0.2 },
    round_amount_table: { total_side: "B", total_amount: 1.3 },
  };
  assert.equal(resolveBetBoardDirection(state), "B");
});

test("GH chip changes with the board immediately without an auto-status update", () => {
  const before = { round_amount_table: { total_side: "P" } };
  const after = { round_amount_table: { total_side: "B" } };
  assert.equal(resolveBetBoardDirection(before), "P");
  assert.equal(resolveBetBoardDirection(after), "B");
});

test("GH chip waits when the server has no final board direction", () => {
  assert.equal(resolveBetBoardDirection({
    round_amount_table: { total_side: null, total_amount: 0 },
    pick_martin: { direction: "P" },
    globalhit_aggregate: { direction: "B" },
  }), null);
  assert.equal(resolveBetBoardDirection(null), null);
});

test("HZ chip and amount cells never expose a TN999 reference as a wager", () => {
  const signal = { mode: "41-H", direction: "B", manual: true, hz_only: true };
  assert.equal(planned41hDirection(signal), null);
  assert.equal(resultChipDirection(null, signal, false), null);
  assert.equal(resultChipDirection("P", signal, false), "P");
  assert.equal(resultChipDirection("P", signal, true), "P");
});
