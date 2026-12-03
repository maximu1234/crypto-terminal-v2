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

export function mountMobileRsiPane(host, getCandles) {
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
    const closes = candles.map((bar) => Number(bar?.close)).filter((n) => Number.isFinite(n) && n > 0);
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

    const finite = values.map((v, i) => (v == null ? null : i)).filter((i) => i != null);
    if (finite.length > 1) {
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      finite.forEach((index, n) => {
        const x = (index / (values.length - 1)) * width;
        const y = yOf(values[index]);
        if (n === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      ctx.stroke();
      const last = values[finite[finite.length - 1]];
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
