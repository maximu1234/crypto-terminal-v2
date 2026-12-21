/**
 * Разворот по стопу: когда стоп закрывает всю позицию,
 * открыть тот же объём в обратную сторону.
 * Стоп и тейк новой сделки берутся из автонастроек, не из закрытой сделки.
 */

export function stopFlipPlanFromPosition(symbol, position) {
  const name = normalizeSymbol(symbol);
  const qty = Math.abs(Number(position?.size));
  const avg = Number(position?.avgPrice);
  const stopLoss = Number(position?.stopLoss);
  const takeProfit = Number(position?.takeProfit) || 0;
  const side = position?.side === "Sell" ? "Sell" : position?.side === "Buy" ? "Buy" : "";
  if (!name || !side || !(qty > 0) || !(avg > 0) || !(stopLoss > 0)) return null;
  return {
    symbol: name,
    side,
    qty,
    avg,
    stopLoss,
    takeProfit,
    filledQty: 0,
    closePrice: 0
  };
}

export function stopFlipAddFill(plan, fill) {
  if (!plan || !fill) return plan;
  const symbol = normalizeSymbol(fill.symbol || plan.symbol);
  if (symbol !== plan.symbol) return plan;
  if (fill.positionSide && fill.positionSide !== plan.side) return plan;
  const closed = Number(fill.closedSize);
  if (!(closed > 0)) return plan;
  const execId = String(fill.execId || "").trim();
  const seen = Array.isArray(plan.seenExecIds) ? plan.seenExecIds : [];
  if (execId && seen.includes(execId)) return plan;
  const closePrice = Number(fill.closePrice);
  return {
    ...plan,
    filledQty: (Number(plan.filledQty) || 0) + closed,
    closePrice: closePrice > 0 ? closePrice : plan.closePrice || 0,
    seenExecIds: execId ? seen.concat(execId) : seen
  };
}

/** Пока стоп не закрыл почти весь объём, разворота нет. */
export function stopFlipReverseOrder(plan) {
  const need = Number(plan?.qty);
  const got = Number(plan?.filledQty);
  if (!(need > 0) || !(got + 1e-8 >= need * 0.99)) return null;
  const price = Number(plan.closePrice) > 0 ? Number(plan.closePrice) : Number(plan.avg);
  if (!(price > 0)) return null;
  return {
    symbol: plan.symbol,
    side: plan.side === "Sell" ? "Buy" : "Sell",
    qty: need,
    volumeUsdt: need * price
  };
}

function normalizeSymbol(symbol) {
  return String(symbol || "")
    .replace(/\.P$/i, "")
    .replace(/[\s/]/g, "")
    .toUpperCase();
}
