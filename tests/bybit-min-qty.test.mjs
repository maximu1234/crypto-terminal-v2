import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Module } from "node:module";

const require = createRequire(import.meta.url);

const { qtyFromVolumeUsdt } = (() => {
  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === "electron") {
      return {
        net: {
          fetch: async () => {
            throw new Error("net unused in unit test");
          }
        }
      };
    }
    return originalLoad(request, parent, isMain);
  };
  try {
    return require("../desktop/trading/bybit-rest.cjs");
  } finally {
    Module._load = originalLoad;
  }
})();

const btcRules = {
  qtyStep: "0.001",
  minOrderQty: "0.001",
  minNotionalValue: "5",
  maxOrderQty: "1500"
};

test("a 5 USDT BTC order is rejected instead of being raised to the 0.001 lot", () => {
  assert.equal(qtyFromVolumeUsdt(5, 47117.2, btcRules), null);
});

test("a BTC order uses the largest lot that does not exceed the requested volume", () => {
  assert.equal(qtyFromVolumeUsdt(50, 47117.2, btcRules), "0.001");
  assert.equal(qtyFromVolumeUsdt(100, 47117.2, btcRules), "0.002");
});
