import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  calmIsolatedSpikes,
  candlesFromPoints,
  dominanceChange24,
  dominanceLevelText,
  dominanceSymbolOrder,
  isDominanceSymbol
} from "../js/dominance-series.js";

const require = createRequire(import.meta.url);
const { buildOthers } = require("../api/dominance.js");

test("dominance symbols are only the two index charts", () => {
  assert.equal(isDominanceSymbol("btc.d"), true);
  assert.equal(isDominanceSymbol("OTHERS.D"), true);
  assert.equal(isDominanceSymbol("BTCUSDT"), false);
  assert.ok(dominanceSymbolOrder("BTC.D") < dominanceSymbolOrder("OTHERS.D"));
});

test("a single daily point opens from the previous close", () => {
  const candles = candlesFromPoints([
    [1_700_000_000, 50],
    [1_700_086_400, 55]
  ], "D");
  assert.equal(candles.length, 2);
  assert.equal(candles[1].open, 50);
  assert.equal(candles[1].close, 55);
  assert.equal(candles[1].high, 55);
  assert.equal(candles[1].low, 50);
});

test("several points inside one bar keep the real high and low", () => {
  const start = 1_704_067_200;
  const candles = candlesFromPoints([
    [start, 10],
    [start + 3600, 14],
    [start + 7200, 9],
    [start + 10800, 12]
  ], "D");
  assert.equal(candles.length, 1);
  assert.equal(candles[0].open, 10);
  assert.equal(candles[0].high, 14);
  assert.equal(candles[0].low, 9);
  assert.equal(candles[0].close, 12);
});

test("others dominance is the market share outside the ten largest coins", () => {
  const coins = [
    { id: 1, caps: [[100, 500]] },
    { id: 2, caps: [[100, 40]] },
    { id: 3, caps: [[100, 40]] },
    { id: 4, caps: [[100, 40]] },
    { id: 5, caps: [[100, 40]] },
    { id: 6, caps: [[100, 40]] },
    { id: 7, caps: [[100, 40]] },
    { id: 8, caps: [[100, 40]] },
    { id: 9, caps: [[100, 40]] },
    { id: 10, caps: [[100, 40]] },
    { id: 11, caps: [[100, 5]] }
  ];
  const rows = buildOthers([[100, 50]], coins);
  assert.equal(rows.length, 1);
  assert.equal(rows[0][0], 100);
  assert.equal(rows[0][1], 14);
});

test("a coin cap from another day is not mixed into the top ten", () => {
  const coins = [{ id: 1, caps: [[100, 500]] }];
  for (let id = 2; id <= 10; id += 1) {
    coins.push({ id, caps: [[100, 40]] });
  }
  coins.push({ id: 11, caps: [[100 - 10 * 86400, 400]] });
  const rows = buildOthers([[100, 50]], coins);
  assert.equal(rows.length, 1);
  assert.equal(rows[0][1], 14);
});

test("a one-day dominance spike between close neighbors is flattened", () => {
  const rows = calmIsolatedSpikes([
    [1, 9.07],
    [2, 7.86],
    [3, 9.0]
  ]);
  assert.equal(rows[1][1], 9.035);
  assert.equal(rows[0][1], 9.07);
  assert.equal(rows[2][1], 9);
});

test("list labels use percent for both dominance charts", () => {
  assert.equal(dominanceLevelText("BTC.D", 55.82), "55.8%");
  assert.equal(dominanceLevelText("OTHERS.D", 8.924), "8.92%");
  const points = [
    [1_000, 50],
    [1_000 + 86400, 55]
  ];
  assert.equal(dominanceChange24(points), 10);
});
