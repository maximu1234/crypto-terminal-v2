/**
 * Страница «Стаканы»: несколько компактных стаканов и наш график под каждым.
 * Объём заявки — пресет Терминала этой монеты, не кнопки под стаканом.
 * Таймфрейм графика не меняет минуты панели объёмов свечей.
 */
import { getActiveExchangeId, EXCHANGE_CHANGED_EVENT } from "./exchanges/context.js?v=16fdeacc";
import { getActiveTradeVolumeUsdt } from "./trade/bybit/volume-presets.js?v=7d0ef0d1";
import { createTerminalScreenerChartPane } from "./terminal-screener-chart-pane.js?v=b33c965e";
import { createMarketHub } from "./terminal-dom/market-feed.js?v=76452625";
import { createDomView } from "./terminal-dom/dom-view.js?v=2c268e62";
import { createDomTrade } from "./terminal-dom/dom-trade.js?v=cfda8b1a";
import { normalizeSymbol } from "./terminal-dom/price-math.js?v=40d387cb";

const LAYOUT_KEY = "terminal_books_layout_v1";
const DEFAULTS = [
  ["ASTERUSDT", "5"],
  ["BTCUSDT", "1"],
  ["OGUSDT", "1"],
  ["1000PEPEUSDT", "1"]
];
const TIMEFRAMES = [
  ["1m", "1"],
  ["5m", "5"],
  ["15m", "15"],
  ["1h", "60"],
  ["4h", "240"],
  ["D", "D"],
  ["W", "W"]
];

