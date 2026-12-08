/**
 * Шапка и три коробки вокруг лестницы.
 * Объём сделки берётся из пресетов Терминала сверху, не из кнопок под стаканом.
 * Компактный режим — для страницы нескольких стаканов: крестик и узкий тикер.
 */
import { createDomLadder } from "./dom-ladder.js?v=f35d881b";
import {
  compactUsd,
  percentText,
  unitsToNumber,
  VOLUME_FRAMES,
  volumeFrameLabel
} from "./price-math.js?v=a12a175e";

const BID = "#14C784";
const ASK = "#F6465D";
const MUTED = "#8B93A1";
const LONG = "#1E8F4E";
const SHORT = "#C4473A";

export function createDomView(host, hooks) {
  const compact = !!hooks.compact;
  let seenSequence = -1;
  let seenFollow = true;
  let popover = null;

  const root = document.createElement("div");
  root.className = "terminal-dom-root";
  if (compact) root.classList.add("terminal-dom-root--compact");

  const header = document.createElement("div");
  header.className = "terminal-dom-header";
  const titleRow = document.createElement("div");
  titleRow.className = "terminal-dom-title";
  const symbolEl = document.createElement("span");
  symbolEl.className = "terminal-dom-symbol";
  const changeEl = document.createElement("span");
  changeEl.className = "terminal-dom-change";
  titleRow.append(symbolEl, changeEl);
  let volumeSlot = null;
  if (compact) {
    volumeSlot = document.createElement("div");
    volumeSlot.className = "books-volume-slot";
    titleRow.append(volumeSlot);
  }
  if (compact && hooks.onClose) {
    const close = document.createElement("button");
    close.type = "button";
    close.className = "terminal-dom-close";
    close.textContent = "×";
    close.title = "Убрать стакан";
    close.addEventListener("click", (event) => {
      event.stopPropagation();
      hooks.onClose();
    });
    titleRow.append(close);
  }

  const tools = document.createElement("div");
  tools.className = "terminal-dom-tools";
  const centerBtn = toolButton("центр", "tf");
  centerBtn.hidden = true;
  const gearBtn = toolButton("⚙", "tool");
  const scaleBtn = toolButton("x1", "tf");
  const frameBtn = toolButton("5м", "tf");
  tools.append(centerBtn, gearBtn, scaleBtn, frameBtn);
  header.append(titleRow, tools);

  const canvas = document.createElement("canvas");
  canvas.className = "terminal-dom-ladder";

  const foot = document.createElement("div");
  foot.className = "terminal-dom-foot";
  const stats = document.createElement("div");
  stats.className = "terminal-dom-stats";
  const token = statBox();
  const usd = statBox();
  const pnl = statBox();
  stats.append(token.box, usd.box, pnl.box);
  paintStat(token, "0", false, true);
  paintStat(usd, "0 $", false, true);
  paintStat(pnl, "0 $", false, true);

  foot.append(stats);
  root.append(header, canvas, foot);
  host.append(root);

  const ladder = createDomLadder(canvas, {
    onCommand: hooks.onCommand,
    onBookWidth: compact ? null : hooks.onBookWidth,
    onChartLevelMove: hooks.onChartLevelMove,
    compact
  });

  root.addEventListener("pointerenter", () => hooks.onActivate?.());
  centerBtn.addEventListener("click", () => ladder.recenter());
  scaleBtn.addEventListener("click", () => openScaleMenu(scaleBtn));
  frameBtn.addEventListener("click", () => openFrameMenu(frameBtn));
  gearBtn.addEventListener("click", () => openSettings(gearBtn));

  function pulse() {
    if (root.offsetParent == null && root.getClientRects().length === 0) return;
    const frame = ladderFrame();
    const seq = frame?.sequence ?? -1;
    const follow = ladder.following;
    if (seq === seenSequence && follow === seenFollow) {
      scaleBtn.textContent = ladder.scaleText;
      return;
    }
    const dataChanged = seq !== seenSequence;
    seenFollow = follow;
    centerBtn.hidden = follow;
    scaleBtn.textContent = ladder.scaleText;
    if (dataChanged) ladder.draw();
    if (dataChanged && frame) sync(frame);
    seenSequence = seq;
  }

  function sync(frame) {
    const pct = percentText(frame.changePercent || 0);
    if (changeEl.textContent !== pct) {
      changeEl.textContent = pct;
      changeEl.style.color = frame.changePercent >= 0 ? BID : ASK;
    }
    if (!frame.positionQty || !(frame.lastUnits > 0)) {
      paintStat(token, "0", false, true);
      paintStat(usd, "0 $", false, true);
      paintStat(pnl, "0 $", false, true);
      return;
    }
    const last = unitsToNumber(frame.lastUnits);
    const avg = unitsToNumber(frame.averageUnits);
    const pnlValue = (last - avg) * frame.positionQty;
    const notional = frame.positionQty * last;
    const longSide = frame.positionQty > 0;
    paintStat(token, tokenText(Math.abs(frame.positionQty)), true, longSide);
    paintStat(usd, dollarText(Math.abs(notional)), true, longSide);
    paintStat(pnl, dollarText(pnlValue), true, pnlValue >= 0);
  }

  function attach(session) {
    ladder.attach(session);
    symbolEl.textContent = session.symbol;
    seenSequence = -1;
    seenFollow = true;
  }

  function setVolumeFrame(minutes) {
    const label = volumeFrameLabel(minutes);
    const chosen = VOLUME_FRAMES.some(([, value]) => value === minutes) ? minutes : 5;
    ladder.clusterMinutes = chosen;
    frameBtn.textContent = volumeFrameLabel(chosen);
    if (label) frameBtn.textContent = label;
  }

  function captureLook() {
    return ladder.captureLook();
  }

  function applyLook(look) {
    ladder.applyLook(look || {});
    setVolumeFrame(ladder.clusterMinutes);
  }

  function openScaleMenu(anchor) {
    const menu = menuShell(64);
    for (const factor of [1, 2, 5, 10, 25]) {
      menu.append(menuItem(String(factor), factor === ladder.scaleFactor, () => {
        ladder.setScaleFactor(factor);
        scaleBtn.textContent = ladder.scaleText;
        closePopover();
        hooks.onLook?.();
      }));
    }
    showPopover(anchor, menu, "below");
  }

  function openFrameMenu(anchor) {
    const menu = menuShell(72);
    for (const [label, minutes] of VOLUME_FRAMES) {
      menu.append(menuItem(label, minutes === ladder.clusterMinutes, () => {
        setVolumeFrame(minutes);
        closePopover();
        hooks.onLook?.();
      }));
    }
    showPopover(anchor, menu, "below");
  }

  function openSettings(anchor) {
    const frame = ladderFrame();
    const last = unitsToNumber(frame?.lastUnits || 0);
    const scaleUsd = ladder.autoScale && ladder.shownScaleUsd > 0 ? ladder.shownScaleUsd : ladder.fullScaleUsd;
    const panel = document.createElement("div");
    panel.className = "terminal-dom-settings";
    panel.append(
      toggleRow("Автозаполнение", ladder.autoScale, (value) => {
        ladder.autoScale = value;
        ladder.draw();
        hooks.onLook?.();
      }),
      moneyRow("Объем полной шкалы", scaleUsd, last, (usd) => {
        ladder.autoScale = false;
        ladder.fullScaleUsd = usd;
        ladder.draw();
        hooks.onLook?.();
      }),
      moneyRow("Крупный объем 1", ladder.big1, last, (usd) => {
        ladder.big1 = usd;
        ladder.draw();
        hooks.onLook?.();
      }, true),
      moneyRow("Крупный объем 2", ladder.big2, last, (usd) => {
        ladder.big2 = usd;
        ladder.draw();
        hooks.onLook?.();
      }, true),
      toggleRow("Стакан в $", ladder.bookInUsd, (value) => {
        ladder.bookInUsd = value;
        ladder.draw();
        hooks.onLook?.();
      }),
      toggleRow("Минимизировать объем", ladder.minimizeVolume, (value) => {
        ladder.minimizeVolume = value;
        ladder.draw();
        hooks.onLook?.();
      })
    );
    const digits = document.createElement("input");
    digits.className = "terminal-dom-money";
    digits.value = String(ladder.volumeDigits);
    const applyDigits = () => {
      const value = Number.parseInt(digits.value, 10);
      if (!Number.isFinite(value)) return;
      ladder.volumeDigits = value;
      digits.value = String(ladder.volumeDigits);
      ladder.draw();
      hooks.onLook?.();
    };
    digits.addEventListener("change", applyDigits);
    digits.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      applyDigits();
      event.preventDefault();
    });
    panel.append(fieldRow("Кол-во знаков после запятой", digits), rowHeight());
    showPopover(anchor, panel, "left");
  }

  function rowHeight() {
    const row = document.createElement("div");
    row.className = "terminal-dom-setting";
    const label = document.createElement("span");
    label.textContent = "Высота строки";
    const value = document.createElement("span");
    value.className = "terminal-dom-step-value";
    value.textContent = String(ladder.rowFont);
    const minus = stepButton("–");
    const plus = stepButton("+");
    const set = (next) => {
      ladder.rowFont = next;
      value.textContent = String(ladder.rowFont);
      ladder.draw();
      hooks.onLook?.();
    };
    minus.addEventListener("click", () => set(ladder.rowFont - 1));
    plus.addEventListener("click", () => set(ladder.rowFont + 1));
    row.append(label, minus, value, plus);
    return row;
  }

  function ladderFrame() {
    return hooks.frame?.() || null;
  }

  function destroy() {
    closePopover();
    ladder.destroy?.();
    root.remove();
  }

  return {
    root,
    volumeSlot,
    pulse,
    attach,
    destroy,
    captureLook,
    applyLook,
    setStopArmed: (armed) => ladder.setStopArmed(armed),
    setProtectArmed: (armed) => ladder.setProtectArmed(armed),
    setChartLevels: (levels) => ladder.setChartLevels(levels),
    redraw: () => ladder.draw()
  };

  function showPopover(anchor, node, place) {
    closePopover();
    const layer = document.createElement("div");
    layer.className = "terminal-dom-popover";
    layer.append(node);
    document.body.append(layer);
    const rect = anchor.getBoundingClientRect();
    const box = layer.getBoundingClientRect();
    let left = rect.right - box.width;
    let top = rect.bottom + 4;
    if (place === "above") top = rect.top - box.height - 4;
    if (place === "left") {
      left = rect.left - box.width - 6;
      top = rect.bottom + 4;
    }
    left = Math.max(8, Math.min(left, window.innerWidth - box.width - 8));
    top = Math.max(8, Math.min(top, window.innerHeight - box.height - 8));
    layer.style.left = `${Math.round(left)}px`;
    layer.style.top = `${Math.round(top)}px`;
    const onPointer = (event) => {
      if (layer.contains(event.target)) return;
      closePopover();
    };
    const onKey = (event) => {
      if (event.key === "Escape") closePopover();
    };
    setTimeout(() => {
      document.addEventListener("pointerdown", onPointer, true);
      document.addEventListener("keydown", onKey, true);
    }, 0);
    popover = {
      layer,
      onPointer,
      onKey,
      apply: null
    };
  }

  function closePopover() {
    if (!popover) return;
    popover.apply?.();
    document.removeEventListener("pointerdown", popover.onPointer, true);
    document.removeEventListener("keydown", popover.onKey, true);
    popover.layer.remove();
    popover = null;
  }
}

