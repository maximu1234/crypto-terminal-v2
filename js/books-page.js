/**
 * Страница «Стаканы»: несколько компактных стаканов и наш график под каждым.
 * Объём заявки — пресет Терминала этой монеты, не кнопки под стаканом.
 * Таймфрейм графика не меняет минуты панели объёмов свечей.
 */
import { getActiveExchangeId, EXCHANGE_CHANGED_EVENT } from "./exchanges/context.js?v=16fdeacc";
import {
  getActiveTradeVolumeUsdt,
  getVolumeStateForSymbol,
  saveVolumeStateForSymbol
} from "./trade/bybit/volume-presets.js?v=3784b66c";
import { createTerminalScreenerChartPane } from "./terminal-screener-chart-pane.js?v=455a4783";
import { createMarketHub } from "./terminal-dom/market-feed.js?v=4b507474";
import { startTradeStreamBridge } from "./trade/bybit/stream-bridge.js?v=69c1b745";
import { createDomView } from "./terminal-dom/dom-view.js?v=b5c1b048";
import { createDomTrade } from "./terminal-dom/dom-trade.js?v=b6499257";
import { normalizeSymbol } from "./terminal-dom/price-math.js?v=a12a175e";
import { initWidgetDrawings } from "./chart-widget-host.js?v=0915fcbd";
import { mountCellTradeLines } from "./terminal/terminal-cell-trade-lines.js?v=8866c191";
import { loadTradeExchangeModules } from "./trade/module-router.js?v=a7c3ab57";
import { chartLevelsFromDrawings, moveChartLevelOnTools, withAlertLevels } from "./terminal-dom/chart-levels.js?v=f560c18a";
import { mountQwertyKeyInput } from "./qwerty-key-input.js?v=7ac067d9";
import { getTerminalBlueSymbols } from "./favorites.js?v=d5f9b002";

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
const DRAW_TOOLS = [
  ["trendline", "Трендовая"],
  ["hline", "Горизонтальная"],
  ["channel", "Канал"],
  ["fib", "Фибоначчи"],
  ["long", "Лонг"],
  ["short", "Шорт"]
];