export function mountBooksPage() {
  const grid = document.getElementById("books-grid");
  const addButton = document.getElementById("books-add");
  const gate = document.getElementById("books-gate");
  const empty = document.getElementById("books-empty");
  if (!grid) return;

  const desktop = !!window.cryptoTerminalDesktop?.isDesktop;
  if (!desktop) {
    showGate("Стаканы открываются в приложении на компьютере.");
    return;
  }

  const hub = createMarketHub();
  const books = [];
  let active = null;
  let vDown = false;
  let cDown = false;
  let bookWeight = 7;
  let chartWeight = 3;
  let timer = 0;
  let saveTimer = 0;
  let savedJson = "";
  let nextId = 1;

  const stored = readLayout();
  if (stored) {
    bookWeight = stored.bookWeight > 0 ? stored.bookWeight : 7;
    chartWeight = stored.chartWeight > 0 ? stored.chartWeight : 3;
  }

  addButton?.addEventListener("click", () => {
    if (!bybit()) return;
    addBook("BTCUSDT", "1", null, 0);
  });
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", releaseMods);
  window.addEventListener(EXCHANGE_CHANGED_EVENT, syncFeed);
  window.addEventListener("resize", () => {
    for (const book of books) book.chart?.syncChartSize?.();
  });
  window.addEventListener("pagehide", saveNow);
  window.addEventListener("trade-cached-orders", bumpAccounts);
  window.addEventListener("trade-open-positions-changed", bumpAccounts);
  window.addEventListener("trade-position-updated", bumpAccounts);

    if (bybit()) {
    const seed = stored ? stored.books : DEFAULTS.map(([symbol, interval]) => ({ symbol, interval }));
    if (!seed.length) layout();
    for (const column of seed) addBook(column.symbol, column.interval, column.look, column.weight);
    if (!stored) saveNow();
  }
  syncFeed();
  timer = window.setInterval(tick, 33);

  function bybit() {
    return getActiveExchangeId() === "bybit";
  }

  function showGate(text) {
    if (!gate) return;
    gate.hidden = false;
    gate.textContent = text;
  }

  function hideGate() {
    if (gate) gate.hidden = true;
  }

  function syncFeed() {
    const show = bybit();
    if (addButton) addButton.disabled = !show;
    if (!show) {
      hub.stop();
      showGate("Стаканы работают с Bybit.");
      return;
    }
    hideGate();
    hub.retainSymbols(symbols());
    hub.setForeground(symbols());
    hub.start();
  }

  function symbols() {
    return [...new Set(books.map((book) => book.symbol).filter(Boolean))];
  }

  function addBook(symbol, interval, look, weight) {
    rememberWeights();
    const book = {
      id: nextId++,
      symbol: normalizeSymbol(symbol) || "BTCUSDT",
      interval: interval || "1",
      weight: weight > 1 ? weight : averageWeight(),
      look: look || null,
      accountKey: "",
      bookCell: document.createElement("div"),
      chartCell: document.createElement("div")
    };
    book.bookCell.className = "books-book";
    book.chartCell.className = "books-chart";
    book.trade = createDomTrade(() => book.symbol);
    book.view = createDomView(book.bookCell, {
      compact: true,
      onClose: () => removeBook(book),
      onActivate: () => setActive(book),
      onCommand: (command) => {
        void book.trade.handle(command, getActiveTradeVolumeUsdt(book.symbol) || 0);
      },
      onLook: scheduleSave,
      frame: () => hub.get(book.symbol).frame
    });
    mountChart(book);
    books.push(book);
    if (!active) setActive(book);
    layout();
    const session = hub.get(book.symbol);
    const kept = book.view.captureLook();
    book.view.attach(session);
    book.view.applyLook(book.look || kept);
    requestAnimationFrame(() => {
      book.chart?.syncChartSize?.();
      book.chart?.load(book.symbol, book.interval);
    });
    syncFeed();
    scheduleSave();
  }

  function mountChart(book) {
    const bar = document.createElement("div");
    bar.className = "books-chart-bar";
    const input = document.createElement("input");
    input.className = "books-symbol";
    input.value = book.symbol;
    input.spellcheck = false;
    input.autocomplete = "off";
    input.setAttribute("aria-label", "Монета");
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      const next = normalizeSymbol(input.value);
      if (!next) return;
      input.value = next;
      if (next === book.symbol) return;
      event.preventDefault();
      retarget(book, next);
    });
    const frames = document.createElement("div");
    frames.className = "books-tfs";
    for (const [label, value] of TIMEFRAMES) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "books-tf";
      button.textContent = label;
      button.classList.toggle("is-current", value === book.interval);
      button.addEventListener("click", () => {
        if (book.interval === value) return;
        book.interval = value;
        markFrames(book);
        book.chart?.load(book.symbol, book.interval);
        scheduleSave();
      });
      frames.append(button);
    }
    bar.append(input, frames);
    const mount = document.createElement("div");
    mount.className = "books-chart-mount";
    book.chartCell.append(bar, mount);
    book.frames = frames;
    book.symbolInput = input;
    book.chart = createTerminalScreenerChartPane({
      mountEl: mount,
      showRsi: false,
      lowerPanes: false,
      viewportMode: "screener",
      historyRequests: 2
    });
  }

  function markFrames(book) {
    for (const button of book.frames?.querySelectorAll(".books-tf") || []) {
      const value = TIMEFRAMES.find(([label]) => label === button.textContent)?.[1];
      button.classList.toggle("is-current", value === book.interval);
    }
  }

  function retarget(book, symbol) {
    const look = book.view.captureLook();
    book.symbol = symbol;
    book.symbolInput.value = symbol;
    book.accountKey = "";
    const session = hub.get(symbol);
    book.view.attach(session);
    book.view.applyLook(look);
    book.chart?.load(symbol, book.interval);
    syncFeed();
    scheduleSave();
  }

  function removeBook(book) {
    const index = books.indexOf(book);
    if (index < 0) return;
    books.splice(index, 1);
    book.chart?.destroy?.();
    book.view.destroy();
    if (active === book) {
      active = books.length ? books[books.length - 1] : null;
      if (active) setActive(active);
      else releaseMods();
    }
    layout();
    syncFeed();
    scheduleSave();
  }

  function setActive(book) {
    active = book;
    for (const item of books) {
      item.view.setStopArmed(vDown && item === book);
      item.view.setProtectArmed(cDown && item === book);
    }
  }

  function layout() {
    const parts = [];
    books.forEach((book, index) => {
      if (index) parts.push("4px");
      parts.push(`${Math.max(1, book.weight)}fr`);
    });
    grid.style.gridTemplateColumns = parts.join(" ") || "1fr";
    grid.style.gridTemplateRows = books.length ? rowTemplate() : "1fr";
    grid.replaceChildren();
    books.forEach((book, index) => {
      const column = index * 2 + 1;
      book.bookCell.style.gridColumn = String(column);
      book.bookCell.style.gridRow = "1";
      book.chartCell.style.gridColumn = String(column);
      book.chartCell.style.gridRow = "3";
      grid.append(book.bookCell, book.chartCell);
      if (index > 0) {
        const split = document.createElement("div");
        split.className = "books-vsplit";
        split.style.gridColumn = String(column - 1);
        split.style.gridRow = "1 / span 3";
        bindVertical(split, books[index - 1], book);
        grid.append(split);
      }
    });
    if (books.length) {
      const split = document.createElement("div");
      split.className = "books-hsplit";
      split.style.gridColumn = "1 / -1";
      split.style.gridRow = "2";
      bindHorizontal(split);
      grid.append(split);
    }
    if (empty) empty.hidden = books.length > 0;
    for (const book of books) book.chart?.syncChartSize?.();
  }

  function rowTemplate() {
    return `minmax(120px, ${bookWeight}fr) 4px minmax(64px, ${chartWeight}fr)`;
  }

  function rememberWeights() {
    for (const book of books) {
      const width = book.bookCell.getBoundingClientRect().width;
      if (width > 1) book.weight = width;
    }
  }

  function averageWeight() {
    const known = books.map((book) => book.weight).filter((weight) => weight > 1);
    if (!known.length) return 1;
    return known.reduce((sum, weight) => sum + weight, 0) / known.length;
  }

  function applyColumns() {
    const parts = [];
    books.forEach((book, index) => {
      if (index) parts.push("4px");
      parts.push(`${Math.max(1, book.weight)}fr`);
    });
    grid.style.gridTemplateColumns = parts.join(" ") || "1fr";
  }

  function bindVertical(split, left, right) {
    split.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      rememberWeights();
      const startX = event.clientX;
      const leftWidth = left.bookCell.getBoundingClientRect().width;
      const rightWidth = right.bookCell.getBoundingClientRect().width;
      const move = (ev) => {
        const sum = leftWidth + rightWidth;
        const nextLeft = clamp(leftWidth + ev.clientX - startX, 120, sum - 120);
        left.weight = nextLeft;
        right.weight = sum - nextLeft;
        applyColumns();
      };
      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        scheduleSave();
      };
      split.setPointerCapture?.(event.pointerId);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      event.preventDefault();
    });
  }

  function bindHorizontal(split) {
    split.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      const startY = event.clientY;
      const startBook = bookWeight;
      const startChart = chartWeight;
      const total = startBook + startChart;
      const height = Math.max(1, grid.getBoundingClientRect().height - 4);
      const move = (ev) => {
        const nextBookPx = clamp(height * startBook / total + ev.clientY - startY, 120, height - 64);
        bookWeight = nextBookPx;
        chartWeight = height - nextBookPx;
        grid.style.gridTemplateRows = rowTemplate();
        for (const book of books) book.chart?.syncChartSize?.();
      };
      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        scheduleSave();
      };
      split.setPointerCapture?.(event.pointerId);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      event.preventDefault();
    });
  }

  function tick() {
    if (!bybit()) return;
    for (const book of books) {
      const account = book.trade.readAccount();
      const key = accountSignature(account);
      if (key !== book.accountKey) {
        book.accountKey = key;
        hub.setAccount(book.symbol, account);
      }
      book.view.pulse();
    }
  }

  function bumpAccounts() {
    for (const book of books) book.accountKey = "";
  }

  function onKeyDown(event) {
    if (!active || !bybit()) return;
    if (typing(event) || event.metaKey || event.ctrlKey || event.altKey) return;
    const frame = hub.get(active.symbol).frame;
    if (!frame?.bookReady) {
      if (event.code === "KeyV" || event.code === "KeyC") {
        event.preventDefault();
        event.stopPropagation();
      }
      return;
    }
    if (event.code === "KeyV") {
      vDown = true;
      setActive(active);
      swallow(event);
      return;
    }
    if (event.code === "KeyC") {
      cDown = true;
      setActive(active);
      swallow(event);
      return;
    }
    if (event.repeat) {
      if (event.code === "KeyT" || event.code === "KeyY" || event.code === "Space") swallow(event);
      return;
    }
    if (event.code === "KeyT" || event.code === "KeyY") {
      void active.trade.handle({
        type: "market",
        side: event.code === "KeyT" ? "Buy" : "Sell"
      }, getActiveTradeVolumeUsdt(active.symbol) || 0);
      swallow(event);
      return;
    }
    if (event.code === "Space") {
      void active.trade.handle({ type: "close" }, 0);
      swallow(event);
    }
  }

  function onKeyUp(event) {
    if (event.code === "KeyV") {
      vDown = false;
      for (const book of books) book.view.setStopArmed(false);
    }
    if (event.code === "KeyC") {
      cDown = false;
      for (const book of books) book.view.setProtectArmed(false);
    }
  }

  function releaseMods() {
    vDown = false;
    cDown = false;
    for (const book of books) {
      book.view.setStopArmed(false);
      book.view.setProtectArmed(false);
    }
  }

  function scheduleSave() {
    window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(saveNow, 2000);
  }

  function saveNow() {
    const payload = {
      books: books.map((book) => ({
        symbol: book.symbol,
        interval: book.interval,
        weight: book.weight,
        look: book.view.captureLook()
      })),
      bookWeight,
      chartWeight
    };
    const json = JSON.stringify(payload);
    if (json === savedJson) return;
    savedJson = json;
    try {
      localStorage.setItem(LAYOUT_KEY, json);
    } catch {
      /* ignore */
    }
  }

  function readLayout() {
    try {
      const raw = localStorage.getItem(LAYOUT_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.books)) return null;
      return data;
    } catch {
      return null;
    }
  }
}

function accountSignature(account) {
  const orders = (account.orders || [])
    .map((order) => `${order.id}:${order.units}:${order.qty}:${order.role}`)
    .join("|");
  return `${account.positionQty}:${account.averageUnits}:${orders}`;
}

function typing(event) {
  const target = event.target;
  if (!target) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function swallow(event) {
  event.preventDefault();
  event.stopPropagation();
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
