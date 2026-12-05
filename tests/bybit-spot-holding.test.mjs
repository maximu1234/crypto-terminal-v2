import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Module } from "node:module";

const require = createRequire(import.meta.url);

const { spotHoldingFromCoin: desktopHolding } = (() => {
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

const { spotHoldingFromCoin: webHolding } = await import(
  "../alert-worker/lib/trade/bybit-ops.js"
);

const unifiedBtc = {
  coin: "BTC",
  equity: "0.0004519",
  usdValue: "20.09",
  walletBalance: "0.0004519",
  locked: "0",
  bonus: "0",
  availableToWithdraw: ""
};

function both(coin) {
  return [desktopHolding(coin), webHolding(coin)];
}

test("unified account keeps the wallet coins when withdraw field is blank", () => {
  for (const holding of both(unifiedBtc)) {
    assert.equal(holding.qty, "0.0004519");
    assert.equal(holding.usd, "20.09");
  }
});

test("a real zero withdraw amount stays zero", () => {
  for (const holding of both({
    ...unifiedBtc,
    availableToWithdraw: "0"
  })) {
    assert.equal(holding.qty, "0");
    assert.equal(holding.usd, "0");
  }
});

test("classic withdraw amount is used as-is", () => {
  for (const holding of both({
    walletBalance: "2",
    usdValue: "40",
    availableToWithdraw: "1.5"
  })) {
    assert.equal(holding.qty, "1.5");
    assert.equal(holding.usd, "30");
  }
});

test("open spot orders and bonus are not offered for sale", () => {
  for (const holding of both({
    walletBalance: "0.0004519",
    usdValue: "20.09",
    locked: "0.0000009",
    bonus: "0.0000010",
    availableToWithdraw: ""
  })) {
    assert.equal(holding.qty, "0.00045");
    assert.equal(Number(holding.usd).toFixed(2), "20.01");
  }
});

test("missing coin is an empty holding", () => {
  for (const holding of both(null)) {
    assert.equal(holding.qty, "0");
    assert.equal(holding.usd, "0");
  }
});
