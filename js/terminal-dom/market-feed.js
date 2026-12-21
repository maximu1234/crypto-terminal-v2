/**
 * Публичная лента Bybit linear для одного стакана.
 * Сокет не рисует. Кадр публикуется около 30 раз в секунду.
 * Заявки и позиция приходят снаружи: бумажного исполнения здесь нет.
 */
import {
  parsePriceUnits
} from "./price-math.js?v=a12a175e";

import {
  BYBIT_API_BASES,
  getBybitApiBase,
  getBybitWsUrl,
  rotateBybitApiBase,
  rotateBybitWsEndpoint
} from "../bybit-fetch.js?v=05561226";

function desktopDepthApi() {
  const api = window.cryptoTerminalDesktop?.bybitDepthWs;
  if (!api || typeof api.onPush !== "function") return null;
  if (typeof api.setSymbols !== "function" && typeof api.setSymbol !== "function") return null;
  return api;
}

export function createMarketHub() {
  const engines = new Map();
  const foreground = new Set();
  let generation = 0;
  let sequence = 0;
  const rejectedSymbols = new Set();
  const retriedSymbols = new Set();
  let stopped = true;
  let socket = null;
  let desktopDepthUnsub = null;
  let publishTimer = 0;
  let snapshotTimer = 0;
  let pingTimer = 0;
  let connectPromise = null;
  let depthResyncAt = 0;
  let browserResyncAt = 0;
  let depthHold = false;
  const status = { text: "старт" };

  function normalize(symbol) {
    return String(symbol || "").replace(/[\s/]/g, "").replace(/\.P$/i, "").toUpperCase();
  }

  function getEngine(symbol) {
    const name = normalize(symbol);
    let engine = engines.get(name);
    if (!engine) {
      engine = createEngine(name);
      engines.set(name, engine);
    }
    if (rejectedSymbols.has(name)) engine.markMissing();
    return engine;
  }

  function get(symbol) {
    return getEngine(symbol).session;
  }

  function retainSymbols(symbols) {
    const keep = new Set(
      (symbols || []).map(normalize).filter((symbol) => symbol.length > 0)
    );
    for (const symbol of [...engines.keys()]) {
      if (!keep.has(symbol)) engines.delete(symbol);
    }
  }

  function setForeground(symbols) {
    const next = [];
    for (const symbol of symbols || []) {
      const name = normalize(symbol);
      if (name) next.push(name);
    }
    let revived = false;
    for (const symbol of next) {
      if (!rejectedSymbols.delete(symbol)) continue;
      engines.get(symbol)?.clearMissing();
      revived = true;
    }
    const same = next.length === foreground.size && next.every((symbol) => foreground.has(symbol));
    if (same && !revived) return;
    foreground.clear();
    for (const symbol of next) {
      foreground.add(symbol);
      getEngine(symbol);
    }
    generation += 1;
    socket?.close();
    syncDesktopDepth();
  }

  function setAccount(symbol, account) {
    const engine = engines.get(normalize(symbol));
    if (!engine) return;
    engine.account = account;
    engine.dirty = true;
  }

  function start() {
    if (!stopped) return;
    stopped = false;
    status.text = "подключение";
    publishTimer = setInterval(publish, 33);
    snapshotTimer = setInterval(() => {
      void loadDue();
    }, 400);
    void loop();
  }

  function stop() {
    stopped = true;
    generation += 1;
    clearInterval(publishTimer);
    clearInterval(snapshotTimer);
    clearInterval(pingTimer);
    publishTimer = 0;
    snapshotTimer = 0;
    pingTimer = 0;
    socket?.close();
    socket = null;
    syncDesktopDepth();
  }

  async function loop() {
    while (!stopped) {
      const gen = generation;
      try {
        await delay(120);
        if (stopped || generation !== gen) continue;
        status.text = "подключение";
        syncDesktopDepth();
        await connect(gen);
      } catch (error) {
        if (stopped) break;
        status.text = "повтор соединения";
        console.warn("[terminal-dom]", error?.message || error);
        await delay(1200);
      }
    }
  }

  function buildTopics() {
    const topics = [];
    for (const engine of engines.values()) {
      const symbol = engine.session.symbol;
      if (!foreground.has(symbol) || rejectedSymbols.has(symbol)) continue;
      if (!desktopDepthApi()) topics.push(`orderbook.1000.${symbol}`);
      topics.push(`publicTrade.${symbol}`);
      topics.push(`tickers.${symbol}`);
    }
    topics.sort();
    return topics;
  }

  function bindDesktopDepth() {
    const api = desktopDepthApi();
    if (!api || desktopDepthUnsub) return;
    desktopDepthUnsub = api.onPush((payload) => {
      if (payload?.raw) {
        handleMessage(JSON.stringify(payload.raw));
        return;
      }
      const topic = payload?.topic;
      const messages = Array.isArray(payload?.messages) ? payload.messages : [];
      if (!topic) return;
      for (const row of messages) {
        handleMessage(JSON.stringify({
          topic,
          type: row?.type === "snapshot" ? "snapshot" : "delta",
          data: row?.data
        }));
      }
    }) || (() => {});
  }

  function syncDesktopDepth() {
    const api = desktopDepthApi();
    if (!api || depthHold) return;
    bindDesktopDepth();
    const symbols = stopped ? [] : [...foreground];
    if (typeof api.setSymbols === "function") {
      void api.setSymbols(symbols);
      return;
    }
    void api.setSymbol(symbols.length === 1 ? symbols[0] : "");
  }

  async function resyncDesktopDepth() {
    const api = desktopDepthApi();
    if (!api || stopped || depthHold) return;
    const now = Date.now();
    if (now - depthResyncAt < 4000) return;
    depthResyncAt = now;
    depthHold = true;
    try {
      if (typeof api.setSymbols === "function") {
        await api.setSymbols([]);
      } else {
        await api.setSymbol("");
      }
    } catch (error) {
      console.warn("[terminal-dom]", error?.message || error);
    } finally {
      depthHold = false;
      if (!stopped) syncDesktopDepth();
    }
  }

  function resyncBrowserBooks(symbols) {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const now = Date.now();
    if (now - browserResyncAt < 1500) return;
    browserResyncAt = now;
    for (const symbol of symbols) {
      const topic = `orderbook.1000.${symbol}`;
      sendOp(socket, "unsubscribe", [topic]);
      sendOp(socket, "subscribe", [topic]);
    }
  }

  function requestBookResync(symbols) {
    const names = [...new Set((symbols || []).filter(Boolean))];
    if (!names.length || stopped) return;
    if (desktopDepthApi()) {
      void resyncDesktopDepth();
      return;
    }
    resyncBrowserBooks(names);
  }

  function connect(gen) {
    if (desktopDepthApi()) {
      status.text = foreground.size ? "загрузка стакана" : "подключение";
      return new Promise((resolve) => {
        const timer = setInterval(() => {
          if (stopped || generation !== gen) {
            clearInterval(timer);
            resolve();
          }
        }, 400);
      });
    }
    const topics = buildTopics();
    if (!topics.length) return delay(400);
    for (const engine of engines.values()) {
      if (foreground.has(engine.session.symbol)) engine.forceResync();
    }
    return new Promise((resolve) => {
      const ws = new WebSocket(getBybitWsUrl());
      socket = ws;
      ws.addEventListener("open", () => {
        if (generation !== gen) {
          ws.close();
          return;
        }
        sendOp(ws, "subscribe", topics);
        status.text = "загрузка стакана";
        clearInterval(pingTimer);
        pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ op: "ping" }));
          }
        }, 20000);
      });
      ws.addEventListener("message", (event) => {
        if (generation !== gen) {
          ws.close();
          return;
        }
        handleMessage(event.data);
      });
      ws.addEventListener("close", () => {
        if (socket === ws) socket = null;
        clearInterval(pingTimer);
        pingTimer = 0;
        resolve();
      });
      ws.addEventListener("error", () => {
        rotateBybitWsEndpoint();
        ws.close();
      });
    });
  }

  function sendOp(ws, op, topics) {
    const groups = [];
    if (op === "subscribe") {
      const bySymbol = new Map();
      for (const topic of topics) {
        const symbol = topic.split(".").pop();
        const group = bySymbol.get(symbol);
        if (group) group.push(topic);
        else bySymbol.set(symbol, [topic]);
      }
      groups.push(...bySymbol.values());
    } else {
      for (let offset = 0; offset < topics.length; offset += 10) {
        groups.push(topics.slice(offset, offset + 10));
      }
    }
    for (const args of groups) {
      if (!args.length || ws.readyState !== WebSocket.OPEN) continue;
      ws.send(JSON.stringify({ op, args }));
    }
  }

  function noteRejected(topic) {
    const symbol = normalize(String(topic || "").split(".").pop());
    if (!symbol || rejectedSymbols.has(symbol)) return;
    rejectedSymbols.add(symbol);
    engines.get(symbol)?.markMissing();
    if (retriedSymbols.has(symbol)) return;
    retriedSymbols.add(symbol);
    window.setTimeout(() => {
      if (!rejectedSymbols.has(symbol) || !foreground.has(symbol)) return;
      rejectedSymbols.delete(symbol);
      engines.get(symbol)?.clearMissing();
      generation += 1;
      socket?.close();
    }, 1500);
  }

  function handleMessage(raw) {
    let root;
    try {
      root = JSON.parse(raw);
    } catch {
      return;
    }
    if (root?.success === false) {
      const message = String(root.ret_msg || root.retMsg || "subscribe failed");
      console.warn("[terminal-dom]", message);
      const topic = /topic:([^,\s]+)/.exec(message)?.[1];
      if (topic && /handler not found|invalid symbol/i.test(message)) noteRejected(topic);
    }
    const topic = root?.topic;
    const data = root?.data;
    if (!topic || data == null) return;

    if (topic.startsWith("orderbook.")) {
      const symbol = topic.split(".").pop();
      const engine = engines.get(symbol);
      if (!engine) return;
      const updateId = Number(data.u);
      engine.noteBookPrices(data.b, data.a);
      const bids = readLevels(data.b);
      const asks = readLevels(data.a);
      const snapshot = root.type === "snapshot";
      if (snapshot) engine.applyBookSnapshot(updateId, bids, asks);
      else engine.applyBookDelta(updateId, bids, asks);
      if (!engine.bookReady) engine.askBookRefresh();
      return;
    }

    if (topic.startsWith("publicTrade.")) {
      const rows = Array.isArray(data) ? data : [];
      for (const trade of rows) {
        const engine = engines.get(trade.s);
        if (!engine) continue;
        engine.onTrade(
          trade.p,
          trade.v,
          trade.S === "Buy",
          Number(trade.T) || Date.now(),
          false
        );
      }
      return;
    }

    if (topic.startsWith("tickers.")) {
      const symbol = data.symbol || topic.split(".").pop();
      const engine = engines.get(symbol);
      if (!engine) return;
      engine.onTicker(data.lastPrice, data.prevPrice24h);
    }
  }

  function publish() {
    let ready = 0;
    const refresh = [];
    for (const engine of engines.values()) {
      if (!foreground.has(engine.session.symbol)) continue;
      engine.drainNothing();
      if (engine.bookReady && engine.bookIsCrossed()) engine.askBookRefresh();
      const refreshBook = engine.consumeBookRefresh();
      let frame = null;
      if (engine.takeDirty()) frame = engine.buildFrame(++sequence);
      if (refreshBook) refresh.push(engine.session.symbol);
      if (frame) {
        engine.session.publish(frame);
        if (frame.bookReady) ready += 1;
      } else if (engine.session.frame?.bookReady) {
        ready += 1;
      }
    }
    const waiting = [];
    const now = Date.now();
    for (const engine of engines.values()) {
      if (!foreground.has(engine.session.symbol)) continue;
      const frame = engine.session.frame;
      if (frame?.missing) continue;
      if (frame?.bookReady) {
        engine.notReadySince = 0;
        continue;
      }
      if (!engine.notReadySince) engine.notReadySince = now;
      if (now - engine.notReadySince >= 2500) waiting.push(engine.session.symbol);
    }
    if (refresh.length) requestBookResync(refresh);
    else if (waiting.length) requestBookResync(waiting);
    if (ready > 0) status.text = "Bybit · онлайн";
  }

  async function loadDue() {
    const due = [];
    for (const engine of engines.values()) {
      if (!foreground.has(engine.session.symbol) || !engine.needsHistory() || engine.snapshotInFlight) {
        continue;
      }
      engine.snapshotInFlight = true;
      due.push(engine);
    }
    for (const engine of due) {
      try {
        await loadSymbol(engine);
      } catch (error) {
        console.warn(`[terminal-dom ${engine.session.symbol}]`, error?.message || error);
        engine.snapshotInFlight = false;
      }
    }
  }

  async function loadSymbol(engine) {
    const symbol = engine.session.symbol;
    if (!engine.filtersLoaded) await loadFilters(engine);
    try {
      const ticker = await getJson(`/v5/market/tickers?category=linear&symbol=${symbol}`);
      const row = ticker?.result?.list?.[0];
      if (row) engine.onTicker(row.lastPrice, row.prevPrice24h);
    } catch (error) {
      console.warn(`[terminal-dom ticker ${symbol}]`, error?.message || error);
    }
    await loadRecentTrades(engine);
    engine.snapshotInFlight = false;
  }

  async function loadFilters(engine) {
    const doc = await getJson(
      `/v5/market/instruments-info?category=linear&symbol=${engine.session.symbol}`
    );
    const info = doc?.result?.list?.[0];
    const tickText = info?.priceFilter?.tickSize || "0.01";
    const stepText = info?.lotSizeFilter?.qtyStep || "0.001";
    engine.setFilters(tickText, stepText);
  }

  async function loadRecentTrades(engine) {
    try {
      const doc = await getJson(
        `/v5/market/recent-trade?category=linear&symbol=${engine.session.symbol}&limit=1000`
      );
      const list = doc?.result?.list || [];
      for (const trade of list) {
        engine.onTrade(
          trade.price,
          trade.size,
          trade.side === "Buy",
          Number(trade.time) || Date.now(),
          true
        );
      }
    } catch (error) {
      console.warn(`[terminal-dom trades ${engine.session.symbol}]`, error?.message || error);
    }
  }

  return {
    status,
    get,
    retainSymbols,
    setForeground,
    setAccount,
    start,
    stop
  };
}

