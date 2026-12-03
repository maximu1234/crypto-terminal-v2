/**
 * Phone chart trade layer: lines, badge-only drag, long-press to place.
 * Not mounted on desktop or iPad.
 */

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function orderPrice(order) {
  return num(order?.triggerPrice) || num(order?.price);
}

function isStopOrder(order) {
  if (order?.orderKind === "stop") {
    return true;
  }
  const trigger = num(order?.triggerPrice);
  const type = String(order?.orderType || order?.type || "");
  return trigger > 0 && /market/i.test(type);
}

function sideIsLong(side) {
  const text = String(side || "");
  return text === "Buy" || /long/i.test(text);
}

export function mountMobileTradeLayer(host, api) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("mterm-trade-lines");
  const badges = document.createElement("div");
  badges.className = "mterm-trade-badges";
  host.append(svg, badges);

  let positions = [];
  let orders = [];
  let drag = null;
  let press = null;
  let aimPrice = null;
  let aimPinned = false;

  function formatAim(price) {
    const digits = price >= 1000 ? 2 : price >= 1 ? 4 : 6;
    return price.toLocaleString("en-US", { maximumFractionDigits: digits });
  }

  function showAim(price, pinned) {
    aimPrice = price;
    if (pinned) {
      aimPinned = true;
    }
    paint();
  }

  function clearPreview() {
    if (aimPinned || aimPrice == null) {
      return;
    }
    aimPrice = null;
    paint();
  }

  function clearAim() {
    aimPrice = null;
    aimPinned = false;
    if (svg.isConnected) {
      paint();
    }
  }

  function yOf(price) {
    const y = api.series?.priceToCoordinate?.(price);
    return Number.isFinite(y) ? y : null;
  }

  function priceAt(clientY) {
    const rect = host.getBoundingClientRect();
    const y = clientY - rect.top;
    const price = api.series?.coordinateToPrice?.(y);
    return Number.isFinite(price) ? price : null;
  }

  function paint() {
    const width = host.clientWidth || 0;
    svg.setAttribute("viewBox", `0 0 ${width} ${host.clientHeight || 0}`);
    svg.replaceChildren();
    const previewId = drag?.id;
    const lines = [];

    for (const pos of positions) {
      const entry = num(pos.avgPrice ?? pos.entryPrice);
      const sl = drag?.id === `sl:${pos.symbol}` ? drag.price : num(pos.stopLoss);
      const tp = drag?.id === `tp:${pos.symbol}` ? drag.price : num(pos.takeProfit);
      if (entry > 0) {
        lines.push({ price: entry, color: "#94a3b8" });
      }
      if (sl > 0) {
        lines.push({ price: sl, color: "#f87171" });
      }
      if (tp > 0) {
        lines.push({ price: tp, color: "#4ade80" });
      }
    }
    for (const order of orders) {
      const id = String(order.orderId || order.id || "");
      const price = previewId === `ord:${id}` ? drag.price : orderPrice(order);
      if (price > 0) {
        lines.push({
          price,
          color: sideIsLong(order.side) ? "#22c55e" : "#ef4444",
          dash: isStopOrder(order)
        });
      }
    }

    for (const line of lines) {
      const y = yOf(line.price);
      if (y == null) {
        continue;
      }
      const node = document.createElementNS("http://www.w3.org/2000/svg", "line");
      node.setAttribute("x1", "0");
      node.setAttribute("x2", String(width));
      node.setAttribute("y1", String(y));
      node.setAttribute("y2", String(y));
      node.setAttribute("stroke", line.color);
      node.setAttribute("stroke-width", "1");
      if (line.dash) {
        node.setAttribute("stroke-dasharray", "4 4");
      }
      svg.append(node);
    }

    if (aimPrice > 0) {
      const y = yOf(aimPrice);
      if (y != null) {
        const guide = document.createElementNS("http://www.w3.org/2000/svg", "line");
        guide.setAttribute("x1", "0");
        guide.setAttribute("x2", String(width));
        guide.setAttribute("y1", String(y));
        guide.setAttribute("y2", String(y));
        guide.setAttribute("stroke", "#e7e9ee");
        guide.setAttribute("stroke-width", "1.4");
        guide.setAttribute("stroke-dasharray", "0.8 3.6");
        guide.setAttribute("stroke-linecap", "round");
        const label = formatAim(aimPrice);
        const above = y > 18;
        const textW = Math.max(36, label.length * 6.2);
        const pill = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        pill.setAttribute("x", "6");
        pill.setAttribute("y", above ? String(y - 16) : String(y + 3));
        pill.setAttribute("width", String(textW + 10));
        pill.setAttribute("height", "14");
        pill.setAttribute("rx", "3");
        pill.setAttribute("fill", "rgba(14,16,22,0.9)");
        pill.setAttribute("stroke", "rgba(231,233,238,0.45)");
        pill.setAttribute("stroke-width", "0.6");
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", "11");
        text.setAttribute("y", above ? String(y - 6) : String(y + 13));
        text.setAttribute("fill", "#e7e9ee");
        text.setAttribute("font-size", "10");
        text.setAttribute("font-family", "system-ui, sans-serif");
        text.textContent = label;
        svg.append(guide, pill, text);
      }
    }

    if (drag?.badge?.isConnected) {
      const y = yOf(drag.price);
      if (y != null) {
        drag.badge.style.top = `${y}px`;
      }
      return;
    }

    badges.replaceChildren();
    for (const pos of positions) {
      const long = sideIsLong(pos.side || pos.positionSide);
      addBadge(num(pos.avgPrice ?? pos.entryPrice), long ? "Long" : "Short", long, {
        kind: "close",
        symbol: pos.symbol
      });
      addBadge(num(pos.stopLoss), "SL", false, { kind: "sl", position: pos });
      addBadge(num(pos.takeProfit), "TP", true, { kind: "tp", position: pos });
    }
    for (const order of orders) {
      const id = String(order.orderId || order.id || "");
      const long = sideIsLong(order.side);
      const label = isStopOrder(order) ? (long ? "Buy Stop" : "Sell Stop") : (long ? "Buy Limit" : "Sell Limit");
      addBadge(orderPrice(order), label, long, { kind: "order", order, id });
    }
  }

  function addBadge(price, label, long, meta) {
    if (!(price > 0)) {
      return;
    }
    const y = yOf(price);
    if (y == null) {
      return;
    }
    const badge = document.createElement("div");
    badge.className = `mterm-badge ${long ? "is-long" : "is-short"}`;
    badge.style.top = `${y}px`;
    badge.dataset.kind = meta.kind;
    const text = document.createElement("span");
    text.textContent = label;
    badge.append(text);
    if (meta.kind === "close" || meta.kind === "order") {
      const close = document.createElement("button");
      close.type = "button";
      close.className = "mterm-badge-x";
      close.textContent = "×";
      close.dataset.act = meta.kind === "close" ? "close" : "cancel";
      badge.append(close);
    }
    badge.__meta = meta;
    badges.append(badge);
  }

  function onPointerDown(event) {
    if (event.button != null && event.button !== 0) {
      return;
    }
    const badge = event.target.closest?.(".mterm-badge");
    if (!badge || !badges.contains(badge)) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (event.target.closest?.(".mterm-badge-x")) {
      const meta = badge.__meta;
      if (meta?.kind === "close") {
        void api.onClose?.(meta.symbol);
      } else if (meta?.kind === "order") {
        void api.onCancel?.(meta.order);
      }
      return;
    }
    if (metaKind(badge) === "close") {
      return;
    }
    const price = priceAt(event.clientY);
    if (price == null) {
      return;
    }
    drag = {
      id: dragId(badge),
      badge,
      meta: badge.__meta,
      price,
      start: price
    };
    badge.setPointerCapture?.(event.pointerId);
  }

  function metaKind(badge) {
    return badge?.__meta?.kind || "";
  }

  function dragId(badge) {
    const meta = badge.__meta || {};
    if (meta.kind === "sl" || meta.kind === "tp") {
      return `${meta.kind}:${meta.position?.symbol || ""}`;
    }
    return `ord:${meta.id || ""}`;
  }

  function onPointerMove(event) {
    if (!drag) {
      return;
    }
    const price = priceAt(event.clientY);
    if (price == null || price <= 0) {
      return;
    }
    drag.price = price;
    paint();
  }

  async function onPointerUp() {
    const current = drag;
    drag = null;
    if (!current) {
      return;
    }
    try {
      if (current.meta.kind === "sl" || current.meta.kind === "tp") {
        await api.onMoveStop?.(current.meta.position, current.meta.kind, current.price);
      } else if (current.meta.kind === "order") {
        await api.onMoveOrder?.(current.meta.order, current.price);
      }
    } catch (err) {
      window.alert(err?.message || "Не удалось перенести");
    }
    paint();
  }

  const HOLD_MS = 700;
  const HOLD_SLOP = 14;

  function onHostDown(event) {
    if (event.target.closest?.(".mterm-badge, button, a, input, textarea, .draw-style-float, .draw-popover")) {
      return;
    }
    if (api.drawToolActive?.()) {
      return;
    }
    if (api.drawingAt?.(event.clientX, event.clientY)) {
      return;
    }
    const price = priceAt(event.clientY);
    if (price == null) {
      return;
    }
    if (!aimPinned) {
      showAim(price, false);
    }
    press = {
      x: event.clientX,
      y: event.clientY,
      price,
      timer: setTimeout(() => {
        const held = press;
        press = null;
        if (!held) {
          return;
        }
        showAim(held.price, true);
        api.onLongPress?.(held.price);
      }, HOLD_MS)
    };
  }

  function onHostMove(event) {
    if (!press) {
      return;
    }
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (Math.hypot(dx, dy) > HOLD_SLOP) {
      clearTimeout(press.timer);
      press = null;
      clearPreview();
    }
  }

  function onContextMenu(event) {
    event.preventDefault();
  }

  function onHostUp() {
    if (!press) {
      return;
    }
    clearTimeout(press.timer);
    press = null;
    clearPreview();
  }

  badges.addEventListener("pointerdown", onPointerDown);
  badges.addEventListener("pointermove", onPointerMove);
  badges.addEventListener("pointerup", onPointerUp);
  badges.addEventListener("pointercancel", onPointerUp);
  host.addEventListener("pointerdown", onHostDown, true);
  host.addEventListener("pointermove", onHostMove, true);
  host.addEventListener("pointerup", onHostUp, true);
  host.addEventListener("pointercancel", onHostUp, true);
  host.addEventListener("contextmenu", onContextMenu);
  host.addEventListener("selectstart", onContextMenu);

  let rangeUnsub = null;
  try {
    const handler = () => paint();
    api.chart?.timeScale?.()?.subscribeVisibleLogicalRangeChange?.(handler);
    rangeUnsub = () => {
      api.chart?.timeScale?.()?.unsubscribeVisibleLogicalRangeChange?.(handler);
    };
  } catch {
    rangeUnsub = null;
  }

  return {
    setData(nextPositions, nextOrders) {
      positions = (nextPositions || []).filter((row) => {
        const symbol = String(row?.symbol || "").replace(/\.P$/i, "").toUpperCase();
        return symbol === api.symbol();
      });
      orders = (nextOrders || []).filter((row) => {
        const symbol = String(row?.symbol || api.symbol()).replace(/\.P$/i, "").toUpperCase();
        return symbol === api.symbol() && orderPrice(row) > 0;
      });
      paint();
    },
    paint,
    clearAim,
    destroy() {
      rangeUnsub?.();
      badges.removeEventListener("pointerdown", onPointerDown);
      host.removeEventListener("pointerdown", onHostDown, true);
      host.removeEventListener("pointermove", onHostMove, true);
      host.removeEventListener("pointerup", onHostUp, true);
      host.removeEventListener("pointercancel", onHostUp, true);
      host.removeEventListener("contextmenu", onContextMenu);
      host.removeEventListener("selectstart", onContextMenu);
      svg.remove();
      badges.remove();
    }
  };
}

export function stopKindAllowed(kind, side, price, mark) {
  const long = sideIsLong(side);
  if (!(price > 0) || !(mark > 0)) {
    return "Нет рыночной цены";
  }
  if (kind === "tp" && long && price <= mark) {
    return "Тейк-профит должен быть выше цены";
  }
  if (kind === "tp" && !long && price >= mark) {
    return "Тейк-профит должен быть ниже цены";
  }
  if (kind === "sl" && long && price >= mark) {
    return "Стоп-лосс должен быть ниже цены";
  }
  if (kind === "sl" && !long && price <= mark) {
    return "Стоп-лосс должен быть выше цены";
  }
  return "";
}

export function pendingKinds(price, mark) {
  if (!(mark > 0) || price > mark) {
    return [
      { id: "sell-limit", label: "Sell Limit" },
      { id: "buy-stop", label: "Buy Stop" },
      { id: "sell-stop", label: "Sell Stop" }
    ];
  }
  return [
    { id: "buy-limit", label: "Buy Limit" },
    { id: "sell-stop", label: "Sell Stop" },
    { id: "buy-stop", label: "Buy Stop" }
  ];
}
