/**
 * One RSI pane for the phone terminal. Does not mount the desktop indicator host.
 */

function wilderRsi(closes, period) {
  const out = new Array(closes.length).fill(null);
  if (closes.length <= period) {
    return out;
  }
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i += 1) {
    const delta = closes[i] - closes[i - 1];
    if (delta >= 0) {
      gain += delta;
    } else {
      loss -= delta;
    }
  }
  gain /= period;
  loss /= period;
  out[period] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  for (let i = period + 1; i < closes.length; i += 1) {
    const delta = closes[i] - closes[i - 1];
    const up = delta > 0 ? delta : 0;
    const down = delta < 0 ? -delta : 0;
    gain = (gain * (period - 1) + up) / period;
    loss = (loss * (period - 1) + down) / period;
    out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
  }
  return out;
}

export function mountMobileRsiPane(host, getCandles, timeToX) {
  const canvas = document.createElement("canvas");
  canvas.className = "mterm-rsi-canvas";
  host.replaceChildren(canvas);
  const ctx = canvas.getContext("2d");
  let visible = false;

  function paint() {
    if (!visible || !ctx) {
      return;
    }
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#10141c";
    ctx.fillRect(0, 0, width, height);

    const candles = getCandles?.() || [];
    let end = candles.length;
    while (end > 0) {
      const close = Number(candles[end - 1]?.close);
      if (Number.isFinite(close) && close > 0) {
        break;
      }
      end -= 1;
    }
    const closes = [];
    for (let i = 0; i < end; i += 1) {
      const close = Number(candles[i]?.close);
      closes.push(Number.isFinite(close) && close > 0 ? close : closes[closes.length - 1] || close || 0);
    }
    const values = wilderRsi(closes, 14);
    const pad = 4;
    const plotH = height - pad * 2;
    const yOf = (v) => pad + ((100 - v) / 100) * plotH;

    ctx.strokeStyle = "rgba(120,130,150,0.35)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    for (const level of [30, 70]) {
      const y = yOf(level);
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "#a78bfa";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    let started = false;
    let last = null;
    for (let i = 0; i < end; i += 1) {
      const value = values[i];
      if (value == null) {
        continue;
      }
      const x = timeToX?.(candles[i]?.time);
      if (!Number.isFinite(x)) {
        continue;
      }
      const y = yOf(value);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
      last = value;
    }
    if (started) {
      ctx.stroke();
      ctx.fillStyle = "#c4b5fd";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText(`RSI 14  ${last.toFixed(1)}`, 6, 14);
    }
  }

  return {
    paint,
    setVisible(next) {
      visible = !!next;
      host.hidden = !visible;
      if (visible) {
        paint();
      }
    },
    isVisible() {
      return visible;
    }
  };
}
