import assert from "node:assert/strict";
import test from "node:test";

import {
  stopFlipAddFill,
  stopFlipPlanFromPosition,
  stopFlipReverseOrder
} from "../js/trade/bybit/stop-flip-math.js";

test("stop flip stays off until the stop closes the whole position", () => {
  const plan = stopFlipPlanFromPosition("btcusdt.P", {
    side: "Sell",
    size: 2,
    avgPrice: 100,
    stopLoss: 105,
    takeProfit: 90
  });
  assert.equal(plan.symbol, "BTCUSDT");
  assert.equal(plan.side, "Sell");
  assert.equal(stopFlipReverseOrder(plan), null);

  const partial = stopFlipAddFill(plan, {
    symbol: "BTCUSDT",
    positionSide: "Sell",
    closedSize: 1,
    closePrice: 105
  });
  assert.equal(stopFlipReverseOrder(partial), null);

  const closed = stopFlipAddFill(partial, {
    symbol: "BTCUSDT",
    positionSide: "Sell",
    closedSize: 1,
    closePrice: 105.2
  });
  const order = stopFlipReverseOrder(closed);
  assert.equal(order.side, "Buy");
  assert.equal(order.qty, 2);
  assert.equal(order.volumeUsdt, 2 * 105.2);
  assert.equal(order.autoSlUsd, undefined);
  assert.equal(order.autoTpUsd, undefined);
});

test("the same execution is counted once", () => {
  const plan = stopFlipPlanFromPosition("BTCUSDT", {
    side: "Buy",
    size: 2,
    avgPrice: 100,
    stopLoss: 90,
    takeProfit: 0
  });
  const once = stopFlipAddFill(plan, {
    symbol: "BTCUSDT",
    positionSide: "Buy",
    closedSize: 2,
    closePrice: 90,
    execId: "exec-1"
  });
  const twice = stopFlipAddFill(once, {
    symbol: "BTCUSDT",
    positionSide: "Buy",
    closedSize: 2,
    closePrice: 90,
    execId: "exec-1"
  });
  assert.equal(twice.filledQty, 2);
  const order = stopFlipReverseOrder(twice);
  assert.equal(order.qty, 2);
  assert.equal(order.volumeUsdt, 2 * 90);
});

test("a fill of the other side does not arm the reverse", () => {
  const plan = stopFlipPlanFromPosition("ETHUSDT", {
    side: "Buy",
    size: 1,
    avgPrice: 2000,
    stopLoss: 1900,
    takeProfit: 0
  });
  const other = stopFlipAddFill(plan, {
    symbol: "ETHUSDT",
    positionSide: "Sell",
    closedSize: 1,
    closePrice: 1900
  });
  assert.equal(other.filledQty, 0);
  assert.equal(stopFlipReverseOrder(other), null);
  assert.equal(stopFlipPlanFromPosition("ETHUSDT", { side: "Buy", size: 1, avgPrice: 2000, stopLoss: 0 }), null);
});