export function mountBooksPage() {
  const grid = document.getElementById("books-grid");
  const addButton = document.getElementById("books-add");
  const gate = document.getElementById("books-gate");
  const empty = document.getElementById("books-empty");
  if (!grid) return;

  const desktop = !!window.cryptoTerminalDesktop?.isDesktop;
  document.body.classList.add("trade-page");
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
  let placing = false;
  let drawTool = "cursor";
  let applyingDrawTool = false;
  let menuState = null;
  let volumeMenu = null;

  const stored = readLayout();
  if (stored) {
    bookWeight = stored.bookWeight > 0 ? stored.bookWeight : 7;
    chartWeight = stored.chartWeight > 0 ? stored.chartWeight : 3;
  }

  addButton?.addEventListener("click", () => {
    if (!bybit()) return;
    addBook("BTCUSDT", "1", null);
  });
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  window.addEventListener("blur", releaseMods);
  window.addEventListener(EXCHANGE_CHANGED_EVENT, syncFeed);
  window.addEventListener("price-alerts-changed", () => {
    for (const book of books) syncChartLevels(book);
  });
  window.addEventListener("resize", () => applyChartScale());
  window.addEventListener("pagehide", saveNow);
  window.addEventListener("trade-apply-position-volume", (event) => {
    refreshVolumes(normalizeSymbol(event.detail?.symbol));
  });
  window.addEventListener("trade-volume-change", () => refreshVolumes(""));
  window.addEventListener("trade-cached-orders", bumpAccounts);
  window.addEventListener("trade-open-positions-changed", bumpAccounts);
  window.addEventListener("trade-position-updated", bumpAccounts);

  const tradeModulesReady = (
    bybit() ? loadTradeExchangeModules("bybit") : Promise.resolve()
  ).catch((err) => {
    console.warn("Books trade modules:", err);
  });

  if (bybit()) {
    void startTradeStreamBridge();
    const seed = stored ? stored.books : DEFAULTS.map(([symbol, interval]) => ({ symbol, interval }));
    placing = true;
    for (const column of seed) addBook(column.symbol, column.interval, column.look);
    placing = false;
    layout();
    for (const book of books) openBook(book);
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

  function addBook(symbol, interval, look) {
    const book = {
      id: nextId++,
      symbol: normalizeSymbol(symbol) || "BTCUSDT",
      interval: interval || "1",
      weight: 1,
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
      onChartLevelMove: (move) => {
        moveChartLevelOnTools(book.drawingTools, move);
      },
      frame: () => hub.get(book.symbol).frame
    });
    mountChart(book);
    mountVolume(book);
    books.push(book);
    if (!active) setActive(book);
    if (placing) return;
    layout();
    openBook(book);
    syncFeed();
    scheduleSave();
  }

  function openBook(book) {
    const session = hub.get(book.symbol);
    const kept = book.view.captureLook();
    book.view.attach(session);
    book.view.applyLook(book.look || kept);
    void tradeModulesReady.then(() => showBookChart(book, book.symbol));
  }

  function showBookChart(book, symbol) {
    if (!books.includes(book) || book.symbol !== symbol) return;
    applyChartScale();
    const loaded = book.chart?.load(symbol, book.interval);
    whenChartReady(book, () => {
      if (!books.includes(book) || book.symbol !== symbol) return;
      applyChartScale();
      attachChartChrome(book);
      const arm = () => {
        if (books.includes(book) && book.symbol === symbol) armBookLines(book);
      };
      void Promise.resolve(loaded).then((applied) => {
        if (!books.includes(book) || book.symbol !== symbol) return;
        if (applied) {
          arm();
          return;
        }
        void Promise.resolve(book.chart?.load(symbol, book.interval)).then(() => arm());
      });
    });
  }

  function armBookLines(book) {
    if (!book.disposeLines || !books.includes(book)) return;
    book.disposeLines.arm?.(book.symbol);
    syncBookChartSurfaces();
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
    mountQwertyKeyInput(input, {
      onInput() {
        const upper = input.value.toUpperCase();
        if (upper === input.value) return;
        const pos = input.selectionStart ?? upper.length;
        input.value = upper;
        input.setSelectionRange(pos, pos);
      }
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      const next = normalizeSymbol(input.value);
      if (!next) return;
      input.value = next;
      if (next === book.symbol) return;
      event.preventDefault();
      retarget(book, next);
    });
    const blue = document.createElement("button");
    blue.type = "button";
    blue.className = "books-blue-flag";
    blue.title = "Монеты с синим флагом";
    blue.setAttribute("aria-label", "Монеты с синим флагом");
    blue.addEventListener("click", (event) => {
      event.stopPropagation();
      setActive(book);
      const symbols = getTerminalBlueSymbols();
      const items = symbols.length
        ? symbols.map((symbol) => ({
          id: symbol,
          label: symbol,
          current: symbol === book.symbol
        }))
        : [{ id: "", label: "Нет синих флагов", current: false }];
      toggleMenu(blue, items, (item) => {
        if (!item.id || item.id === book.symbol) return;
        retarget(book, item.id);
      });
    });
    const tools = document.createElement("div");
    tools.className = "books-chart-tools";
    const tfButton = document.createElement("button");
    tfButton.type = "button";
    tfButton.className = "books-menu-btn";
    tfButton.title = "Таймфрейм";
    tfButton.textContent = timeframeLabel(book.interval);
    tfButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleMenu(tfButton, TIMEFRAMES.map(([label, value]) => ({
        id: value,
        label,
        current: value === book.interval
      })), (item) => {
        if (book.interval === item.id) return;
        book.interval = item.id;
        tfButton.textContent = item.label;
        book.chart?.load(book.symbol, book.interval);
        scheduleSave();
      });
    });
    const drawButton = document.createElement("button");
    drawButton.type = "button";
    drawButton.className = "books-menu-btn books-draw-btn";
    drawButton.title = "Рисование";
    drawButton.setAttribute("aria-label", "Рисование");
    drawButton.innerHTML = DRAW_ICON;
    drawButton.addEventListener("click", (event) => {
      event.stopPropagation();
      setActive(book);
      toggleMenu(drawButton, DRAW_TOOLS.map(([id, label]) => ({
        id,
        label,
        current: active === book && drawTool === id
      })), (item) => pickDrawTool(book, item.id));
    });
    tools.append(tfButton, drawButton);
    bar.append(input, blue, tools);
    const mount = document.createElement("div");
    mount.className = "books-chart-mount";
    book.chartCell.append(bar, mount);
    book.tfButton = tfButton;
    book.drawButton = drawButton;
    book.symbolInput = input;
    book.chartMount = mount;
    book.chartCell.addEventListener("pointerenter", () => setActive(book));
    book.chart = createTerminalScreenerChartPane({
      mountEl: mount,
      showRsi: false,
      lowerPanes: false,
      viewportMode: "screener",
      historyRequests: 2
    });
  }

  function whenChartReady(book, done) {
    book.chartReadyWatch?.disconnect?.();
    let settled = false;
    const finish = () => {
      if (settled || !books.includes(book)) return;
      if (!(book.chart?.chart && book.chart?.series)) return;
      settled = true;
      book.chartReadyWatch?.disconnect?.();
      book.chartReadyWatch = null;
      done();
    };
    const observer = new ResizeObserver(finish);
    book.chartReadyWatch = observer;
    if (book.chartMount) observer.observe(book.chartMount);
    let frames = 0;
    const poll = () => {
      if (settled || !books.includes(book)) return;
      finish();
      if (settled || frames++ > 180) return;
      requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  }

  function attachChartChrome(book) {
    if (book.chromeReady || !book.chart?.chart || !book.chart?.series) return;
    book.chromeReady = true;
    const chartEl = book.chart.getChartEl?.();
    if (book.chartMount && !book.chartMount.querySelector(".draw-style-float")) {
      book.chartMount.insertAdjacentHTML("beforeend", POSITION_BAR_HTML);
    }
    book.disposeLines = mountCellTradeLines({
      chartEl,
      series: book.chart.series,
      chart: book.chart.chart,
      getSymbol: () => book.symbol,
      getMarkPrice: () => {
        const rows = book.chart?.getCandles?.() || [];
        return Number(rows.at(-1)?.close) || 0;
      }
    });
    book.drawingTools = initWidgetDrawings({
      chart: book.chart.chart,
      series: book.chart.series,
      wrapEl: chartEl,
      uiRoot: book.chartMount || chartEl,
      toolsRoot: chartEl,
      getSymbol: () => book.symbol,
      getTf: () => book.interval,
      getCandles: () => book.chart?.getCandles?.() || [],
      isActive: () => active === book,
      bindToolbar: false,
      mountStyleBar: true,
      barPosKey: `draw_bar_books_${book.id}`,
      drawPriceAlerts: true
    });
    compactBooksPositionBars();
    book.drawingTools?.addAfterRedrawListener?.(() => {
      syncDrawToolWithEngine();
      syncChartLevels(book);
    });
    if (active === book && drawTool !== "cursor" && book.drawingTools?.getTool?.() !== drawTool) {
      applyingDrawTool = true;
      try {
        book.drawingTools?.setTool?.(drawTool);
      } finally {
        applyingDrawTool = false;
      }
    }
    syncChartLevels(book);
    armBookLines(book);
  }

  function timeframeLabel(interval) {
    return TIMEFRAMES.find(([, value]) => value === interval)?.[0] || interval || "1m";
  }

  function pickDrawTool(book, tool) {
    applyingDrawTool = true;
    try {
      drawTool = drawTool === tool ? "cursor" : tool;
      for (const item of books) {
        if (item !== book) item.drawingTools?.setTool?.("cursor");
      }
      book.drawingTools?.pickDrawTool?.(drawTool);
    } finally {
      applyingDrawTool = false;
    }
    paintDrawButtons();
  }

  function paintDrawButtons() {
    for (const item of books) {
      item.drawButton?.classList.toggle("is-current", item === active && drawTool !== "cursor");
    }
  }

  // После фигуры или отмены движок сам ставит cursor. Страничный drawTool
  // сбрасываем сразу, иначе следующий setActive снова вооружает инструмент.
  function syncDrawToolWithEngine() {
    if (applyingDrawTool || drawTool === "cursor") return;
    if (active && !active.drawingTools) return;
    if (books.some((item) => item.drawingTools?.getTool?.() === drawTool)) return;
    drawTool = "cursor";
    paintDrawButtons();
  }

  function carryDrawTool(previous, book) {
    if (drawTool === "cursor") return;
    const engine = previous?.drawingTools || book?.drawingTools;
    const engineTool = engine?.getTool?.();
    if (engine && engineTool !== drawTool) {
      drawTool = "cursor";
      return;
    }
    if (!previous || previous === book || engineTool !== drawTool) return;
    applyingDrawTool = true;
    try {
      previous.drawingTools?.setTool?.("cursor");
      if (book?.drawingTools && book.drawingTools.getTool?.() !== drawTool) {
        book.drawingTools.setTool(drawTool);
      }
    } finally {
      applyingDrawTool = false;
    }
  }

  function toggleMenu(anchor, items, onPick) {
    if (menuState?.anchor === anchor) {
      closeMenu();
      return;
    }
    closeMenu();
    closeVolumeMenu();
    const menu = document.createElement("div");
    menu.className = "books-menu";
    for (const item of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.classList.toggle("is-current", item.current);
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        onPick(item);
        closeMenu();
      });
      menu.append(button);
    }
    document.body.append(menu);
    const rect = anchor.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    let top = rect.bottom + 4;
    if (top + box.height > window.innerHeight - 8) top = Math.max(8, rect.top - box.height - 4);
    const left = Math.max(8, Math.min(rect.right - box.width, window.innerWidth - box.width - 8));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    anchor.classList.add("is-open");
    const onPointer = (event) => {
      if (menu.contains(event.target) || anchor.contains(event.target)) return;
      closeMenu();
    };
    const onKey = (event) => {
      if (event.key === "Escape") closeMenu();
    };
    setTimeout(() => {
      document.addEventListener("pointerdown", onPointer, true);
      document.addEventListener("keydown", onKey, true);
    }, 0);
    menuState = { menu, anchor, onPointer, onKey };
  }

  function closeMenu() {
    if (!menuState) return;
    document.removeEventListener("pointerdown", menuState.onPointer, true);
    document.removeEventListener("keydown", menuState.onKey, true);
    menuState.anchor.classList.remove("is-open");
    menuState.menu.remove();
    menuState = null;
  }

  function mountVolume(book) {
    const slot = book.view.volumeSlot;
    if (!slot) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "books-volume-btn";
    button.title = "Объём";
    button.setAttribute("aria-label", "Объём");
    button.innerHTML = `<span class="books-volume-grid"></span>`;
    const value = document.createElement("span");
    value.className = "books-volume-value";
    slot.append(button, value);
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      setActive(book);
      toggleVolumeMenu(book, button);
    });
    book.volumeValue = value;
    book.volumeButton = button;
    book.refreshVolume = () => paintVolume(book);
    paintVolume(book);
  }

  function paintVolume(book) {
    const state = getVolumeStateForSymbol(book.symbol);
    const amount = state.slots?.[state.activeIndex] ?? 0;
    if (book.volumeValue) book.volumeValue.textContent = formatVolume(amount);
    if (volumeMenu?.book === book) paintVolumeRows(volumeMenu.menu, book, state);
  }

  function refreshVolumes(symbol) {
    for (const book of books) {
      if (symbol && book.symbol !== symbol) continue;
      book.refreshVolume?.();
    }
  }

  function toggleVolumeMenu(book, anchor) {
    if (volumeMenu?.book === book) {
      closeVolumeMenu();
      return;
    }
    closeMenu();
    closeVolumeMenu();
    const menu = document.createElement("div");
    menu.className = "books-volume-menu";
    document.body.append(menu);
    const state = getVolumeStateForSymbol(book.symbol);
    paintVolumeRows(menu, book, state);
    const rect = anchor.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    let top = rect.bottom + 4;
    if (top + box.height > window.innerHeight - 8) top = Math.max(8, rect.top - box.height - 4);
    const left = Math.max(8, Math.min(rect.right - box.width, window.innerWidth - box.width - 8));
    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
    anchor.classList.add("is-open");
    anchor.setAttribute("aria-expanded", "true");
    const onPointer = (event) => {
      if (menu.contains(event.target) || anchor.contains(event.target)) return;
      closeVolumeMenu();
    };
    const onKey = (event) => {
      if (event.key === "Escape") closeVolumeMenu();
    };
    setTimeout(() => {
      document.addEventListener("pointerdown", onPointer, true);
      document.addEventListener("keydown", onKey, true);
    }, 0);
    volumeMenu = { menu, anchor, book, onPointer, onKey };
  }

  function paintVolumeRows(menu, book, state) {
    menu.replaceChildren();
    const slots = state.slots || [];
    for (let index = 0; index < slots.length; index += 1) {
      const row = document.createElement("label");
      row.className = "books-volume-row";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `books-vol-${book.id}`;
      radio.checked = index === state.activeIndex;
      const field = document.createElement("input");
      field.type = "number";
      field.min = "0";
      field.step = "any";
      field.inputMode = "decimal";
      field.value = String(slots[index] ?? 0);
      field.setAttribute("aria-label", `Объём ${index + 1}`);
      const commit = (makeActive) => {
        const next = getVolumeStateForSymbol(book.symbol);
        const parsed = Number(String(field.value).replace(",", "."));
        next.slots[index] = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
        if (makeActive) next.activeIndex = index;
        saveVolumeStateForSymbol(book.symbol, next);
        refreshVolumes(book.symbol);
      };
      radio.addEventListener("change", () => commit(true));
      field.addEventListener("change", () => commit(true));
      field.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key === "Enter") {
          event.preventDefault();
          commit(true);
        }
      });
      const mark = document.createElement("span");
      mark.textContent = "$";
      row.append(radio, field, mark);
      menu.append(row);
    }
  }

  function commitVolumeMenu() {
    if (!volumeMenu) return;
    const book = volumeMenu.book;
    const next = getVolumeStateForSymbol(book.symbol);
    const rows = volumeMenu.menu.querySelectorAll(".books-volume-row");
    rows.forEach((row, index) => {
      const field = row.querySelector('input[type="number"]');
      const radio = row.querySelector('input[type="radio"]');
      if (!field) return;
      const parsed = Number(String(field.value).replace(",", "."));
      next.slots[index] = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      if (radio?.checked) next.activeIndex = index;
    });
    saveVolumeStateForSymbol(book.symbol, next);
    refreshVolumes(book.symbol);
  }

  function closeVolumeMenu() {
    if (!volumeMenu) return;
    commitVolumeMenu();
    document.removeEventListener("pointerdown", volumeMenu.onPointer, true);
    document.removeEventListener("keydown", volumeMenu.onKey, true);
    volumeMenu.anchor.classList.remove("is-open");
    volumeMenu.anchor.setAttribute("aria-expanded", "false");
    volumeMenu.menu.remove();
    volumeMenu = null;
  }

  function retarget(book, symbol) {
    const look = book.view.captureLook();
    delete look.scale;
    delete look.scaleSet;
    book.symbol = symbol;
    book.symbolInput.value = symbol;
    book.accountKey = "";
    const session = hub.get(symbol);
    book.view.attach(session);
    book.view.applyLook(look);
    book.drawingTools?.onSymbolChange?.();
    book.refreshVolume?.();
    syncChartLevels(book);
    void tradeModulesReady.then(() => showBookChart(book, symbol));
    syncFeed();
    scheduleSave();
  }

  function removeBook(book) {
    const index = books.indexOf(book);
    if (index < 0) return;
    books.splice(index, 1);
    if (menuState?.anchor === book.tfButton || menuState?.anchor === book.drawButton) closeMenu();
    if (volumeMenu?.book === book) closeVolumeMenu();
    book.chartReadyWatch?.disconnect?.();
    book.chartReadyWatch = null;
    book.disposeLines?.();
    book.drawingTools?.destroy?.();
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
    const previous = active;
    active = book;
    carryDrawTool(previous, book);
    paintDrawButtons();
    for (const item of books) {
      item.view.setStopArmed(vDown && item === book);
      item.view.setProtectArmed(cDown && item === book);
    }
  }

  function layout() {
    const parts = [];
    books.forEach((book, index) => {
      if (index) parts.push("4px");
      parts.push("1fr");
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
    applyChartScale();
  }

  function booksAxisPx(count) {
    const n = Math.max(2, count);
    if (n <= 3) return 11;
    if (n <= 6) return 10;
    return 9;
  }

  function booksTimePx(count) {
    const n = Math.max(2, count);
    if (n <= 3) return 22;
    if (n <= 6) return 18;
    return 16;
  }

  function booksDensity(count) {
    const n = Math.max(2, count);
    if (n <= 3) return "2";
    if (n <= 6) return "4";
    return "9";
  }

  function stableAxisWidth(labelPx) {
    const canvas = stableAxisWidth.canvas || (stableAxisWidth.canvas = document.createElement("canvas"));
    const ctx = canvas.getContext("2d");
    ctx.font = `${labelPx}px -apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif`;
    let labelW = 0;
    for (const sample of ["100,000.00", "1,234.5678", "0.00001234"]) {
      labelW = Math.max(labelW, ctx.measureText(sample).width);
    }
    return Math.max(56, Math.min(120, Math.ceil(labelW) + 18));
  }

  function applyChartScale() {
    const count = Math.max(1, books.length);
    const px = booksAxisPx(count);
    const width = Math.round(stableAxisWidth(px) * 0.81);
    document.body.dataset.booksDensity = booksDensity(count);
    document.body.style.setProperty("--books-time-h", `${booksTimePx(count)}px`);
    for (const book of books) {
      const chart = book.chart?.chart;
      chart?.setAxisLabelPx?.(px);
      chart?.setAxisWidth?.(width);
      chart?.setAxisFitText?.(true);
    }
    syncBookChartSurfaces();
  }

  let chartSurfaceFrame = 0;

  function syncBookChartSurfaces() {
    for (const book of books) {
      book.chart?.syncChartSize?.();
      book.drawingTools?.resize?.();
      book.drawingTools?.forceRedraw?.();
    }
  }

  function syncBookChartSurfacesSoon() {
    if (chartSurfaceFrame) return;
    chartSurfaceFrame = requestAnimationFrame(() => {
      chartSurfaceFrame = 0;
      syncBookChartSurfaces();
    });
  }

  function settleBookChartSurfaces() {
    if (chartSurfaceFrame) {
      cancelAnimationFrame(chartSurfaceFrame);
      chartSurfaceFrame = 0;
    }
    syncBookChartSurfaces();
    requestAnimationFrame(() => {
      syncBookChartSurfaces();
      requestAnimationFrame(syncBookChartSurfaces);
    });
  }

  function chartLevelsOf(book) {
    return withAlertLevels(
      chartLevelsFromDrawings(
        book.drawingTools?.getStyleBarDelegate?.().getDrawings?.(),
        book.drawingTools?.getDrawingsHidden?.()
      ),
      book.symbol
    );
  }

  function syncChartLevels(book) {
    const next = chartLevelsOf(book);
    const key = JSON.stringify(next);
    if (key === book.levelKey) return;
    book.levelKey = key;
    book.view.setChartLevels(next);
  }

  function rowTemplate() {
    return `minmax(120px, ${bookWeight}fr) 4px minmax(64px, ${chartWeight}fr)`;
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
        syncBookChartSurfacesSoon();
      };
      const end = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        settleBookChartSurfaces();
        scheduleSave();
      };
      split.setPointerCapture?.(event.pointerId);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
      event.preventDefault();
    });
  }

  function tick() {
    if (!bybit()) return;
    syncDrawToolWithEngine();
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
    for (const book of books) {
      book.trade?.bump?.();
      book.accountKey = "";
    }
  }

  function onKeyDown(event) {
    if (event.key === "Escape") setTimeout(syncDrawToolWithEngine, 0);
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
      version: 2,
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
      if (data.version !== 2) {
        for (const book of data.books) book.weight = 1;
      }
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

const DRAW_ICON = `<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M2.5 11.5 11 3l2 2-8.5 8.5H2.5v-2z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.6 4.4 11.6 6.4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`;

const POSITION_BAR_HTML = `
<div class="draw-style-float hidden">
<form class="draw-position-risk hidden" action="#" title="Сумма риска при срабатывании стопа">
<span class="draw-position-risk-label" title="Стоп-лосс, $">$</span>
<input type="number" class="draw-position-risk-input" min="0" step="any" inputmode="decimal" enterkeyhint="go" autocomplete="off"/>
</form>
<button type="button" class="float-color-btn draw-color-btn" title="Цвет"><span class="color-stripe draw-color-stripe"></span></button>
<button type="button" class="float-width-btn draw-width-btn" title="Толщина"><span class="width-line-preview draw-width-preview"></span><span class="draw-width-label">1px</span></button>
<button type="button" class="float-delete draw-delete-one-btn" title="Удалить">×</button>
</div>
<div class="draw-popover draw-color-popover hidden"></div>
<div class="draw-popover draw-width-popover hidden">
<button type="button" class="width-option active" data-width="1"><span>1</span></button>
<button type="button" class="width-option" data-width="2"><span>2</span></button>
<button type="button" class="width-option" data-width="3"><span>3</span></button>
<button type="button" class="width-option" data-width="4"><span>4</span></button>
</div>`;

function compactBooksPositionBars() {
  for (const bar of document.querySelectorAll(".draw-style-float")) {
    if (bar.dataset.booksCompact === "1") continue;
    bar.dataset.booksCompact = "1";
    const apply = bar.querySelector(".draw-position-risk-apply:not(.draw-position-risk-apply--stops)");
    const stops = bar.querySelector(".draw-position-risk-apply--stops");
    if (apply) {
      apply.textContent = "OK";
      apply.title = "Применить объём к этому стакану";
    }
    if (stops) {
      stops.textContent = "SL";
      stops.title = "Объём, стоп и тейк на следующее открытие";
    }
  }
}

function formatVolume(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return "0";
  if (Number.isInteger(n) || n >= 100) return String(Math.round(n));
  return String(Math.round(n * 100) / 100);
}