function createEngine(symbol) {
  const bids = new Map();
  const asks = new Map();
  const clusters = new Map();
  const frozen = new Map();
  const dirtyMinutes = new Set();
  let bestBid = 0;
  let bestAsk = 0;
  let syncedU = 0;
  let lastRefresh = 0;
  let bookRefresh = false;
  let dirty = true;
  let bookDirty = true;
  let clustersDirty = true;
  let bookReady = false;
  let missing = false;
  let tickText = "0.01";
  let tickUnits = parsePriceUnits("0.01");
  let priceDecimals = 2;
  let qtyStep = 0.001;
  let filtersLoaded = false;
  let lastUnits = 0;
  let openUnits = 0;
  let upTick = true;
  let publishedBids = [];
  let publishedAsks = [];
  let publishedClusters = emptyClusters();
  const session = createSession(symbol);

  const engine = {
    session,
    snapshotInFlight: false,
    filtersLoaded: false,
    bookReady: false,
    notReadySince: 0,
    account: emptyAccount(),
    needsHistory() {
      return !filtersLoaded;
    },
    setFilters(nextTick, nextStep) {
      tickText = String(nextTick || "0.01");
      tickUnits = parsePriceUnits(tickText) || parsePriceUnits("0.01");
      const dot = tickText.indexOf(".");
      priceDecimals = dot < 0 ? 0 : Math.min(8, tickText.length - dot - 1);
      qtyStep = Number(nextStep) || 0.001;
      filtersLoaded = tickUnits > 0 && qtyStep > 0;
      engine.filtersLoaded = filtersLoaded;
      dirty = true;
    },
    noteBookPrices(bidRows, askRows) {
      if (filtersLoaded) return;
      let finest = 0;
      let decimals = priceDecimals;
      for (const row of [...(bidRows || []), ...(askRows || [])]) {
        const text = String(row?.[0] ?? "").trim();
        if (!text || /e/i.test(text)) continue;
        const dot = text.indexOf(".");
        const places = dot < 0 ? 0 : text.length - dot - 1;
        if (places > decimals) decimals = places;
        const tick = places > 0
          ? parsePriceUnits(`0.${"0".repeat(places - 1)}1`)
          : parsePriceUnits("1");
        if (tick > 0 && (finest === 0 || tick < finest)) finest = tick;
      }
      if (decimals > priceDecimals) priceDecimals = Math.min(8, decimals);
      if (finest > 0 && finest < tickUnits) {
        tickUnits = finest;
        dirty = true;
      }
    },
    forceResync() {
      bookReady = false;
      engine.bookReady = false;
      bookRefresh = false;
      syncedU = 0;
      dirty = true;
    },
    markMissing() {
      missing = true;
      bookReady = false;
      engine.bookReady = false;
      dirty = true;
    },
    clearMissing() {
      if (!missing) return;
      missing = false;
      bookReady = false;
      engine.bookReady = false;
      dirty = true;
    },
    applyBookSnapshot(updateId, bidRows, askRows) {
      bids.clear();
      asks.clear();
      bestBid = 0;
      bestAsk = 0;
      merge(bidRows, bids, true);
      merge(askRows, asks, false);
      syncedU = updateId;
      bookReady = bids.size > 0 && asks.size > 0;
      engine.bookReady = bookReady;
      bookRefresh = false;
      lastRefresh = Date.now();
      bookDirty = true;
      dirty = true;
    },
    applyBookDelta(updateId, bidRows, askRows) {
      if (!bookReady) {
        engine.askBookRefresh();
        return;
      }
      if (syncedU !== 0 && updateId !== syncedU + 1) {
        engine.askBookRefresh();
        return;
      }
      if (!bidRows.length && !askRows.length) {
        syncedU = updateId;
        return;
      }
      merge(bidRows, bids, true);
      merge(askRows, asks, false);
      syncedU = updateId;
      bookDirty = true;
      dirty = true;
    },
    onTrade(priceText, qtyText, takerBuy, unixMs, seed) {
      const units = parsePriceUnits(priceText);
      const qty = Number(qtyText);
      if (!(units > 0) || !(qty > 0)) return;
      const minute = Math.floor(unixMs / 1000 / 60);
      const key = floorUnitsLocal(units, tickUnits);
      let bucket = clusters.get(minute);
      if (!bucket) {
        bucket = new Map();
        clusters.set(minute, bucket);
      }
      const cell = bucket.get(key) || { buy: 0, sell: 0 };
      if (takerBuy) cell.buy += qty;
      else cell.sell += qty;
      bucket.set(key, cell);
      if (clusters.size > 1500) {
        const stale = minute - 1440;
        for (const stamp of [...clusters.keys()]) {
          if (stamp >= stale) continue;
          clusters.delete(stamp);
          frozen.delete(stamp);
          dirtyMinutes.delete(stamp);
        }
      }
      dirtyMinutes.add(minute);
      clustersDirty = true;
      dirty = true;
      if (seed) return;
      if (lastUnits > 0 && units !== lastUnits) upTick = units > lastUnits;
      lastUnits = units;
    },
    onTicker(lastText, openText) {
      let changed = false;
      const last = parsePriceUnits(lastText);
      const open = parsePriceUnits(openText);
      if (last > 0 && last !== lastUnits) {
        if (lastUnits > 0) upTick = last > lastUnits;
        lastUnits = last;
        changed = true;
      }
      if (open > 0 && open !== openUnits) {
        openUnits = open;
        changed = true;
      }
      if (changed) dirty = true;
    },
    drainNothing() {},
    takeDirty() {
      if (!dirty) return false;
      dirty = false;
      return true;
    },
    bookIsCrossed() {
      return bestBid > 0 && bestAsk > 0 && bestBid >= bestAsk;
    },
    askBookRefresh() {
      const now = Date.now();
      if (now - lastRefresh < 1500) return;
      lastRefresh = now;
      bookRefresh = true;
    },
    consumeBookRefresh() {
      if (!bookRefresh) return false;
      bookRefresh = false;
      return true;
    },
    buildFrame(seq) {
      if (bookDirty) {
        publishedBids = top(bids, true, 500);
        publishedAsks = top(asks, false, 500);
        bookDirty = false;
      }
      if (clustersDirty) {
        publishClusters();
        clustersDirty = false;
      }
      const open = openUnits > 0 ? openUnits : lastUnits;
      const change = open > 0 ? ((lastUnits - open) / open) * 100 : 0;
      const account = engine.account || emptyAccount();
      dirty = false;
      return {
        sequence: seq,
        symbol,
        tickUnits,
        priceDecimals,
        qtyStep,
        lastUnits,
        changePercent: change,
        upTick,
        missing,
        bookReady: !missing && bookReady && publishedBids.length > 0 && publishedAsks.length > 0,
        bids: publishedBids,
        asks: publishedAsks,
        bestBid: bestBid,
        bestAsk: bestAsk,
        clusters: publishedClusters,
        orders: account.orders || [],
        positionQty: account.positionQty || 0,
        averageUnits: account.averageUnits || 0,
        volumeUsdt: account.volumeUsdt || 0
      };
    }
  };

  function merge(levels, book, bid) {
    for (const level of levels) {
      if (level.qty === 0) {
        if (!book.delete(level.units)) continue;
        if (bid) {
          if (level.units === bestBid) bestBid = book.size ? maxKey(book) : 0;
        } else if (level.units === bestAsk) {
          bestAsk = book.size ? minKey(book) : 0;
        }
      } else {
        book.set(level.units, level.qty);
        if (bid) {
          if (level.units > bestBid) bestBid = level.units;
        } else if (bestAsk === 0 || level.units < bestAsk) {
          bestAsk = level.units;
        }
      }
    }
  }

  function publishClusters() {
    for (const minute of dirtyMinutes) {
      const live = clusters.get(minute);
      if (live) frozen.set(minute, new Map(live));
      else frozen.delete(minute);
    }
    dirtyMinutes.clear();
    publishedClusters = {
      tryGet(minute) {
        return frozen.get(minute) || null;
      }
    };
  }

  return engine;

  function floorUnitsLocal(units, step) {
    if (!(step > 0)) return units;
    return Math.floor(units / step) * step;
  }
}

