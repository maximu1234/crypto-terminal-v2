import test from "node:test";
import assert from "node:assert/strict";
import { rsiTouchFlipPatchesFromScreenerExport } from "../js/algo-trading/rsi-touch-flip-import.js";

function makeStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

const exportFile = {
  exportedAt: "2026-12-08T00:00:00.000Z",
  exchange: "bybit",
  config: {
    chartTf: "5",
    rsiTf: "1",
    tradeSide: "BOTH",
    budget: 30,
    sizeMode: "average",
    sizeMult: 1.5,
    commissionPct: 0.04,
    cycleSlEnabled: false,
    cycleSlPct: 30,
    compoundEnabled: false
  },
  rows: [
    {
      symbol: "BTCUSDT",
      status: "done",
      best: {
        combo: { rsiLen: 8, osLevel: 22, obLevel: 78, maxStack: 4 }
      }
    },
    {
      symbol: "ETHUSDT",
      status: "error",
      error: "нет истории"
    },
    {
      symbol: "SOLUSDT",
      status: "queued"
    }
  ]
};

test("screener JSON fills fitted params and shared scan settings", () => {
  const result = rsiTouchFlipPatchesFromScreenerExport(exportFile);

  assert.equal(result.error, "");
  assert.equal(result.skipped, 2);
  assert.deepEqual(result.patches.BTCUSDT, {
    rsiTf: "1",
    tradeSide: "BOTH",
    budget: 30,
    sizeMode: "average",
    sizeMult: 1.5,
    commissionPct: 0.04,
    cycleSlEnabled: false,
    cycleSlPct: 30,
    compoundEnabled: false,
    rsiLen: 8,
    osLevel: 22,
    obLevel: 78,
    maxStack: 4
  });
  assert.equal(result.patches.ETHUSDT, undefined);
  assert.equal(result.patches.SOLUSDT, undefined);
});

test("rows may be a map keyed by symbol", () => {
  const result = rsiTouchFlipPatchesFromScreenerExport({
    config: { budget: 40, rsiTf: "5" },
    rows: {
      ADAUSDT: {
        best: { combo: { rsiLen: 11, osLevel: 25, obLevel: 75, maxStack: 2 } }
      }
    }
  });

  assert.equal(result.patches.ADAUSDT.rsiLen, 11);
  assert.equal(result.patches.ADAUSDT.budget, 40);
  assert.equal(result.patches.ADAUSDT.rsiTf, "5");
});

test("a file without rows is rejected", () => {
  const result = rsiTouchFlipPatchesFromScreenerExport({ config: {} });
  assert.equal(result.error, "В файле нет таблицы rows");
});

test("bulk save keeps the other ticker and the current panel buffer", async () => {
  globalThis.localStorage = makeStorage();
  const prefs = await import("../js/algo-trading/rsi-touch-flip-prefs.js");
  prefs.saveRsiTouchFlipTickerPrefs("XRPUSDT", { rsiLen: 6, budget: 80 });
  prefs.saveRsiTouchFlipPrefs({ rsiLen: 14, budget: 100 });

  const result = rsiTouchFlipPatchesFromScreenerExport(exportFile);
  const count = prefs.saveRsiTouchFlipTickerPrefsBulk(result.patches);

  assert.equal(count, 1);
  assert.equal(prefs.loadRsiTouchFlipTickerPrefs("BTCUSDT").rsiLen, 8);
  assert.equal(prefs.loadRsiTouchFlipTickerPrefs("BTCUSDT").budget, 30);
  assert.equal(prefs.loadRsiTouchFlipTickerPrefs("BTCUSDT").showMarks, true);
  assert.equal(prefs.loadRsiTouchFlipTickerPrefs("XRPUSDT").rsiLen, 6);
  assert.equal(prefs.loadRsiTouchFlipPrefs().rsiLen, 14);
});
