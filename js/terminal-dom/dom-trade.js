/**
 * Жест и вид заявки — из стакана. На Bybit уходит тот же путь,
 * что у графика Терминала: placeOrder, openPosition, trading-stop.
 */
import { openWidgetMarketPosition } from "../trade/bybit/market-entry.js?v=8ecfeb34";
import {
  getCachedPosition,
  listCachedPositionsForSymbol,
  removeTradePositionFromCache,
  upsertTradePositionInCache
} from "../trade/bybit/positions-cache.js?v=bb80aa1a";
import { listCachedOpenOrders } from "../trade/bybit/chart-orders.js?v=5131e88c";
import {
  formatUnits,
  parsePriceUnits,
  unitsToNumber
} from "./price-math.js?v=40d387cb";

export function createDomTrade(getSymbol) {
  let optimistic = [];
  let seq = 0;

  function api() {
    return window.cryptoTerminalDesktop?.trading || null;
  }

  function priceText(units) {
    return formatUnits(units, 8).replace(/0+$/, "").replace(/\.$/, "");
  }

  function readAccount() {
    const symbol = getSymbol();
    const position = positionOf(symbol);
    const orders = [];
    const qty = signedQty(position);
    const avg = parsePriceUnits(position?.avgPrice || 0);
    if (position && Number(position.stopLoss) > 0) {
      orders.push(mark("pos-sl", qty > 0 ? "Sell" : "Buy", position.stopLoss, Math.abs(qty), "StopLoss"));
    }
    if (position && Number(position.takeProfit) > 0) {
      orders.push(mark("pos-tp", qty > 0 ? "Sell" : "Buy", position.takeProfit, Math.abs(qty), "TakeProfit"));
    }
    for (const order of listCachedOpenOrders(symbol)) {
      const role = order.orderKind === "stop" ? "Stop" : "Limit";
      orders.push(mark(
        String(order.orderId),
        order.side === "Sell" ? "Sell" : "Buy",
        order.price,
        Number(order.qty) || 0,
        role
      ));
    }
    for (const extra of optimistic) {
      if (orders.some((order) => sameOrder(order, extra))) continue;
      orders.push(extra);
    }
    return {
      positionQty: qty,
      averageUnits: avg,
      orders,
      volumeUsdt: Math.abs(qty) * unitsToNumber(avg),
      seq
    };
  }

  async function handle(command, usdt) {
    const symbol = getSymbol();
    const trading = api();
    if (!symbol || !trading) {
      window.alert("Торговля доступна только в десктоп-приложении.");
      return;
    }
    const stake = command.usdt > 0 ? command.usdt : usdt;
    try {
      if (command.type === "market") {
        await openWidgetMarketPosition({
          symbol,
          side: command.side,
          volumeUsdt: stake
        });
      } else if (command.type === "limit" || command.type === "stop") {
        const kind = `${command.side === "Sell" ? "sell" : "buy"}-${command.type === "stop" ? "stop" : "limit"}`;
        remember(command, stake, command.type === "stop" ? "Stop" : "Limit");
        const result = await trading.placeOrder({
          symbol,
          kind,
          price: Number(priceText(command.units)),
          volumeUsdt: stake,
          markPrice: markPrice()
        });
        if (result?.ok === false) {
          forget(command);
          window.alert(result.message || "Не удалось выставить ордер");
        }
      } else if (command.type === "stop-loss" || command.type === "take-profit") {
        const target = command.type === "stop-loss" ? "sl" : "tp";
        const price = Number(priceText(command.units));
        const result = await trading.setPositionStop(symbol, target, price);
        if (result?.ok === false) window.alert(result.message || "Не удалось поставить защиту");
        else rememberStop(symbol, target, price);
      } else if (command.type === "cancel") {
        await cancelIds(symbol, command.ids, trading);
      } else if (command.type === "move") {
        await moveIds(symbol, command.ids, command.units, trading);
      } else if (command.type === "close") {
        await closeSymbol(symbol, trading);
      }
    } catch (error) {
      window.alert(error?.message || "Не удалось отправить заявку");
    }
    window.dispatchEvent(new CustomEvent("trade-orders-refresh"));
    window.dispatchEvent(new CustomEvent("trade-book-refresh"));
    seq += 1;
  }

  function remember(command, stake, role) {
    const price = unitsToNumber(command.units);
    const qty = price > 0 ? stake / price : 0;
    optimistic.push({
      id: `opt-${seq}`,
      side: command.side,
      units: command.units,
      qty: Math.abs(qty),
      role
    });
    seq += 1;
  }

  function forget(command) {
    const units = command.units;
    optimistic = optimistic.filter((order) => order.units !== units || order.side !== command.side);
  }

  async function cancelIds(symbol, ids, trading) {
    const list = ids || [];
    if (list.includes("pos-sl")) {
      const result = await trading.cancelPositionStop(symbol, "sl");
      if (result?.ok !== false) rememberStop(symbol, "sl", 0);
    }
    if (list.includes("pos-tp")) {
      const result = await trading.cancelPositionStop(symbol, "tp");
      if (result?.ok !== false) rememberStop(symbol, "tp", 0);
    }
    for (const id of list) {
      if (id === "pos-sl" || id === "pos-tp" || String(id).startsWith("opt-")) continue;
      await trading.cancelOrder(symbol, id);
    }
    optimistic = optimistic.filter((order) => !list.includes(order.id));
  }

  async function moveIds(symbol, ids, units, trading) {
    const price = Number(priceText(units));
    if (ids.includes("pos-sl")) {
      const result = await trading.setPositionStop(symbol, "sl", price);
      if (result?.ok !== false) rememberStop(symbol, "sl", price);
    }
    if (ids.includes("pos-tp")) {
      const result = await trading.setPositionStop(symbol, "tp", price);
      if (result?.ok !== false) rememberStop(symbol, "tp", price);
    }
    for (const id of ids) {
      if (id === "pos-sl" || id === "pos-tp") continue;
      const order = listCachedOpenOrders(symbol).find((row) => String(row.orderId) === String(id));
      if (!order) continue;
      await trading.amendOrder({
        symbol,
        orderId: order.orderId,
        price,
        orderKind: order.orderKind,
        qty: order.qty,
        quantity: order.qty,
        markPrice: markPrice()
      });
    }
  }

  async function closeSymbol(symbol, trading) {
    const matches = listCachedPositionsForSymbol(symbol);
    if (matches.length > 1) {
      window.alert("По символу открыты long и short. Закройте нужную сторону в панели позиций.");
      return;
    }
    const cached = matches[0] || getCachedPosition(symbol);
    if (!cached) return;
    const options = {
      positionSide: cached.positionSide,
      side: cached.side,
      position: cached
    };
    const result = await trading.closePosition(symbol, options);
    if (result?.ok === false) {
      window.alert(result.message || "Не удалось закрыть позицию");
      return;
    }
    removeTradePositionFromCache(symbol, options);
    window.dispatchEvent(new CustomEvent("trade-open-positions-changed"));
  }

  function rememberStop(symbol, target, price) {
    const position = getCachedPosition(symbol);
    if (!position) return;
    const next = { ...position, _optimistic: false };
    if (target === "sl") next.stopLoss = price;
    else next.takeProfit = price;
    upsertTradePositionInCache(next);
    window.dispatchEvent(new CustomEvent("trade-open-positions-changed"));
  }

  function markPrice() {
    const position = positionOf(getSymbol());
    const mark = Number(position?.markPrice);
    return Number.isFinite(mark) && mark > 0 ? mark : undefined;
  }

  function bump() {
    optimistic = optimistic.filter((order) => {
      const live = listCachedOpenOrders(getSymbol());
      return !live.some((row) => sameOrder(mark(
        row.orderId,
        row.side,
        row.price,
        row.qty,
        row.orderKind === "stop" ? "Stop" : "Limit"
      ), order));
    });
    seq += 1;
  }

  return { readAccount, handle, bump };
}

function positionOf(symbol) {
  if (!symbol) return null;
  return getCachedPosition(symbol);
}

function signedQty(position) {
  const size = Number(position?.size);
  if (!Number.isFinite(size) || size === 0) return 0;
  return position.side === "Sell" ? -Math.abs(size) : Math.abs(size);
}

function mark(id, side, price, qty, role) {
  return {
    id: String(id),
    side,
    units: parsePriceUnits(price),
    qty: Math.abs(Number(qty) || 0),
    role
  };
}

function sameOrder(live, extra) {
  return live.side === extra.side
    && live.role === extra.role
    && Math.abs(live.units - extra.units) <= 100;
}
