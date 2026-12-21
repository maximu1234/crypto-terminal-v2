import "./helpers/stub-browser.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  clickKind,
  ladderEdges,
  protectionRole
} from "../js/terminal-dom/order-rules.js";
import {
  applyChartLevelPrice,
  chartLevelsFromAlerts,
  chartLevelsFromDrawings,
  moveChartLevelOnTools
} from "../js/terminal-dom/chart-levels.js";
import {
  bookLevelRowIndex,
  bookLevelUnits,
  compactUsd,
  floorUnits,
  formatUnits,
  groupPrice,
  normalizeSymbol,
  parsePriceUnits
} from "../js/terminal-dom/price-math.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("price units floor to the ladder step", () => {
  const tick = parsePriceUnits("0.01");
  const price = parsePriceUnits("100.037");
  const step = tick * 5;
  assert.equal(formatUnits(floorUnits(price, step), 2), "100.00");
  assert.equal(formatUnits(parsePriceUnits("100.05"), 2), "100.05");
});

test("grouped price keeps the fraction", () => {
  assert.equal(groupPrice("12345.67"), "12 345.67");
  assert.equal(compactUsd(12500), "12.5K");
  assert.equal(compactUsd(100), "100");
});

test("symbol normalize matches the feed", () => {
  assert.equal(normalizeSymbol("aster/usdt"), "ASTERUSDT");
  assert.equal(normalizeSymbol("btcusdt.P"), "BTCUSDT");
});

test("vataga click: limit inside the spread, market through it, stop only while armed", () => {
  const tick = parsePriceUnits("0.1");
  const edges = ladderEdges(parsePriceUnits("100"), parsePriceUnits("100.2"), tick);
  const inside = floorUnits(parsePriceUnits("100.1"), tick);
  const through = floorUnits(parsePriceUnits("100.2"), tick);
  assert.equal(clickKind("Buy", inside, edges.bidLevel, edges.askLevel, false), "limit");
  assert.equal(clickKind("Buy", through, edges.bidLevel, edges.askLevel, false), "market");
  assert.equal(clickKind("Buy", through, edges.bidLevel, edges.askLevel, true), "stop");
  assert.equal(clickKind("Sell", inside, edges.bidLevel, edges.askLevel, false), "limit");
  assert.equal(clickKind("Sell", edges.bidLevel, edges.bidLevel, edges.askLevel, false), "market");
});

test("protection sits outside the spread and flips with the position", () => {
  const bid = 100;
  const ask = 102;
  assert.equal(protectionRole(100, bid, ask, 1), "StopLoss");
  assert.equal(protectionRole(102, bid, ask, 1), "TakeProfit");
  assert.equal(protectionRole(101, bid, ask, 1), null);
  assert.equal(protectionRole(102, bid, ask, -1), "StopLoss");
  assert.equal(protectionRole(100, bid, ask, -1), "TakeProfit");
  assert.equal(protectionRole(100, bid, ask, 0), null);
});

test("terminal dom stays bybit-only and off the website boot path", () => {
  const dir = path.join(root, "js/terminal-dom");
  for (const name of fs.readdirSync(dir)) {
    const source = fs.readFileSync(path.join(dir, name), "utf8");
    assert.doesNotMatch(source, /trade\/bingx|bingx-rest/);
  }
  const boot = fs.readFileSync(path.join(root, "js/terminal-page-boot.js"), "utf8");
  assert.match(boot, /isDesktopTradeMode\(\)/);
  assert.match(boot, /terminal-dom\/mount\.js/);
  const view = fs.readFileSync(path.join(dir, "dom-view.js"), "utf8");
  const mount = fs.readFileSync(path.join(dir, "mount.js"), "utf8");
  assert.doesNotMatch(view, /terminal-dom-vol/);
  assert.match(mount, /getActiveTradeVolumeUsdt/);
  const books = fs.readFileSync(path.join(root, "js/books-page.js"), "utf8");
  const nav = fs.readFileSync(path.join(root, "js/site-header-nav-desktop.js"), "utf8");
  assert.doesNotMatch(books, /trade\/bingx|bingx-rest/);
  assert.match(books, /compact:\s*true/);
  assert.match(books, /mountVolume\(book\)/);
  assert.match(books, /trade-apply-position-volume/);
  assert.match(books, /mountStyleBar:\s*true/);
  assert.match(books, /startTradeStreamBridge/);
  assert.match(books, /mountQwertyKeyInput/);
  assert.match(books, /getTerminalBlueSymbols/);
  assert.match(books, /books-blue-flag/);
  const trade = fs.readFileSync(path.join(dir, "dom-trade.js"), "utf8");
  assert.match(trade, /rememberStop/);
  assert.match(trade, /upsertTradePositionInCache/);
  assert.match(view, /books-volume-slot/);
  assert.match(view, /onChartLevelMove/);
  assert.match(mount, /moveTerminalChartLevel/);
  assert.match(books, /moveChartLevelOnTools/);
  assert.match(nav, /WEB_HEADER_NAV_ITEMS\[1\],\s*BOOKS_NAV_ITEM/);
});

