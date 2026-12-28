import assert from "node:assert/strict";
import test from "node:test";

import { ghSlotCheck, findGhSlotAfterClose, findGhSlotByNumber, findGhSlotReplacement } from "../src/pages/ghgame/slot-sync.js";

test("GH slot sync follows a replacement linked to the stale game", () => {
  const replacement = findGhSlotReplacement([
    { slot_no: 1, occupied: true, game_id: 20, previous_game_id: 10 },
    { slot_no: 2, occupied: true, game_id: 30, previous_game_id: null },
  ], 10, null);
  assert.equal(replacement.game_id, 20);
});

test("GH slot sync falls back to the selected slot after a lost response", () => {
  const replacement = findGhSlotReplacement([
    { slot_no: 4, occupied: true, game_id: 41, previous_game_id: null },
  ], 40, 4);
  assert.equal(replacement.game_id, 41);
});

test("GH slot sync does nothing while the current game is still mapped", () => {
  assert.equal(findGhSlotReplacement([
    { slot_no: 1, occupied: true, game_id: 10, previous_game_id: 9 },
  ], 10, 1), null);
});

test("GH slot lookup resolves the latest occupied slot by number", () => {
  const slot = findGhSlotByNumber([
    { slot_no: 1, occupied: false },
    { slot_no: 2, occupied: true, game_id: 20 },
  ], 2);

  assert.equal(slot.game_id, 20);
  assert.equal(findGhSlotByNumber([], 2), null);
  assert.equal(findGhSlotByNumber([{ slot_no: 2 }], 7), null);
});

test("GH slot loading waits for the current server round, including a result during switching", () => {
  const slot = { occupied: true, game_id: 54498, auto_running: true, auto_session_id: "a", round_count: 17 };
  assert.equal(ghSlotCheck(slot, 54498, "a", 16), "refresh");
  assert.equal(ghSlotCheck(slot, 54498, "a", 17), "ready");
  assert.equal(ghSlotCheck(slot, 54498, "a", 18), "refresh");
});

test("GH slot loading rejects a replaced game or automatic session even at the same round", () => {
  const slot = { occupied: true, game_id: 21, auto_running: true, auto_session_id: "new", round_count: 5 };
  for (const [gid, session] of [[20, "new"], [21, "old"], [21, null]]) {
    assert.equal(ghSlotCheck(slot, gid, session, 5), "changed");
  }
  assert.equal(ghSlotCheck(null, 21, "new", 5), "changed");
  assert.equal(ghSlotCheck({ ...slot, auto_running: false }, 21, "new", 5), "changed");
});

test("GH newly opened manual slots can finish at round zero without a socket", () => {
  const slot = { occupied: true, game_id: 12, auto_running: false, round_count: 0 };
  assert.equal(ghSlotCheck(slot, 12, null, 0), "ready");
});

test("GH ED resumes the first running game, otherwise the first occupied slot", () => {
  const first = { slot_no: 1, occupied: true };
  const empty = { slot_no: 2, occupied: false };
  const running = { slot_no: 3, occupied: true, auto_running: true };
  assert.equal(findGhSlotAfterClose([first, empty, running]), running);
  assert.equal(findGhSlotAfterClose([first, empty]), first);
  assert.equal(findGhSlotAfterClose([empty]), null);
});
