/**
 * Boot /m-terminal.html — phone only.
 */
import {
  waitForSiteCssReady
} from "../site-css-gate.js?v=2f1bf426";
import {
  redirectNonPhoneFromMobile
} from "./viewport.js?v=953b8029";
import {
  mountMobileNav
} from "./nav.js?v=3b565986";
import {
  mountMobileTerminalPage
} from "./terminal-page.js?v=184bfc65";

async function boot() {
  if (redirectNonPhoneFromMobile("/terminal.html")) {
    return;
  }
  await waitForSiteCssReady();
  mountMobileNav("terminal");
  const root = document.getElementById("mobile-terminal-root");
  if (root) {
    await mountMobileTerminalPage(root);
  }
}

boot().catch((err) => {
  console.error("[mobile terminal boot]", err);
});
