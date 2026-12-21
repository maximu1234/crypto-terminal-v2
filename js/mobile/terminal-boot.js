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
} from "./nav.js?v=0dd58fe8";
import {
  mountMobileTerminalPage
} from "./terminal-page.js?v=34d5fb09";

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
