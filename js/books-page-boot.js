/**
 * Boot страницы /books.html
 */
import {
waitForSiteCssReady
} from "./site-css-gate.js?v=2f1bf426";

import {
loadLightweightCharts
} from "./charts-lib-boot.js?v=04885614";

import {
jsImport
} from "./asset-manifest.js?v=83147eae";

async function boot(){

await waitForSiteCssReady();

await import(
jsImport(
"site-boot.js"
)
);

if(
!window.cryptoTerminalDesktop?.isDesktop
){
const gate =
document.getElementById(
"books-gate"
);
if(
gate
){
gate.hidden =
false;
gate.textContent =
"Стаканы открываются в приложении на компьютере.";
}
return;
}

await loadLightweightCharts();

const {
mountBooksPage
} =
await import(
jsImport(
"books-page.js"
)
);

mountBooksPage();

}

boot().catch(
err=>{
console.error(
"[books boot] failed:",
err
);
}
);