function toolButton(text, kind) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `terminal-dom-${kind}`;
  button.textContent = text;
  return button;
}

function statBox() {
  const box = document.createElement("div");
  box.className = "terminal-dom-stat";
  const text = document.createElement("span");
  box.append(text);
  return { box, text };
}

function paintStat(slot, value, hot, up) {
  slot.text.textContent = value;
  slot.text.style.color = hot ? "#FFFFFF" : MUTED;
  slot.box.style.background = hot ? (up ? LONG : SHORT) : "#1A2030";
}

function tokenText(qty) {
  const abs = Math.abs(qty);
  const body = abs === 0 ? "0"
    : abs >= 1000 ? compactUsd(abs)
      : abs >= 1 ? trimNumber(abs)
        : abs.toFixed(5).replace(/0+$/, "").replace(/\.$/, "");
  return qty < 0 ? `-${body}` : body;
}

function dollarText(value) {
  const abs = Math.abs(value);
  const body = abs >= 1000 ? compactUsd(abs) : abs >= 100 ? abs.toFixed(0) : trimNumber(abs);
  return `${value < 0 ? "-" : ""}${body} $`;
}

function trimNumber(value) {
  return value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

function menuShell(width) {
  const menu = document.createElement("div");
  menu.className = "terminal-dom-menu";
  menu.style.width = `${width}px`;
  return menu;
}

function menuItem(text, current, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "terminal-dom-menu-item";
  button.classList.toggle("is-current", current);
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function toggleRow(title, value, onChange) {
  const row = document.createElement("label");
  row.className = "terminal-dom-setting";
  const text = document.createElement("span");
  text.textContent = title;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = value;
  input.addEventListener("change", () => onChange(input.checked));
  row.append(text, input);
  return row;
}

function moneyRow(title, usd, last, onChange, allowClear) {
  const row = document.createElement("div");
  row.className = "terminal-dom-setting";
  const text = document.createElement("span");
  text.textContent = title;
  const qty = last > 0 && usd > 0 ? usd / last : 0;
  const qtyBox = moneyBox(qty > 0 ? trimNumber(qty) : "");
  const usdBox = moneyBox(usd > 0 ? trimNumber(usd) : "");
  let sync = false;
  qtyBox.addEventListener("change", () => {
    if (sync) return;
    const coins = readMoney(qtyBox.value);
    const next = last > 0 ? coins * last : coins;
    sync = true;
    usdBox.value = next > 0 ? trimNumber(next) : "";
    sync = false;
    onChange(next);
  });
  usdBox.addEventListener("change", () => {
    if (sync) return;
    const money = readMoney(usdBox.value);
    sync = true;
    qtyBox.value = last > 0 && money > 0 ? trimNumber(money / last) : "";
    sync = false;
    onChange(money);
  });
  row.append(text);
  if (allowClear) {
    const clear = stepButton("–");
    clear.addEventListener("click", () => {
      qtyBox.value = "";
      usdBox.value = "";
      onChange(0);
    });
    row.append(clear);
  }
  row.append(qtyBox, usdBox);
  return row;
}

function fieldRow(title, control) {
  const row = document.createElement("div");
  row.className = "terminal-dom-setting";
  const text = document.createElement("span");
  text.textContent = title;
  row.append(text, control);
  return row;
}

function moneyBox(value) {
  const input = document.createElement("input");
  input.className = "terminal-dom-money";
  input.value = value;
  return input;
}

function stepButton(text) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "terminal-dom-step";
  button.textContent = text;
  return button;
}

function readMoney(text) {
  const raw = String(text || "").trim().replace(/^\$/, "").replace(/\s/g, "").replace(",", ".");
  if (!raw) return 0;
  const value = Number(raw);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}
