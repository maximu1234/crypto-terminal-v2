/**
 * Лестница стакана: один canvas, без элемента на каждую цену.
 * Геометрия и жесты повторяют DomLadder из ScalpMax.
 */
import {
  bookLevelRowIndex,
  bookLevelUnits,
  compactUsd,
  floorUnits,
  formatUnits,
  groupPrice,
  parsePriceUnits,
  unitsToNumber
} from "./price-math.js?v=a12a175e";
import {
  clickKind,
  ladderEdges,
  protectionRole,
  strongerMark
} from "./order-rules.js?v=427f54f0";
import { getActiveExchangeId } from "../exchanges/context.js?v=16fdeacc";
import { isStopFlipArmed, isStopFlipAvailable, toggleStopFlip } from "../trade/bybit/stop-flip.js?v=f5657ab2";

const SCALES = [1, 2, 5, 10, 25];
const SCALE_KEY = "terminal_dom_scale_by_symbol_v1";
const ORDER_GUTTER = 64;
const DIGIT_FONT = 'Verdana, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const RIGHT_PAD = 56;
const BG = "#0C0F14";
const WHITE = "#FFFFFF";
const MUTED = "#8B93A1";
const ASK_BG = "#703028";
const BID_BG = "#164232";
const ASK_HOT = "#5E0B00";
const BID_HOT = "#002F1E";
const GOLD = "#A57908";
const SELL_ORDER = "#C43138";
const BUY_ORDER = "#1E7A38";
const SL_BADGE = "#FC6161";
const TP_BADGE = "#167D0A";
const ORDER_BADGE = "#2A3142";
const POS_GAIN = "#167D0A";
const POS_LOSS = "#C41414";
const HOT = "#FD9214";
const HOT2 = "#FFD27A";
const SPLIT = "#9AA3B5";
const BID = "#14C784";
const ASK = "#F6465D";
const LEVEL = "#E0B43A";
const PCT_BG = "#C6A15A";
const PCT_FG = "#1C160C";
const HOVER = "rgba(186, 182, 174, 0.59)";
const LEVEL_HIT = 4;

