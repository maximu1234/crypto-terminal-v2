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
  assert.match(nav, /WEB_HEADER_NAV_ITEMS\[1\],\s*BOOKS_NAV_ITEM/);
});