function createSession(symbol) {
  let frame = {
    sequence: 0,
    symbol,
    bookReady: false,
    bids: [],
    asks: [],
    orders: [],
    clusters: emptyClusters(),
    positionQty: 0,
    averageUnits: 0,
    lastUnits: 0,
    tickUnits: parsePriceUnits("0.01"),
    priceDecimals: 2
  };
  return {
    symbol,
    levels: [],
    get frame() {
      return frame;
    },
    publish(next) {
      frame = next;
    }
  };
}

function emptyClusters() {
  return { tryGet() { return null; } };
}

function emptyAccount() {
  return { positionQty: 0, averageUnits: 0, orders: [], volumeUsdt: 0 };
}

function readLevels(rows) {
  const list = [];
  if (!Array.isArray(rows)) return list;
  for (const level of rows) {
    list.push({
      units: parsePriceUnits(level?.[0]),
      qty: Number(level?.[1]) || 0
    });
  }
  return list;
}

function top(book, desc, count) {
  if (!book.size || count <= 0) return [];
  const keys = [...book.keys()].sort((a, b) => a - b);
  const take = Math.min(count, keys.length);
  const result = [];
  if (desc) {
    for (let i = 0; i < take; i++) {
      const units = keys[keys.length - 1 - i];
      result.push({ units, qty: book.get(units) });
    }
  } else {
    for (let i = 0; i < take; i++) {
      const units = keys[i];
      result.push({ units, qty: book.get(units) });
    }
  }
  return result;
}

function maxKey(book) {
  let best = 0;
  for (const key of book.keys()) if (key > best) best = key;
  return best;
}

function minKey(book) {
  let best = 0;
  let first = true;
  for (const key of book.keys()) {
    if (first || key < best) {
      best = key;
      first = false;
    }
  }
  return best;
}

async function getJson(path) {
  const fetchJson = window.cryptoTerminalDesktop?.bybitPublicWs?.fetchJson;
  if (path.startsWith("/v5/market/") && typeof fetchJson === "function") {
    const result = await fetchJson(path, 10000);
    if (!result?.ok || !result.json) {
      throw new Error(result?.message || "Bybit API недоступен");
    }
    return result.json;
  }
  let lastError = null;
  for (let pass = 0; pass < BYBIT_API_BASES.length; pass++) {
    const url = `${getBybitApiBase()}${path}`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${url}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      rotateBybitApiBase();
    }
  }
  throw lastError || new Error("Bybit API недоступен");
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
