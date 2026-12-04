/**
 * Mobile alerts list/create/remove — thin wrapper over alerts.js registry.
 */
import {
  createPriceAlert,
  getAlertsSorted,
  loadAllAlerts,
  removeAlert,
  formatAlertTicker,
  formatTfLabel
} from "../alerts.js?v=56805464";
import {
  initAlertsCloudSync,
  getTelegramChatId
} from "../alerts-cloud-sync.js?v=bd063e7a";
import {
  isCloudLoggedIn
} from "../cloud-sync.js?v=68478c27";

export async function initMobileAlertsLite() {
  initAlertsCloudSync();
  loadAllAlerts();
}

export function listMobileAlerts() {
  return getAlertsSorted() || [];
}

export async function createMobilePriceAlert(symbol, price, tf = "60") {
  if (!isCloudLoggedIn()) {
    return { ok: false, reason: "login" };
  }
  if ((await getTelegramChatId()) == null) {
    return { ok: false, reason: "telegram" };
  }
  const entry = await createPriceAlert(
    String(symbol || "").replace(/\.P$/i, "").toUpperCase(),
    Number(price),
    String(tf || "60"),
    { source: "mobile" }
  );
  if (!entry) {
    return { ok: false, reason: "create" };
  }
  return { ok: true, entry };
}

export function removeMobileAlert(alert) {
  removeAlert(alert?.symbol, alert?.shapeId || alert?.id);
}

export function formatMobileAlertLine(alert) {
  const sym = formatAlertTicker(alert?.symbol) || alert?.symbol || "";
  const tf = formatTfLabel?.(alert?.tf) || alert?.tf || "";
  const price = alert?.price ?? alert?.level ?? "";
  return { sym, tf, price };
}