export function createDomLadder(canvas, hooks) {
  const ctx = canvas.getContext("2d");
  const state = {
    session: null,
    scaleIndex: 0,
    scaleTouched: false,
    follow: true,
    center: 0,
    volSens: 1,
    candlePanelW: -1,
    bookW: -1,
    reportedBook: -1,
    colW: 32,
    colWheel: 0,
    hoverRow: -1,
    hoverX: -1,
    stopArmed: false,
    protectArmed: false,
    autoScale: true,
    fullScaleUsd: 10000,
    big1: 0,
    big2: 0,
    bookInUsd: true,
    compact: !!hooks.compact,
    minimizeVolume: true,
    volumeDigits: 2,
    rowFont: 10,
    clusterMinutes: 5,
    orderUsdt: 100,
    shownScaleUsd: 0,
    rows: 1,
    rowH: 12,
    bookX: 0,
    priceX: 0,
    priceW: 48,
    top: 0,
    step: 1,
    width: 1,
    height: 1,
    drag: null,
    press: null,
    splitHover: false,
    chartLevels: [],
    flipHit: null
  };

  const bidMap = new Map();
  const askMap = new Map();
  const cols = [];
  const ordersAt = new Map();
  let entryHit = null;

  function scaleFactor() {
    return SCALES[clamp(state.scaleIndex, 0, SCALES.length - 1)];
  }

  function attach(session) {
    state.session = session;
    state.follow = true;
    state.center = 0;
    const factor = savedScale(session?.symbol);
    if (factor) {
      state.scaleTouched = true;
      state.scaleIndex = SCALES.indexOf(factor);
    } else {
      state.scaleTouched = false;
    }
  }

  function recenter() {
    state.follow = true;
    state.center = 0;
    draw();
  }

  function setScaleFactor(factor) {
    const index = SCALES.indexOf(factor);
    if (index < 0) return;
    state.scaleTouched = true;
    state.scaleIndex = index;
    storeScale(state.session?.symbol, factor);
    draw();
  }

  function captureLook() {
    return {
      scale: scaleFactor(),
      scaleSet: state.scaleTouched,
      clusterMinutes: state.clusterMinutes,
      ladderWidth: state.bookW,
      candlePanel: state.candlePanelW,
      candleColumn: state.colW,
      volumeSens: state.volSens,
      autoScale: state.autoScale,
      fullScaleUsd: state.fullScaleUsd,
      big1: state.big1,
      big2: state.big2,
      bookInUsd: state.bookInUsd,
      minimizeVolume: state.minimizeVolume,
      volumeDigits: state.volumeDigits,
      rowFont: state.rowFont
    };
  }

  function applyLook(look) {
    if (!look) return;
    state.autoScale = look.autoScale !== false;
    if (look.fullScaleUsd > 0) state.fullScaleUsd = look.fullScaleUsd;
    state.big1 = Math.max(0, Number(look.big1) || 0);
    state.big2 = Math.max(0, Number(look.big2) || 0);
    state.bookInUsd = look.bookInUsd !== false;
    state.minimizeVolume = look.minimizeVolume !== false;
    state.volumeDigits = clamp(look.volumeDigits ?? 2, 0, 8);
    state.rowFont = clamp(look.rowFont || 10, 8, 20);
    if (look.ladderWidth >= 80) state.bookW = look.ladderWidth;
    if (look.candlePanel >= 16) state.candlePanelW = look.candlePanel;
    if (look.candleColumn >= 16) state.colW = look.candleColumn;
    if (look.volumeSens > 0) state.volSens = clamp(look.volumeSens, 0.25, 8);
    if (look.clusterMinutes > 0) state.clusterMinutes = look.clusterMinutes;
    if (look.scaleSet && state.session?.symbol && !savedScale(state.session.symbol)) {
      setScaleFactor(look.scale);
    } else {
      draw();
    }
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const nextW = Math.round(width * dpr);
    const nextH = Math.round(height * dpr);
    if (canvas.width !== nextW || canvas.height !== nextH) {
      canvas.width = nextW;
      canvas.height = nextH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.width = width;
    state.height = height;
  }

  function draw() {
    state.flipHit = null;
    resize();
    const width = state.width;
    const height = state.height;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, width, height);
    const frame = state.session?.frame;
    if (frame?.missing) {
      paint("нет такой монеты", 12, MUTED, false, 12, height / 2);
      return;
    }
    if (!frame?.bookReady || !frame.bids?.length || !frame.asks?.length) {
      paint("загрузка стакана", 12, MUTED, false, 12, height / 2);
      return;
    }

    state.step = frame.tickUnits * scaleFactor();
    if (!(state.step > 0)) state.step = frame.tickUnits || 1;
    const font = clamp(state.rowFont, 8, 20);
    state.rowH = font + 2;
    state.rows = Math.max(1, Math.floor(height / state.rowH));
    if (!state.scaleTouched) pickScale(frame);

    const edges = ladderEdges(frame.bestBid, frame.bestAsk, state.step);
    const mid = edges.same ? edges.bidLevel : Math.floor((edges.bidLevel + edges.askLevel) / 2);
    if (!state.center) state.center = mid;
    else if (state.follow && !state.drag?.levelId && state.rows > 0 && state.step > 0) {
      const topNow = state.center + Math.floor(state.rows / 2) * state.step;
      const midRow = (topNow - mid) / state.step;
      const band = state.rows * 0.2;
      if (midRow < band || midRow > state.rows - band) state.center = mid;
    }
    state.center = floorUnits(state.center, state.step);
    state.top = state.center + Math.floor(state.rows / 2) * state.step;

    const sample = groupPrice(formatUnits(state.top, frame.priceDecimals));
    state.priceW = measure(sample, font, true) + 12;
    layoutColumns(width);
    fillBook(frame.bids, bidMap);
    fillBook(frame.asks, askMap);
    const columns = fillCandleColumns(frame);
    fillOrders(frame);

    let maxBar = 0;
    for (let i = 0; i < state.rows; i++) {
      const price = floorUnits(state.top - i * state.step, state.step);
      if (price === edges.askLevel || price === edges.bidRow) continue;
      const qty = rowQty(price, edges, bidMap, askMap);
      const usd = qty * unitsToNumber(price || frame.lastUnits);
      if (usd > maxBar) maxBar = usd;
    }
    const fillUsd = !state.autoScale && state.fullScaleUsd > 0
      ? state.fullScaleUsd
      : maxBar <= 0
        ? 1
        : maxBar / Math.max(0.25, state.volSens);
    state.shownScaleUsd = fillUsd;

    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, state.bookX, height);
    ctx.strokeStyle = SPLIT;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(state.bookX + 0.5, 0);
    ctx.lineTo(state.bookX + 0.5, height);
    ctx.stroke();

    const hasPos = frame.positionQty !== 0 && frame.averageUnits > 0 && frame.lastUnits > 0;
    const closeAt = frame.positionQty > 0 ? edges.bidRow : edges.askLevel;
    const markUnits = hasPos && closeAt > 0 ? closeAt : frame.lastUnits;
    const pnl = hasPos
      ? (unitsToNumber(markUnits) - unitsToNumber(frame.averageUnits)) * frame.positionQty
      : 0;
    const entry = hasPos ? floorUnits(frame.averageUnits, state.step) : 0;
    const market = hasPos ? floorUnits(markUnits, state.step) : 0;
    const posLo = Math.min(entry, market);
    const posHi = Math.max(entry, market);
    const hoverPrice = state.hoverRow >= 0 && state.hoverRow < state.rows
      ? floorUnits(state.top - state.hoverRow * state.step, state.step)
      : null;
    const lane = Math.max(16, state.priceX - state.bookX - 2);

    for (let i = 0; i < state.rows; i++) {
      paintRow(i, frame, edges, font, hasPos, pnl, posLo, posHi, hoverPrice, lane, fillUsd, columns);
    }
    paintChartLevels();
    paintHover(frame, edges, font, hasPos, hoverPrice);
    paintEntry(frame, hasPos);
  }

  function paintRow(i, frame, edges, font, hasPos, pnl, posLo, posHi, hoverPrice, lane, fillUsd, columns) {
    const price = floorUnits(state.top - i * state.step, state.step);
    const y = i * state.rowH;
    const bestAsk = price === edges.askLevel;
    const bestBid = price === edges.bidRow;
    const isAsk = price >= edges.askLevel && !(edges.same && bestBid);
    const isBid = price <= edges.bidRow && !(edges.same && bestAsk);
    let bidQty = bidMap.get(price) || 0;
    let askQty = askMap.get(price) || 0;
    if (edges.same && bestAsk) bidQty = 0;
    else if (edges.same && bestBid) bidQty += bidMap.get(edges.askLevel) || 0;
    const qty = isAsk ? askQty : isBid ? bidQty : 0;
    const usd = qty * unitsToNumber(price || frame.lastUnits);
    const ratio = fillUsd <= 0 ? 0 : Math.min(1, usd / fillUsd);
    const spreadRow = bestAsk || bestBid;
    const lit = usd > 0;
    const working = ordersAt.get(price) || null;
    const hasOrder = !!working && working.kind !== "None";
    const bookRight = state.width - RIGHT_PAD;
    const bodyWidth = Math.max(0, bookRight - state.bookX);
    const longOrder = working?.kind === "TakeProfit" || (working && working.kind !== "StopLoss" && working.buy && !working.sell);
    const inPos = hasPos && price >= posLo && price <= posHi;

    if (hasOrder) {
      ctx.fillStyle = longOrder ? BUY_ORDER : SELL_ORDER;
      ctx.fillRect(state.bookX, y, Math.max(0, bookRight - state.bookX), state.rowH);
    } else if (lit && isAsk) {
      ctx.fillStyle = bestAsk ? ASK_HOT : ASK_BG;
      ctx.fillRect(state.bookX, y, bodyWidth, state.rowH);
    } else if (lit && isBid) {
      ctx.fillStyle = bestBid ? BID_HOT : BID_BG;
      ctx.fillRect(state.bookX, y, bodyWidth, state.rowH);
    }

    if (!hasOrder && !spreadRow && lit && ratio > 0) {
      const barWidth = Math.min(lane, Math.max(2, lane * ratio));
      ctx.fillStyle = GOLD;
      ctx.fillRect(state.bookX, y, barWidth, state.rowH);
    }
    if (!hasOrder && inPos) {
      ctx.fillStyle = pnl >= 0 ? POS_GAIN : POS_LOSS;
      ctx.fillRect(state.priceX, y, Math.max(0, bookRight - state.priceX), state.rowH);
    }
    if (!hasOrder && hoverPrice != null && price === hoverPrice) {
      ctx.fillStyle = HOVER;
      ctx.fillRect(state.bookX, y, Math.max(0, state.priceX - state.bookX), state.rowH);
    }

    const { fit, colW, colOrigin } = columns;
    for (let c = 0; c < fit; c++) {
      const cell = cols[c]?.get(price);
      if (!cell || cell.buy + cell.sell <= 0) continue;
      const x = colOrigin + c * colW;
      const total = (cell.buy + cell.sell) * unitsToNumber(price);
      const hot2 = state.big2 > 0 && total >= state.big2;
      const threshold = cols[c].big;
      const hot1 = hot2 || (state.big1 > 0 ? total >= state.big1 : total >= threshold && Number.isFinite(threshold));
      if (hot1) {
        ctx.strokeStyle = hot2 ? HOT2 : HOT;
        ctx.lineWidth = hot2 ? 1.5 : 1;
        ctx.strokeRect(x + 0.5, y + 0.5, colW - 1, state.rowH - 1);
      }
      const label = compactUsd(total);
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, colW, state.rowH);
      ctx.clip();
      paint(label, colW < 32 ? 8 : font, WHITE, false, x + 3, y + state.rowH / 2);
      ctx.restore();
    }

    if (lit) {
      const qtyLabel = bookAmount(usd, qty, spreadRow);
      paint(qtyLabel, font, WHITE, false, state.bookX + 4, y + state.rowH / 2);
    }
    if (hasOrder) {
      const badge = drawBadge(working.kind, font, y);
      if (working.kind === "StopLoss" && isStopFlipAvailable() && getActiveExchangeId() === "bybit") drawFlipButton(badge);
      if (working.kind === "StopLoss" || working.kind === "TakeProfit") {
        const risk = stopRiskUsd(frame, working.exactUnits > 0 ? working.exactUnits : price);
        if (risk !== 0) {
          drawRiskPin(
            signedStake(risk),
            font,
            badge,
            working.kind === "StopLoss" ? SL_BADGE : TP_BADGE
          );
        }
      }
    }

    const round = Math.round(price / state.step) % 10 === 0;
    const shown = groupPrice(formatUnits(working?.exactUnits > 0 ? working.exactUnits : price, frame.priceDecimals));
    const strong = (lit && (round || spreadRow)) || hasOrder;
    const priceWidth = measure(shown, font, strong);
    paint(shown, font, lit || hasOrder || inPos ? WHITE : MUTED, strong, bookRight - 4 - priceWidth, y + state.rowH / 2);
    if (hasOrder && working.usd > 0) {
      drawEdgeTag(stakeText(working.usd), font, y, longOrder ? BID : ASK);
    }

    const levels = state.session?.levels || [];
    for (const level of levels) {
      if (floorUnits(level, state.step) !== price) continue;
      ctx.strokeStyle = LEVEL;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(state.bookX, y + state.rowH / 2);
      ctx.lineTo(state.width, y + state.rowH / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function shownLevelPrice(level) {
    if (state.drag?.levelId === level?.id && state.drag.price > 0) return state.drag.price;
    return level?.price;
  }

  function chartLevelY(price) {
    const boundary = bookLevelRowIndex(state.top, parsePriceUnits(price), state.step);
    if (boundary == null || !(state.rowH > 0)) return null;
    return boundary * state.rowH + 0.5;
  }

  function chartLevelAt(point) {
    if (!state.chartLevels.length || !(state.step > 0)) return null;
    let best = null;
    let bestDist = LEVEL_HIT + 0.01;
    for (const level of state.chartLevels) {
      if (level?.locked || level?.id == null || level.id === "") continue;
      const y = chartLevelY(shownLevelPrice(level));
      if (y == null) continue;
      const dist = Math.abs(point.y - y);
      if (dist <= LEVEL_HIT && dist < bestDist) {
        best = level;
        bestDist = dist;
      }
    }
    return best;
  }

  function priceFromY(y) {
    const frame = state.session?.frame;
    if (!frame) return 0;
    const units = bookLevelUnits(state.top, y, state.rowH, state.step, frame.tickUnits);
    if (!(units > 0)) return 0;
    return Number(formatUnits(units, frame.priceDecimals ?? 8));
  }

  function finishLevelDrag() {
    const drag = state.drag;
    if (!drag?.levelId || !drag.moved || !(drag.price > 0)) return;
    hooks.onChartLevelMove?.({ id: drag.levelId, price: drag.price, persist: true });
  }

  function paintChartLevels() {
    const levels = state.chartLevels;
    if (!levels.length || !(state.step > 0) || !(state.rowH > 0)) return;
    ctx.save();
    ctx.lineWidth = 1;
    for (const level of levels) {
      const y = chartLevelY(shownLevelPrice(level));
      if (y == null || y < -1 || y > state.height + 1) continue;
      ctx.strokeStyle = level.color || "#3b82f6";
      ctx.setLineDash(level.dash ? [8, 6] : []);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(state.width, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function paintHover(frame, edges, font, hasPos, hoverPrice) {
    if (hoverPrice == null || state.hoverX < state.bookX) return;
    let badgeRight = state.bookX - 3;
    const onRow = ordersAt.get(hoverPrice);
    if (onRow && onRow.kind !== "None") badgeRight = state.bookX - ORDER_GUTTER - 2;
    const yCenter = state.hoverRow * state.rowH + state.rowH / 2;
    drawPill(distanceText(hoverPrice, edges), PCT_BG, PCT_FG, badgeRight, yCenter, font);

    let tag = null;
    if (state.protectArmed) tag = protectionLabel(protectionRole(hoverPrice, edges.bidRow, edges.askLevel, frame.positionQty));
    else if (state.stopArmed) tag = "Stop";
    if (tag && labelAllowed(tag, hoverPrice, edges, frame)) {
      const width = measure(tag, font, true);
      const x = clamp(state.hoverX + 10, state.bookX + 4, Math.max(state.bookX + 4, state.priceX - width - 4));
      paint(tag, font, WHITE, true, x, state.hoverRow * state.rowH + state.rowH / 2);
    }

    const pnlAt = hasPos ? (unitsToNumber(hoverPrice) - unitsToNumber(frame.averageUnits)) * frame.positionQty : 0;
    const pnlText = `${pnlAt < 0 ? "-" : ""}$${compactUsd(Math.abs(pnlAt))}`;
    ctx.fillStyle = PCT_BG;
    ctx.fillRect(state.priceX, state.hoverRow * state.rowH, Math.max(0, state.width - RIGHT_PAD - state.priceX), state.rowH);
    const pnlW = measure(pnlText, font, true);
    paint(pnlText, font, PCT_FG, true, state.priceX + Math.max(0, state.width - RIGHT_PAD - state.priceX) - 4 - pnlW, state.hoverRow * state.rowH + state.rowH / 2);
  }

  function labelAllowed(tag, price, edges, frame) {
    if (tag === "Stop") return price >= edges.askLevel || price <= edges.bidLevel;
    return protectionRole(price, edges.bidRow, edges.askLevel, frame.positionQty) != null;
  }

  function paintEntry(frame, hasPos) {
    entryHit = null;
    if (!hasPos || !(state.step > 0) || !(state.rowH > 0)) return;
    const index = Math.round((state.top - frame.averageUnits) / state.step);
    const y = index * state.rowH;
    if (y < -state.rowH || y > state.height) return;
    const font = clamp(state.rowFont, 8, 20);
    const sideColor = frame.positionQty > 0 ? BID : ASK;
    entryHit = drawBadge("Entry", font, y, sideColor);
    const notional = frame.volumeUsdt > 0
      ? frame.volumeUsdt
      : Math.abs(frame.positionQty) * unitsToNumber(frame.averageUnits);
    drawEdgeTag(stakeText(notional), font, y, sideColor);
  }

  function drawEdgeTag(text, font, y, color) {
    const height = Math.max(1, state.rowH - 2);
    const width = Math.max(1, RIGHT_PAD - 2);
    const left = state.width - RIGHT_PAD;
    const top = y + 1;
    ctx.fillStyle = color;
    ctx.fillRect(left, top, width, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, width, height);
    ctx.clip();
    const textW = measure(text, font, true);
    paint(text, font, WHITE, true, left + Math.max(2, (width - textW) / 2), y + state.rowH / 2);
    ctx.restore();
  }

  function layoutColumns(width) {
    const minCol = 16;
    if (state.compact) {
      const maxPanel = Math.max(minCol, width - state.priceW - RIGHT_PAD - 48);
      if (state.candlePanelW < 0) state.candlePanelW = Math.min(32 * 6, maxPanel);
      state.candlePanelW = clamp(state.candlePanelW, Math.min(minCol, maxPanel), maxPanel);
    } else {
      const minBook = Math.max(96 + RIGHT_PAD, state.priceW + RIGHT_PAD + 36);
      const maxBook = Math.max(minBook, width - minCol);
      if (state.bookW < 0) state.bookW = 164 + RIGHT_PAD;
      state.bookW = clamp(state.bookW, Math.min(minBook, maxBook), maxBook);
      state.candlePanelW = Math.max(minCol, width - state.bookW);
      if (Math.abs(state.reportedBook - state.bookW) > 0.5) {
        state.reportedBook = state.bookW;
        const book = state.bookW;
        queueMicrotask(() => hooks.onBookWidth?.(book));
      }
    }
    state.bookX = state.candlePanelW;
    state.priceX = width - RIGHT_PAD - state.priceW;
    if (state.priceX < state.bookX + 8) state.priceX = state.bookX + 8;
  }

  function fillBook(levels, map) {
    map.clear();
    for (const level of levels) {
      const price = floorUnits(level.units, state.step);
      map.set(price, (map.get(price) || 0) + level.qty);
    }
  }

  function fillCandleColumns(frame) {
    const colRight = Math.max(16, state.bookX - ORDER_GUTTER);
    const maxFit = Math.max(1, Math.floor(colRight / 16));
    let colW = clamp(state.colW, 16, Math.max(16, colRight));
    let fit = Math.max(1, Math.floor((colRight + 0.01) / colW));
    fit = Math.min(fit, maxFit);
    colW = Math.min(colW, colRight / fit);
    const colOrigin = Math.max(0, colRight - fit * colW);
    while (cols.length < fit) cols.push(new Map());
    for (let i = 0; i < fit; i++) {
      cols[i].clear();
      cols[i].big = Infinity;
    }
    const minute = Math.floor(Date.now() / 1000 / 60);
    const span = Math.max(1, state.clusterMinutes);
    const current = minute - (minute % span);
    let oldest = current - (fit - 1) * span;
    const earliest = minute - 1440;
    if (oldest < earliest) oldest = earliest;
    for (let stamp = oldest; stamp <= minute; stamp++) {
      const cells = frame.clusters?.tryGet(stamp);
      if (!cells) continue;
      const bucket = stamp - (stamp % span);
      const age = (current - bucket) / span;
      if (age < 0 || age >= fit) continue;
      const map = cols[fit - 1 - age];
      for (const [units, vol] of cells) {
        const level = floorUnits(units, state.step);
        const cell = map.get(level) || { buy: 0, sell: 0 };
        cell.buy += vol.buy;
        cell.sell += vol.sell;
        map.set(level, cell);
      }
    }
    for (let c = 0; c < fit; c++) cols[c].big = percentile(cols[c]);
    return { fit, colW, colOrigin };
  }

  function percentile(map) {
    const values = [];
    for (const [price, side] of map) {
      const notional = (side.buy + side.sell) * unitsToNumber(price);
      if (notional > 0) values.push(notional);
    }
    if (values.length < 4) return Infinity;
    values.sort((a, b) => a - b);
    return values[Math.min(values.length - 1, Math.floor(values.length * 0.9))];
  }

  function fillOrders(frame) {
    ordersAt.clear();
    const dragging = state.drag?.moved ? new Set(state.drag.ids) : null;
    for (const order of frame.orders || []) {
      if (dragging?.has(order.id)) continue;
      if (order.role === "StopLoss" || order.role === "TakeProfit") addStop(order);
      else addOrder(order);
    }
    if (state.drag?.moved && state.drag.row >= 0 && state.drag.row < state.rows && state.drag.mark) {
      const price = floorUnits(state.top - state.drag.row * state.step, state.step);
      ordersAt.set(price, { ...state.drag.mark, exactUnits: price });
    }
  }

  function addOrder(order) {
    const price = floorUnits(order.units, state.step);
    putOrder(price, order, 0);
  }

  function addStop(order) {
    putOrder(stopRow(order.units), order, order.units);
  }

  function stopRow(units) {
    if (!(state.step > 0)) return floorUnits(units, state.step);
    const index = Math.round((state.top - units) / state.step);
    return floorUnits(state.top - index * state.step, state.step);
  }

  function putOrder(price, order, exactUnits) {
    const prev = ordersAt.get(price) || { usd: 0, buy: false, sell: false, kind: "None", exactUnits: 0 };
    const kind = strongerMark(prev.kind, order.role || "Limit");
    ordersAt.set(price, {
      usd: prev.usd + order.qty * unitsToNumber(order.units),
      buy: prev.buy || order.side === "Buy",
      sell: prev.sell || order.side === "Sell",
      kind,
      exactUnits: exactUnits > 0 ? exactUnits : prev.exactUnits
    });
  }

  function rowQty(price, edges, bids, asks) {
    const bestAsk = price === edges.askLevel;
    const bestBid = price === edges.bidRow;
    const isAsk = price >= edges.askLevel && !(edges.same && bestBid);
    const isBid = price <= edges.bidRow && !(edges.same && bestAsk);
    let bidQty = bids.get(price) || 0;
    let askQty = asks.get(price) || 0;
    if (edges.same && bestAsk) bidQty = 0;
    else if (edges.same && bestBid) bidQty += bids.get(edges.askLevel) || 0;
    return isAsk ? askQty : isBid ? bidQty : 0;
  }

  function bookAmount(usd, qty, spreadRow) {
    const value = state.bookInUsd ? usd : qty;
    const text = state.minimizeVolume ? compactUsd(value) : fullAmount(value);
    return state.bookInUsd && spreadRow && state.minimizeVolume ? `${text}$` : text;
  }

  function fullAmount(value) {
    const digits = clamp(state.volumeDigits, 0, 8);
    return new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(value);
  }

  function distanceText(price, edges) {
    let dist = 0;
    let basis = 0;
    if (edges.askLevel > 0 && price >= edges.askLevel) {
      dist = price - edges.askLevel;
      basis = edges.askLevel;
    } else if (edges.bidLevel > 0 && price <= edges.bidLevel) {
      dist = edges.bidLevel - price;
      basis = edges.bidLevel;
    }
    const pct = basis <= 0 ? 0 : (dist / basis) * 100;
    return `${pct.toFixed(2)}%`;
  }

  function drawBadge(kind, font, y, color) {
    const letters = kind === "StopLoss" ? "SL"
      : kind === "TakeProfit" ? "TP"
        : kind === "Entry" ? "E"
          : kind === "Stop" ? "S" : "L";
    const label = `× ${letters}`;
    const width = measure(label, font, true) + 8;
    const left = state.bookX - 2 - width;
    const top = y + 1;
    const height = Math.max(1, state.rowH - 2);
    ctx.fillStyle = color || (kind === "StopLoss" ? SL_BADGE : kind === "TakeProfit" ? TP_BADGE : ORDER_BADGE);
    ctx.fillRect(left, top, width, height);
    paint(label, font, WHITE, true, left + 4, y + state.rowH / 2);
    return { left, top, width, height };
  }

  function drawFlipButton(badge) {
    const armed = isStopFlipArmed(state.session?.symbol);
    const size = Math.max(10, Math.min(14, state.rowH - 2));
    const left = Math.max(1, badge.left - size - 2);
    const top = badge.top + Math.max(0, (badge.height - size) / 2);
    ctx.fillStyle = armed ? "#E6B325" : "#1C2430";
    ctx.fillRect(left, top, size, size);
    ctx.strokeStyle = armed ? "#FFE08A" : MUTED;
    ctx.lineWidth = 1;
    ctx.strokeRect(left + 0.5, top + 0.5, size - 1, size - 1);
    const letterSize = Math.max(8, size - 4);
    const letterW = measure("R", letterSize, true);
    paint("R", letterSize, armed ? "#1A1400" : WHITE, true, left + (size - letterW) / 2, top + size / 2);
    state.flipHit = { left, top, width: size, height: size };
  }

  function flipAt(point) {
    const hit = state.flipHit;
    if (!hit) return false;
    return point.x >= hit.left && point.x < hit.left + hit.width
      && point.y >= hit.top && point.y < hit.top + hit.height;
  }

  function drawRiskPin(text, font, badge, color) {
    const size = clamp(font, 8, 20);
    const width = Math.max(percentPlaqueWidth(size), Math.ceil(measure(text, size, true) + 10));
    const height = Math.max(state.rowH, size + 2);
    const right = badge.left + badge.width;
    const left = Math.max(1, right - width);
    const top = badge.top + badge.height;
    const boxW = Math.max(8, right - left);
    ctx.fillStyle = color;
    ctx.fillRect(left, top, boxW, height);
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, boxW, height);
    ctx.clip();
    const textW = measure(text, size, true);
    paint(text, size, WHITE, true, left + Math.max(2, (boxW - textW) / 2), top + height / 2);
    ctx.restore();
  }

  function percentPlaqueWidth(font) {
    return Math.ceil(measure("0.00%", font, true) + 10);
  }

  function stopRiskUsd(frame, units) {
    const stop = unitsToNumber(units);
    const avg = unitsToNumber(frame.averageUnits);
    if (!(stop > 0) || !(avg > 0) || !frame.positionQty) return 0;
    return (stop - avg) * frame.positionQty;
  }

  function stakeText(usd) {
    const abs = Math.abs(usd);
    if (!(abs > 0)) return "0$";
    if (abs >= 1000) return `${compactUsd(abs)}$`;
    if (abs >= 100) return `${Math.round(abs)}$`;
    if (abs >= 10) return `${trimStake(abs, 1)}$`;
    return `${trimStake(abs, 2)}$`;
  }

  function signedStake(usd) {
    const body = stakeText(Math.abs(usd));
    if (usd < 0) return `-${body}`;
    if (usd > 0) return `+${body}`;
    return body;
  }

  function trimStake(value, digits) {
    const text = value.toFixed(digits);
    return digits === 0 ? text : text.replace(/0+$/, "").replace(/\.$/, "");
  }

  function drawPill(value, background, foreground, right, yCenter, font) {
    const size = clamp(font, 8, 20);
    const width = measure(value, size, true) + 10;
    const height = Math.max(state.rowH, size + 2);
    const left = Math.max(1, right - width);
    ctx.fillStyle = background;
    ctx.fillRect(left, yCenter - height / 2, Math.max(8, right - left), height);
    paint(value, size, foreground, true, left + 4, yCenter);
  }

  function paint(value, size, color, bold, x, y) {
    ctx.font = `${bold ? 700 : 500} ${size}px ${DIGIT_FONT}`;
    ctx.fillStyle = color;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }

  function measure(value, size, bold) {
    ctx.font = `${bold ? 700 : 500} ${size}px ${DIGIT_FONT}`;
    return ctx.measureText(value).width;
  }

  function pickScale(frame) {
    if (!(frame.lastUnits > 0) || !(frame.tickUnits > 0)) return;
    const rows = Math.max(24, state.rows);
    const last = unitsToNumber(frame.lastUnits);
    const tick = unitsToNumber(frame.tickUnits);
    const target = Math.min(last * 0.003 / rows, tick * 8);
    let best = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < SCALES.length; i++) {
      const diff = Math.abs(tick * SCALES[i] - target);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    }
    state.scaleIndex = best;
  }

  function priceAt(y) {
    const index = clamp(Math.floor(y / Math.max(1, state.rowH)), 0, Math.max(0, state.rows - 1));
    return floorUnits(state.top - index * state.step, state.step);
  }

  function rowAt(y) {
    if (!(state.rowH > 0)) return -1;
    const index = Math.floor(y / state.rowH);
    return index < 0 || index >= state.rows ? -1 : index;
  }

  function idsAt(level, match) {
    const ids = [];
    for (const order of state.session?.frame?.orders || []) {
      if (!match(order)) continue;
      const snapped = order.role === "StopLoss" || order.role === "TakeProfit"
        ? stopRow(order.units)
        : floorUnits(order.units, state.step);
      if (snapped === level) ids.push(order.id);
    }
    return ids;
  }

  function onBadge(point) {
    return state.bookX > 0 && point.x >= state.bookX - ORDER_GUTTER && point.x < state.bookX && orderAt(point) !== 0;
  }

  function entryAt(point) {
    const hit = entryHit;
    if (!hit) return false;
    return point.x >= hit.left && point.x < hit.left + hit.width
      && point.y >= hit.top && point.y < hit.top + hit.height;
  }

  function orderAt(point) {
    if (!(state.step > 0)) return 0;
    const level = priceAt(point.y);
    const row = ordersAt.get(level);
    return row && row.kind !== "None" ? level : 0;
  }

  function post(command) {
    hooks.onCommand?.(command);
  }

  function placeAt(point, side) {
    const frame = state.session?.frame;
    if (!frame?.bookReady) return;
    const level = priceAt(point.y);
    if (state.protectArmed) {
      placeProtection(frame, level);
      return;
    }
    const same = idsAt(level, (order) => order.side === side && (order.role === "Limit" || order.role === "Stop"));
    if (same.length) {
      post({ type: "cancel", ids: same });
      return;
    }
    const edges = ladderEdges(frame.bestBid, frame.bestAsk, state.step);
    const kind = clickKind(side, level, edges.bidLevel, edges.askLevel, state.stopArmed);
    post({
      type: kind,
      side,
      units: level
    });
  }

  function placeProtection(frame, level) {
    if (!frame.positionQty) return;
    const edges = ladderEdges(frame.bestBid, frame.bestAsk, state.step);
    const role = protectionRole(level, edges.bidRow, edges.askLevel, frame.positionQty);
    if (!role) return;
    const existing = idsAt(level, (order) => order.role === role);
    if (existing.length) {
      post({ type: "cancel", ids: existing });
      return;
    }
    post({ type: role === "StopLoss" ? "stop-loss" : "take-profit", units: level });
  }

  function onPointerDown(event) {
    const point = pointOf(event);
    state.press = point;
    if (flipAt(point)) {
      if (event.button === 0) {
        event.preventDefault();
        toggleStopFlip(state.session?.symbol);
        draw();
      }
      return;
    }
    if (entryAt(point)) {
      event.preventDefault();
      if (event.button !== 0) {
        post({ type: "close" });
        return;
      }
      state.drag = { entry: true };
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    if (event.button === 0 && onBadge(point)) {
      const level = orderAt(point);
      const mark = ordersAt.get(level);
      state.drag = {
        ids: idsAt(level, (order) => (order.role || "Limit") === mark.kind),
        from: level,
        row: rowAt(point.y),
        moved: false,
        mark
      };
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    if (event.button !== 0 && onBadge(point)) {
      const level = orderAt(point);
      const mark = ordersAt.get(level);
      const ids = idsAt(level, (order) => (order.role || "Limit") === mark?.kind);
      if (ids.length) post({ type: "cancel", ids });
      return;
    }
    if (event.button === 2) {
      if (point.x >= state.bookX && point.x < state.width - RIGHT_PAD) placeAt(point, "Sell");
      return;
    }
    if (Math.abs(point.x - state.bookX) <= 12 && state.bookX > 0) {
      state.drag = { split: true };
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    if (event.button === 0) {
      const level = chartLevelAt(point);
      if (level) {
        event.preventDefault();
        state.drag = {
          levelId: level.id,
          price: Number(shownLevelPrice(level)),
          moved: false
        };
        canvas.setPointerCapture?.(event.pointerId);
        return;
      }
    }
    if (event.detail >= 2) {
      recenter();
      return;
    }
    const onPrice = point.x >= state.priceX && point.x < state.width - RIGHT_PAD;
    if (onPrice) {
      state.drag = { scroll: true, y: point.y };
      canvas.setPointerCapture?.(event.pointerId);
      return;
    }
    if (point.x >= state.bookX && point.x < state.width - RIGHT_PAD) placeAt(point, "Buy");
  }

  function onPointerMove(event) {
    const point = pointOf(event);
    const split = state.bookX > 0 && Math.abs(point.x - state.bookX) <= 12;
    if (split !== state.splitHover) state.splitHover = split;
    const onLevel = state.drag?.levelId || chartLevelAt(point);
    const onFlip = flipAt(point);
    canvas.title = onFlip ? "Разворот по стопу" : "";
    canvas.style.cursor = onFlip
      ? "pointer"
      : split || state.drag?.split
      ? "ew-resize"
      : entryAt(point) || state.drag?.entry
        ? "pointer"
        : state.drag?.ids || onBadge(point) || onLevel
          ? "ns-resize"
          : "default";
    if (state.drag?.levelId) {
      const price = priceFromY(point.y);
      if (price > 0 && price !== state.drag.price) {
        state.drag.price = price;
        state.drag.moved = true;
        hooks.onChartLevelMove?.({ id: state.drag.levelId, price, persist: false });
        draw();
      }
      return;
    }
    const row = rowAt(point.y);
    if (row !== state.hoverRow || ((state.stopArmed || state.protectArmed) && Math.abs(point.x - state.hoverX) > 0.5)) {
      state.hoverRow = row;
      state.hoverX = point.x;
      draw();
    } else {
      state.hoverX = point.x;
    }
    if (state.drag?.entry) return;
    if (state.drag?.ids) {
      if (Math.abs(point.y - state.press.y) > 3) state.drag.moved = true;
      const next = rowAt(point.y);
      if (next !== state.drag.row) {
        state.drag.row = next;
        draw();
      }
      return;
    }
    if (state.drag?.split) {
      if (state.compact) state.candlePanelW = point.x;
      else state.bookW = state.width - point.x;
      draw();
      return;
    }
    if (!state.drag?.scroll || event.buttons !== 1) return;
    if (Math.abs(point.y - state.press.y) <= 3) return;
    const deltaRows = Math.round((point.y - state.press.y) / Math.max(1, state.rowH));
    if (!deltaRows) return;
    state.follow = false;
    state.center += deltaRows * state.step;
    state.press = point;
    draw();
  }

  function onPointerUp(event) {
    const point = pointOf(event);
    if (state.drag?.levelId) {
      finishLevelDrag();
    } else if (state.drag?.entry) {
      const moved = state.press && Math.abs(point.y - state.press.y) > 3;
      if (!moved) post({ type: "close" });
    } else if (state.drag?.ids) {
      const inside = point.y >= 0 && point.y <= state.height;
      if (inside && state.drag.moved && state.drag.ids.length) {
        const to = priceAt(point.y);
        if (to !== state.drag.from) post({ type: "move", ids: state.drag.ids, units: to });
      } else if (inside && !state.drag.moved && state.drag.ids.length) {
        post({ type: "cancel", ids: state.drag.ids });
      }
    }
    state.drag = null;
    if (point.x < 0 || point.y < 0 || point.x > state.width || point.y > state.height) leave();
    else draw();
  }

  function leave() {
    if (state.drag?.split || state.drag?.scroll || state.drag?.ids || state.drag?.entry || state.drag?.levelId) return;
    state.hoverRow = -1;
    state.hoverX = -1;
    state.splitHover = false;
    canvas.style.cursor = "default";
    state.follow = true;
    draw();
  }

  function onWheel(event) {
    event.preventDefault();
    if (state.drag?.levelId) return;
    const point = pointOf(event);
    const delta = wheelUnits(event);
    if (Math.abs(delta) < 0.01) return;
    const dir = delta > 0 ? 1 : -1;
    const volumeRight = Math.max(16, state.bookX - ORDER_GUTTER);
    if (point.x < volumeRight && !event.shiftKey && !event.ctrlKey) {
      state.colWheel += delta;
      if (Math.abs(state.colWheel) >= 0.35 && volumeRight > 16) {
        const wider = state.colWheel > 0;
        state.colWheel = 0;
        const fit = Math.max(1, Math.floor(volumeRight / Math.max(16, state.colW)));
        const maxFit = Math.max(1, Math.floor(volumeRight / 16));
        const next = clamp(wider ? fit - 1 : fit + 1, 1, maxFit);
        const jump = (volumeRight / next - volumeRight / fit) / 3;
        state.colW = clamp(state.colW + jump, 16, volumeRight);
      }
      draw();
      return;
    }
    state.hoverRow = rowAt(point.y);
    if (event.shiftKey) {
      state.scaleTouched = true;
      state.scaleIndex = clamp(state.scaleIndex - dir, 0, SCALES.length - 1);
      storeScale(state.session?.symbol, scaleFactor());
    } else if (event.ctrlKey) {
      state.volSens = clamp(state.volSens * (dir > 0 ? 0.8 : 1.25), 0.25, 8);
    } else if (state.step > 0) {
      let rows = Math.round(delta * 4);
      if (!rows) rows = dir;
      rows = clamp(rows, -24, 24);
      state.follow = false;
      state.center += rows * state.step;
    }
    draw();
  }

  function pointOf(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onSymbolScale(event) {
    const symbol = event.detail?.symbol;
    const factor = Number(event.detail?.factor);
    if (!symbol || symbol !== state.session?.symbol) return;
    const index = SCALES.indexOf(factor);
    if (index < 0 || (state.scaleTouched && state.scaleIndex === index)) return;
    state.scaleTouched = true;
    state.scaleIndex = index;
    draw();
  }

  window.addEventListener("terminal-dom-scale", onSymbolScale);

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", () => {
    finishLevelDrag();
    state.drag = null;
    draw();
  });
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("dblclick", (event) => event.preventDefault());

  return {
    attach,
    draw,
    recenter,
    setScaleFactor,
    captureLook,
    applyLook,
    setStopArmed(armed) {
      if (state.stopArmed === armed) return;
      state.stopArmed = armed;
      draw();
    },
    setProtectArmed(armed) {
      if (state.protectArmed === armed) return;
      state.protectArmed = armed;
      draw();
    },
    setChartLevels(levels) {
      state.chartLevels = Array.isArray(levels) ? levels : [];
      draw();
    },
    get following() {
      return state.follow;
    },
    get scaleText() {
      return `x${scaleFactor()}`;
    },
    get scaleFactor() {
      return scaleFactor();
    },
    get clusterMinutes() {
      return state.clusterMinutes;
    },
    set clusterMinutes(value) {
      state.clusterMinutes = value;
      draw();
    },
    get orderUsdt() {
      return state.orderUsdt;
    },
    set orderUsdt(value) {
      state.orderUsdt = value;
    },
    get autoScale() {
      return state.autoScale;
    },
    set autoScale(value) {
      state.autoScale = value;
    },
    get fullScaleUsd() {
      return state.fullScaleUsd;
    },
    set fullScaleUsd(value) {
      state.fullScaleUsd = value;
    },
    get big1() {
      return state.big1;
    },
    set big1(value) {
      state.big1 = value;
    },
    get big2() {
      return state.big2;
    },
    set big2(value) {
      state.big2 = value;
    },
    get bookInUsd() {
      return state.bookInUsd;
    },
    set bookInUsd(value) {
      state.bookInUsd = value;
    },
    get minimizeVolume() {
      return state.minimizeVolume;
    },
    set minimizeVolume(value) {
      state.minimizeVolume = value;
    },
    get volumeDigits() {
      return state.volumeDigits;
    },
    set volumeDigits(value) {
      state.volumeDigits = clamp(value, 0, 8);
    },
    get rowFont() {
      return state.rowFont;
    },
    set rowFont(value) {
      state.rowFont = clamp(value, 8, 20);
    },
    get shownScaleUsd() {
      return state.shownScaleUsd;
    },
    destroy() {
      window.removeEventListener("terminal-dom-scale", onSymbolScale);
    }
  };
}

function readScaleMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(SCALE_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function savedScale(symbol) {
  if (!symbol) return 0;
  const factor = Number(readScaleMap()[symbol]);
  return SCALES.includes(factor) ? factor : 0;
}

function storeScale(symbol, factor) {
  if (!symbol || !SCALES.includes(factor)) return;
  const map = readScaleMap();
  if (map[symbol] === factor) return;
  map[symbol] = factor;
  try {
    localStorage.setItem(SCALE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new CustomEvent("terminal-dom-scale", { detail: { symbol, factor } }));
}

function protectionLabel(role) {
  if (role === "StopLoss") return "SL";
  if (role === "TakeProfit") return "TP";
  return null;
}

function wheelUnits(event) {
  const raw = -event.deltaY;
  if (event.deltaMode === 1) return raw;
  if (event.deltaMode === 2) return raw * 10;
  return raw / 100;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
