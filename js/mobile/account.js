/**
 * Phone account sheet. Reuses the site login panel; desktop header is not mounted.
 */
import {
  initAuthUi,
  mountCloudAuthPanelInSettings
} from "../auth-ui.js?v=e0dd6827";

let sheet = null;
let ready = null;

function ensureSheet() {
  if (sheet) {
    return sheet;
  }
  sheet = document.createElement("div");
  sheet.className = "mobile-account-sheet hidden";
  sheet.innerHTML = `
    <div class="mobile-account-card" role="dialog" aria-label="Аккаунт">
      <div class="mobile-account-head">
        <span>Аккаунт</span>
        <button type="button" data-close>Закрыть</button>
      </div>
      <p class="mobile-account-note" hidden></p>
      <div class="mobile-account-host"></div>
    </div>`;
  sheet.querySelector("[data-close]")?.addEventListener("click", () => {
    sheet.classList.add("hidden");
  });
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet) {
      sheet.classList.add("hidden");
    }
  });
  document.body.append(sheet);
  return sheet;
}

function cloudReady() {
  if (!ready) {
    ready = initAuthUi();
  }
  return ready;
}

export async function openMobileAccount(note) {
  const box = ensureSheet();
  const noteEl = box.querySelector(".mobile-account-note");
  if (noteEl) {
    noteEl.textContent = note || "";
    noteEl.hidden = !note;
  }
  box.classList.remove("hidden");
  await cloudReady();
  mountCloudAuthPanelInSettings(box.querySelector(".mobile-account-host"));
}

export function mountMobileAccountButton() {
  const topbar = document.querySelector(".mobile-topbar");
  if (!topbar || topbar.querySelector(".mobile-account-btn")) {
    return;
  }
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mobile-account-btn";
  button.textContent = "Вход";
  button.addEventListener("click", () => {
    void openMobileAccount("");
  });
  topbar.append(button);
  void cloudReady();
}
