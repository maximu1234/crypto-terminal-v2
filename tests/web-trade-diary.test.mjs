import test from "node:test";
import assert from "node:assert/strict";
import {
  mapClosedPnlRow,
  matchTradeExecutions
} from "../alert-worker/lib/trade/bybit-diary.js";

test("mapClosedPnlRow maps Bybit close-sell as long", () => {
  const trade = mapClosedPnlRow({
    symbol: "BTCUSDT",
    closedPnl: "12.5",
    cumEntryValue: "1000",
    openFee: "0.1",
    closeFee: "0.2",
    updatedTime: "1710000000000",
    createdTime: "1709990000000",
    side: "Sell",
    closedSize: "0.01",
    avgEntryPrice: "100000",
    avgExitPrice: "101000",
    leverage: "10",
    orderId: "abc"
  });
  assert.equal(trade.symbol, "BTCUSDT");
  assert.equal(trade.side, "long");
  assert.equal(trade.pnlUsd, 12.5);
  assert.equal(trade.orderId, "abc");
  assert.equal(trade.openTimeMs, 1709990000000);
  assert.equal(trade.closeTimeMs, 1710000000000);
});

test("matchTradeExecutions splits entry and exit fills by side", () => {
  const matched = matchTradeExecutions(
    {
      symbol: "ETHUSDT",
      side: "long",
      qty: 2,
      closeTimeMs: 1_000_000,
      orderId: "exit-1",
      avgEntryPrice: 2000
    },
    [
      {
        symbol: "ETHUSDT",
        side: "Buy",
        execQty: 2,
        execPrice: 2000,
        execTimeMs: 900_000,
        orderId: "entry-1",
        execId: "e1"
      },
      {
        symbol: "ETHUSDT",
        side: "Sell",
        execQty: 2,
        execPrice: 2100,
        execTimeMs: 1_000_000,
        orderId: "exit-1",
        execId: "x1"
      }
    ]
  );
  assert.equal(matched.entries.length, 1);
  assert.equal(matched.exits.length, 1);
  assert.equal(matched.avgEntryPrice, 2000);
  assert.equal(matched.avgExitPrice, 2100);
});

test("web diary match keeps the Mar 3 entry instead of the later wrong Sell", async () => {
  const fs = await import("node:fs");
  const desktop = fs.readFileSync(new URL("../desktop/trading/bybit-diary-match.cjs", import.meta.url), "utf8");
  const worker = fs.readFileSync(new URL("../alert-worker/lib/trade/bybit-diary-match.cjs", import.meta.url), "utf8");
  assert.equal(worker, desktop);

  const mar3 = Date.parse("2026-03-03T15:57:29+07:00");
  const jul15Wrong = Date.parse("2026-07-15T15:00:00+07:00");
  const jul15Close = Date.parse("2026-07-15T20:02:19+07:00");
  const matched = matchTradeExecutions(
    {
      symbol: "ETHUSDT",
      side: "short",
      qty: 0.05,
      openTimeMs: jul15Wrong,
      closeTimeMs: jul15Close,
      orderId: "close-1",
      avgEntryPrice: 1948.21,
      avgExitPrice: 1937.75
    },
    [
      {
        symbol: "ETHUSDT",
        side: "Sell",
        execQty: 0.05,
        execPrice: 1948.21,
        execTimeMs: mar3,
        orderId: "open-real",
        execId: "open-real"
      },
      {
        symbol: "ETHUSDT",
        side: "Sell",
        execQty: 0.05,
        execPrice: 1869.08,
        execTimeMs: jul15Wrong,
        orderId: "open-wrong",
        execId: "open-wrong"
      },
      {
        symbol: "ETHUSDT",
        side: "Buy",
        execQty: 0.05,
        execPrice: 1937.75,
        execTimeMs: jul15Close,
        orderId: "close-1",
        execId: "close-1"
      }
    ]
  );
  assert.equal(matched.entries.length, 1);
  assert.equal(matched.entries[0].execTimeMs, mar3);
});
