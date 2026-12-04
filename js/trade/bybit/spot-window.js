/**
 * Окно спота Bybit: баланс монеты, рыночная покупка за USDT,
 * рыночная продажа целиком или частью. Фьючерсы не трогает.
 */
import {
  getActiveTradeVolumeUsdt
} from "./volume-presets.js?v=7d0ef0d1";

let overlay = null;

function tradingApi() {
  return window.cryptoTerminalDesktop?.trading;
}

function normalizeSymbol(symbol) {
  return String(symbol || "")
    .replace(/\.P$/i, "")
    .trim()
    .toUpperCase();
}

function formatCoin(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n === 0) {
    return "0";
  }
  const digits = Math.abs(n) >= 1 ? 6 : 8;
  return n.toLocaleString("en-US", {
    maximumFractionDigits: digits
  });
}

function formatUsd(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    return "0.00 $";
  }
  return `${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} $`;
}

function readAmount(input) {
  const n = Number(String(input?.value || "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function openSpotWindow(options = {}) {
  const readSymbol = () => {
    const raw = typeof options.getSymbol === "function"
      ? options.getSymbol()
      : options.symbol;
    return normalizeSymbol(raw);
  };
  const readVolume = () => {
    if (typeof options.getVolumeUsdt === "function") {
      const n = Number(options.getVolumeUsdt());
      if (Number.isFinite(n) && n > 0) {
        return n;
      }
    }
    return Number(getActiveTradeVolumeUsdt(readSymbol())) || 0;
  };

  if (overlay?.isConnected) {
    overlay.spotReload?.(readSymbol(), readVolume());
    return;
  }

  overlay = document.createElement("div");
  overlay.className = "trade-spot-window";
  overlay.innerHTML = `
    <div class="trade-spot-window-card" role="dialog" aria-modal="true" aria-labelledby="trade-spot-title">
      <header class="trade-spot-window-head">
        <h2 id="trade-spot-title">Спот</h2>
        <button type="button" class="trade-spot-window-close" data-role="close" aria-label="Закрыть">×</button>
      </header>
      <p class="trade-spot-window-balance" data-role="balance">Загрузка…</p>
      <p class="trade-spot-window-usd" data-role="usd"></p>
      <label class="trade-spot-window-field">
        <span>Купить на</span>
        <input type="number" min="0" step="any" inputmode="decimal" data-role="buy-usdt" />
        <span>USDT</span>
      </label>
      <button type="button" class="trade-spot-window-buy" data-role="buy">Купить</button>
      <label class="trade-spot-window-field">
        <span>Продать</span>
        <input type="number" min="0" step="any" inputmode="decimal" data-role="sell-qty" />
        <span data-role="base">монет</span>
      </label>
      <label class="trade-spot-unit">
        <input type="checkbox" data-role="sell-usd" />
        <span>В долларах</span>
      </label>
      <div class="trade-spot-scale">
        <input type="range" min="0" max="100" step="1" value="0" data-role="sell-pct" aria-label="Доля монет на споте" />
        <div class="trade-spot-scale-marks" aria-hidden="true">
          <i data-pct="25"></i>
          <i data-pct="50"></i>
          <i data-pct="75"></i>
        </div>
      </div>
      <div class="trade-spot-window-sell-row">
        <button type="button" data-role="half">Половина</button>
        <button type="button" data-role="all">Всё</button>
        <button type="button" class="trade-spot-window-sell" data-role="sell">Продать</button>
      </div>
      <p class="trade-spot-window-note" data-role="note"></p>
    </div>
  `;
  document.body.appendChild(overlay);

  const card = overlay.querySelector(".trade-spot-window-card");
  const title = overlay.querySelector("#trade-spot-title");
  const balanceEl = overlay.querySelector('[data-role="balance"]');
  const usdEl = overlay.querySelector('[data-role="usd"]');
  const buyInput = overlay.querySelector('[data-role="buy-usdt"]');
  const sellInput = overlay.querySelector('[data-role="sell-qty"]');
  const baseEl = overlay.querySelector('[data-role="base"]');
  const usdCheck = overlay.querySelector('[data-role="sell-usd"]');
  const slider = overlay.querySelector('[data-role="sell-pct"]');
  const noteEl = overlay.querySelector('[data-role="note"]');
  const buttons = [
    overlay.querySelector('[data-role="buy"]'),
    overlay.querySelector('[data-role="sell"]'),
    overlay.querySelector('[data-role="half"]'),
    overlay.querySelector('[data-role="all"]')
  ];

  let symbol = readSymbol();
  let holding = null;
  let busy = false;
  let sellInUsd = false;
  let syncingSell = false;

  function setNote(text) {
    noteEl.textContent = text || "";
  }

  function setBusy(next) {
    busy = next;
    const locked = next || holding?.available === false;
    for (const button of buttons) {
      button.disabled = locked;
    }
    slider.disabled = locked || !(Number(holding?.qty) > 0);
    usdCheck.disabled = locked;
  }

  function coinTotal() {
    return Number(holding?.qty || 0);
  }

  function usdTotal() {
    return Number(holding?.usd || 0);
  }

  function writeSellFromPercent(pct) {
    const part = Math.max(0, Math.min(100, Number(pct) || 0)) / 100;
    const coins = coinTotal() * part;
    if (sellInUsd) {
      const usd = usdTotal() * part;
      sellInput.value = usd > 0 ? usd.toFixed(2) : "";
      return;
    }
    sellInput.value = coins > 0 ? String(Number(coins.toFixed(8))) : "";
  }

  function syncSliderFromInput() {
    const amount = readAmount(sellInput);
    const total = sellInUsd ? usdTotal() : coinTotal();
    const pct = total > 0 ? Math.round((amount / total) * 100) : 0;
    slider.value = String(Math.max(0, Math.min(100, pct)));
  }

  function sellBaseQty() {
    if (Number(slider.value) >= 100) {
      return coinTotal();
    }
    const amount = readAmount(sellInput);
    if (!sellInUsd) {
      return amount;
    }
    const coins = coinTotal();
    const usd = usdTotal();
    if (!(usd > 0) || !(coins > 0)) {
      return 0;
    }
    return amount * (coins / usd);
  }

  function paintHolding() {
    title.textContent = symbol ? `Спот ${symbol}` : "Спот";
    baseEl.textContent = sellInUsd ? "USDT" : (holding?.base || "монет");
    if (!holding) {
      balanceEl.textContent = "Загрузка…";
      usdEl.textContent = "";
      return;
    }
    if (holding.available === false) {
      balanceEl.textContent = "На споте Bybit нет этой пары";
      usdEl.textContent = "";
      setBusy(false);
      return;
    }
    balanceEl.textContent = `${formatCoin(holding.qty)} ${holding.base || ""}`.trim();
    usdEl.textContent = formatUsd(holding.usd);
    if (Number(slider.value) > 0) {
      writeSellFromPercent(slider.value);
    }
    setBusy(busy);
  }

  async function loadHolding(nextSymbol, nextVolume) {
    symbol = normalizeSymbol(nextSymbol || readSymbol());
    const volume = Number(nextVolume);
    if (Number.isFinite(volume) && volume > 0 && !buyInput.value) {
      buyInput.value = String(volume);
    }
    holding = null;
    paintHolding();
    setNote("");
    if (!symbol) {
      balanceEl.textContent = "Монета не выбрана";
      return;
    }
    const api = tradingApi();
    if (!api?.getSpotHolding) {
      balanceEl.textContent = "Спот недоступен";
      return;
    }
    const result = await api.getSpotHolding(symbol);
    if (normalizeSymbol(readSymbol()) !== symbol && overlay?.isConnected) {
      return;
    }
    if (!result?.ok) {
      balanceEl.textContent = result?.message || "Не удалось прочитать баланс";
      usdEl.textContent = "";
      return;
    }
    holding = result;
    paintHolding();
  }

  async function submitBuy() {
    const quoteUsdt = readAmount(buyInput);
    if (!quoteUsdt || busy || holding?.available === false) {
      setNote(quoteUsdt ? "" : "Укажите сумму в USDT");
      return;
    }
    const api = tradingApi();
    if (!api?.placeSpotMarketOrder) {
      setNote("Спот недоступен");
      return;
    }
    setBusy(true);
    setNote("Покупка…");
    const result = await api.placeSpotMarketOrder({
      symbol,
      side: "Buy",
      quoteUsdt
    });
    setBusy(false);
    setNote(result?.ok ? "Куплено" : (result?.message || "Покупка не прошла"));
    if (result?.ok) {
      await loadHolding(symbol);
    }
  }

  async function submitSell() {
    const baseQty = sellBaseQty();
    if (!baseQty || busy || holding?.available === false) {
      setNote(
        sellInUsd && coinTotal() > 0 && !(usdTotal() > 0)
          ? "Нет цены, чтобы продать в долларах"
          : (baseQty ? "" : "Укажите количество")
      );
      return;
    }
    const api = tradingApi();
    if (!api?.placeSpotMarketOrder) {
      setNote("Спот недоступен");
      return;
    }
    setBusy(true);
    setNote("Продажа…");
    const result = await api.placeSpotMarketOrder({
      symbol,
      side: "Sell",
      baseQty
    });
    setBusy(false);
    setNote(result?.ok ? "Продано" : (result?.message || "Продажа не прошла"));
    if (result?.ok) {
      sellInput.value = "";
      slider.value = "0";
      await loadHolding(symbol);
    }
  }

  function fillSell(part) {
    if (!(coinTotal() > 0)) {
      setNote("На споте нет этой монеты");
      return;
    }
    syncingSell = true;
    slider.value = String(Math.round(part * 100));
    writeSellFromPercent(slider.value);
    syncingSell = false;
    setNote("");
  }

  function close() {
    overlay?.remove();
    overlay = null;
    document.removeEventListener("keydown", onKey);
  }

  function onKey(event) {
    if (event.key === "Escape") {
      close();
    }
  }

  overlay.spotReload = (nextSymbol, nextVolume) => {
    buyInput.value = "";
    sellInput.value = "";
    slider.value = "0";
    void loadHolding(nextSymbol, nextVolume);
  };
  slider.addEventListener("input", () => {
    if (syncingSell) {
      return;
    }
    syncingSell = true;
    writeSellFromPercent(slider.value);
    syncingSell = false;
    setNote("");
  });
  sellInput.addEventListener("input", () => {
    if (syncingSell) {
      return;
    }
    syncingSell = true;
    syncSliderFromInput();
    syncingSell = false;
  });
  usdCheck.addEventListener("change", () => {
    sellInUsd = usdCheck.checked;
    baseEl.textContent = sellInUsd ? "USDT" : (holding?.base || "монет");
    writeSellFromPercent(slider.value);
  });
  overlay.querySelector('[data-role="close"]').addEventListener("click", close);
  overlay.addEventListener("mousedown", (event) => {
    if (event.target === overlay) {
      close();
    }
  });
  card.addEventListener("mousedown", (event) => {
    event.stopPropagation();
  });
  overlay.querySelector('[data-role="buy"]').addEventListener("click", () => {
    void submitBuy();
  });
  overlay.querySelector('[data-role="sell"]').addEventListener("click", () => {
    void submitSell();
  });
  overlay.querySelector('[data-role="half"]').addEventListener("click", () => {
    fillSell(0.5);
  });
  overlay.querySelector('[data-role="all"]').addEventListener("click", () => {
    fillSell(1);
  });
  document.addEventListener("keydown", onKey);
  const volume = readVolume();
  if (volume > 0) {
    buyInput.value = String(volume);
  }
  void loadHolding(symbol, volume);
}