test("book drag snaps to the row boundary of the current scale and writes that price into the same drawing", () => {
  const tick = parsePriceUnits("0.01");
  const step = tick * 5;
  const top = parsePriceUnits("100");
  const rowH = 12;
  const insideRow = rowH * 0.8;
  const units = bookLevelUnits(top, insideRow, rowH, step, tick);
  assert.equal(formatUnits(units, 2), "99.95");
  assert.equal(formatUnits(bookLevelUnits(top, 2, rowH, step, tick), 2), "100.00");

  const onTick = parsePriceUnits("99.99");
  const edge = bookLevelRowIndex(top, onTick, tick) * rowH + 0.5;
  assert.equal(formatUnits(bookLevelUnits(top, edge, rowH, tick, tick), 2), "99.99");

  const midBucket = parsePriceUnits("99.97");
  const boundary = bookLevelRowIndex(top, midBucket, step);
  assert.equal(boundary, 1);
  assert.equal(formatUnits(top - boundary * step, 2), "99.95");

  const line = { id: "line", type: "hline", price: 100.03 };
  const other = { id: "other", type: "hray", price: 90 };
  const drawings = [line, other, { id: "trend", type: "trendline", price: 80 }];
  assert.deepEqual(chartLevelsFromDrawings(drawings, true), []);
  assert.deepEqual(chartLevelsFromDrawings(drawings, false).map((level) => level.id), ["line", "other"]);
  assert.deepEqual(
    chartLevelsFromAlerts([
      { id: "a1", symbol: "BTCUSDT.P", price: 101 },
      { id: "a2", symbol: "ETHUSDT.P", price: 50 },
      { id: "rsi", symbol: "BTCUSDT.P", price: 70, source: "rsi" },
      { id: "bad", symbol: "BTCUSDT.P", price: 0 }
    ], "btcusdt").map((level) => [level.id, level.price, level.locked, level.dash]),
    [["alert:a1", 101, true, true]]
  );

  const price = Number(formatUnits(units, 2));
  const applied = applyChartLevelPrice(drawings, "line", price);
  assert.equal(applied.changed, true);
  assert.equal(applied.shape, line);
  assert.equal(line.price, 99.95);
  assert.equal(other.price, 90);
  assert.equal(drawings.length, 3);
  assert.equal(applyChartLevelPrice(drawings, "line", 99.95).changed, false);
  assert.equal(applyChartLevelPrice(drawings, "trend", 70), null);

  let saved = 0;
  let live = 0;
  let full = 0;
  const tools = {
    getStyleBarDelegate() {
      return {
        getDrawings: () => drawings,
        saveDrawings() {
          saved += 1;
        }
      };
    },
    scheduleDragRedraw() {
      live += 1;
    },
    forceRedraw() {
      full += 1;
    }
  };
  assert.equal(moveChartLevelOnTools(tools, { id: "line", price: 100.04, persist: false }), true);
  assert.equal(line.price, 100.04);
  assert.equal(saved, 0);
  assert.equal(live, 1);
  assert.equal(full, 0);
  assert.equal(moveChartLevelOnTools(tools, { id: "line", price: 100.04, persist: true }), true);
  assert.equal(saved, 1);
  assert.equal(full, 1);
  assert.equal(drawings.length, 3);
  assert.equal(other.price, 90);
});
