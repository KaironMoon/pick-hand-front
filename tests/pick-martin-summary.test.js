import assert from "node:assert/strict";
import test from "node:test";

import { resolvePickMartinSummary } from "../src/pages/ghgame/pick-martin-summary.js";

const roundState = {
  pick_martin: {
    step: 2,
    amount: 0.4,
    direction: "P",
  },
};

test("manual mode displays the independent pick martin summary", () => {
  assert.deepEqual(resolvePickMartinSummary(roundState, { running: false }), {
    step: 2,
    amount: 0.4,
    direction: "P",
  });
});

test("auto mode keeps the pick martin amount while showing the pending direction", () => {
  assert.deepEqual(
    resolvePickMartinSummary(roundState, {
      running: true,
      pending_amount_p: 8.2,
      pending_direction: "B",
    }),
    {
      step: 2,
      amount: 0.4,
      direction: "B",
    },
  );
});

test("HZ uses the amount board in manual mode and the scaled pending order in auto", () => {
  const state = { ...roundState, hz_current: { strategy: "23HZ", step: 3, direction: "B", amount: 4 } };
  assert.deepEqual(resolvePickMartinSummary(state, {}), { step: 3, direction: "B", amount: 4 });
  assert.deepEqual(resolvePickMartinSummary(state, { running: true, pending_direction: "B", pending_amount_p: 0.4 }),
    { step: 3, direction: "B", amount: 0.4 });
  assert.deepEqual(resolvePickMartinSummary({ ...state, hz_current: { amount: 0, direction: null } }, {}),
    { step: null, amount: 0, direction: null });
});
