/**
 * Boot /m-screener.html — phone only.
 */
import {
  waitForSiteCssReady
} from "../site-css-gate.js?v=2f1bf426";
import {
  redirectNonPhoneFromMobile
} from "./viewport.js?v=953b8029";
import {
  mountMobileNav
} from "./nav.js?v=0095fee5";
import {
  mountMobileScreenerPage
} from "./screener-page.js?v=2f682bff";

async function boot() {
  if (redirectNonPhoneFromMobile("/screener.html")) {
    return;
  }
  await waitForSiteCssReady();
  mountMobileNav("screener");
  const root = document.getElementById("mobile-screener-root");
  if (root) {
    await mountMobileScreenerPage(root);
  }
}

boot().catch((err) => {
  console.error("[mobile screener boot]", err);
});
