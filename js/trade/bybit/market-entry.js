/**
 * /trade — кнопки входа по рынку (Buy / Sell) в шапке графика.
 */
import {
getCachedPosition,
listCachedPositionsForSymbol,
removeTradePositionFromCache,
upsertTradePositionInCache
} from "./positions-cache.js?v=bb80aa1a";

import {
getActiveTradeVolumeUsdt
} from "./volume-presets.js?v=7d0ef0d1";

import {
applyAutoStopsAfterEntry,
getAutoStopSettings
} from "./auto-stops.js?v=e9ae48ec";

import {
peekDrawingStopsPendingForSide,
tryApplyDrawingStopsPending,
wasDrawingStopsJustApplied
} from "./drawing-stops.js?v=78127df4";

import {
marketMap
} from "../../terminal/terminal-state.js?v=4747a92f";

import {
isDominanceSymbol
} from "../../dominance-series.js?v=bcc36c21";

import {
getTradeConfig
} from "./config.js?v=8396b3fd";

import {
mountTradeChartMarkersToggle
} from "./chart-execution-markers.js?v=eb2e9288";

import {
openSpotWindow
} from "./spot-window.js?v=bb3aae24";

const REFRESH_MS =
1500;

function tradingApi(){

return window.cryptoTerminalDesktop?.trading;

}

function normalizeSymbol(
symbol
){

return String(
symbol ||
""
).replace(
/\.P$/i,
""
).trim().toUpperCase();

}

function symbolFromHeader(){

const label =
document.getElementById(
"current-symbol"
)?.textContent ||
"";

return normalizeSymbol(
label.replace(
/\.P$/i,
""
)
);

}

function getCurrentSymbol(){

/*
 * В сетке шапка показывает активную ячейку.
 * Хост графика остаётся первой ячейкой, чтобы линии позиции не прыгали.
 */
if(
document.body.classList.contains(
"coins-multi-chart-on"
)
){
const fromHeader =
symbolFromHeader();

if(
fromHeader
){
return fromHeader;
}

}

const fromHost =
window.__tradeChartHost?.getSymbol?.();

if(
fromHost
){
return normalizeSymbol(
fromHost
);
}

return symbolFromHeader();

}

function formatEntryPrice(
value
){

const num =
Number(
value
);

if(
!Number.isFinite(
num
) ||
num <=
0
){
return "—";
}

if(
num >=
1000
){
return num.toLocaleString(
"en-US",
{
minimumFractionDigits:
2,
maximumFractionDigits:
2
}
);
}

if(
num >=
1
){
return num.toLocaleString(
"en-US",
{
minimumFractionDigits:
2,
maximumFractionDigits:
4
}
);
}

return num.toLocaleString(
"en-US",
{
maximumFractionDigits:
6
}
);

}

function ensureActionsWrap(
topbar,
volumeWrap
){

let actions =
topbar.querySelector(
".trade-topbar-trade-actions"
);

if(
actions
){
return actions;
}

actions =
document.createElement(
"div"
);
actions.className =
"trade-topbar-trade-actions";
topbar.insertBefore(
actions,
volumeWrap
);
actions.appendChild(
volumeWrap
);
return actions;

}

let entryBusy =
false;
let closeBusy =
false;

function collectOpenPositionHints(
symbol,
side
){

const tick =
marketMap.get(
symbol
) ||
{};
const hints =
{
ask:
Number(
tick.ask
) ||
0,
bid:
Number(
tick.bid
) ||
0,
last:
Number(
tick.price
) ||
0,
noOppositePosition:
true
};
const oppositeSide =
side ===
"Sell"
? "Buy"
: "Sell";
const rows =
listCachedPositionsForSymbol(
symbol
);
let opposite =
rows.find(
row=>{
const rowSide =
String(
row?.side ||
""
).trim();
const size =
Math.abs(
Number(
row?.size
) ||
0
);

return size >
0 &&
rowSide ===
oppositeSide;
}
);

if(
!opposite
){
opposite =
getCachedPosition(
symbol,
{
side:
oppositeSide
}
);
}

const size =
Math.abs(
Number(
opposite?.size
) ||
0
);

if(
opposite &&
size >
0
){
hints.noOppositePosition =
false;
hints.oppositePosition =
{
side:
String(
opposite.side ||
oppositeSide
),
size:
opposite.size,
positionIdx:
opposite.positionIdx ??
0
};
}

return hints;

}

/**
 * Shared open path for coins chart + terminal widget mount.
 * @param {{
 *   symbol: string,
 *   side: string,
 *   volumeUsdt: number,
 *   btn?: HTMLElement | null,
 *   autoStops?: { slEnabled?: boolean, slUsd?: number, tpEnabled?: boolean, tpUsd?: number } | null,
 *   forceOpen?: boolean
 * }} opts
 */
async function openMarketPositionCore(
{
symbol,
side,
volumeUsdt,
btn =
null,
autoStops =
null,
forceOpen =
false
}
){

const api =
tradingApi();

if(
!api?.openPosition
){
window.alert(
"Торговля доступна только в десктоп-приложении."
);
return;
}

if(
entryBusy
){
if(
!forceOpen
){
return;
}
const waitStarted =
Date.now();
while(
entryBusy &&
Date.now() -
waitStarted <
3000
){
await new Promise(
(
resolve
)=>
setTimeout(
resolve,
50
)
);
}
if(
entryBusy
){
window.alert(
"Не удалось перевернуть позицию: вход уже выполняется"
);
return;
}
}

if(
!Number.isFinite(
volumeUsdt
) ||
volumeUsdt <=
0
){
window.alert(
"Укажите объём сделки в USDT в меню над графиком."
);
return;
}

if(
!symbol
){
window.alert(
"Символ не выбран."
);
return;
}

if(
isDominanceSymbol(
symbol
)
){
return;
}

if(
btn
){
btn.disabled =
true;
}

entryBusy =
true;

try{
const settings =
getAutoStopSettings();
const openOptions =
{};
const drawingStops =
peekDrawingStopsPendingForSide(
symbol,
side
);

if(
getTradeConfig().passAutoStopUsdOnOpen &&
!drawingStops
){
openOptions.autoSlUsd =
settings.slEnabled &&
settings.slUsd >
0
? settings.slUsd
: 0;
openOptions.autoTpUsd =
settings.tpEnabled &&
settings.tpUsd >
0
? settings.tpUsd
: 0;
}

Object.assign(
openOptions,
collectOpenPositionHints(
symbol,
side
)
);

/* Разворот после стопа: позиция на бирже уже ноль, кэш ещё держит старую сторону.
 * Без этого флага Sell уходит reduce-only и Bybit отвечает
 * «current position is zero». */
if(
forceOpen
){
openOptions.noOppositePosition =
true;
delete openOptions.oppositePosition;
}

const result =
await api.openPosition(
symbol,
side,
volumeUsdt,
openOptions
);

if(
result?.ok ===
false
){
window.alert(
result.message ||
"Не удалось открыть позицию"
);
return;
}

if(
result?.position
){
/* Upsert one row — do not replace the full cache with a 1-item snapshot. */
upsertTradePositionInCache(
result.position,
{
allowReviveClosed:
true
}
);

window.dispatchEvent(
new CustomEvent(
"trade-position-updated",
{
detail:
{
symbol,
position:
result.position
}
}
)
);

const attached =
result?.stopsAttached ||
{};

const drawingApplied =
await tryApplyDrawingStopsPending(
symbol,
result.position
);

const needsAutoStops =
!drawingApplied &&
!wasDrawingStopsJustApplied(
symbol
) &&
(
!attached.sl ||
!attached.tp
);

if(
needsAutoStops
){
await applyAutoStopsAfterEntry(
symbol,
result.position,
autoStops
);
}
}else if(
result?.reduced
){
removeTradePositionFromCache(
symbol,
{
position:
result.closedPosition,
positionSide:
result.closedPosition?.positionSide,
side:
result.closedPosition?.side
}
);
}

window.dispatchEvent(
new CustomEvent(
"trade-book-refresh"
)
);
window.dispatchEvent(
new CustomEvent(
"trade-open-positions-changed"
)
);
}catch(
err
){
window.alert(
err?.message ||
"Ошибка входа"
);
}finally{
entryBusy =
false;

if(
btn
){
btn.disabled =
false;
}

}

}

async function submitMarketEntry(
side,
btn
){

await openMarketPositionCore(
{
symbol:
getCurrentSymbol(),
side,
volumeUsdt:
getActiveTradeVolumeUsdt(),
btn
}
);

}

export async function openWidgetMarketPosition(
{
symbol,
side,
volumeUsdt,
autoSlUsd,
autoTpUsd,
forceOpen =
false
}
){

const sl =
Number(
autoSlUsd
);
const tp =
Number(
autoTpUsd
);
const hasOverride =
(
Number.isFinite(
sl
) &&
sl >
0
) ||
(
Number.isFinite(
tp
) &&
tp >
0
);

await openMarketPositionCore(
{
symbol,
side,
volumeUsdt,
btn:
null,
forceOpen,
autoStops:
hasOverride
? {
slEnabled:
Number.isFinite(
sl
) &&
sl >
0,
slUsd:
Number.isFinite(
sl
) &&
sl >
0
? sl
: 0,
tpEnabled:
Number.isFinite(
tp
) &&
tp >
0,
tpUsd:
Number.isFinite(
tp
) &&
tp >
0
? tp
: 0
}
: null
}
);

}

function shouldIgnoreTradeHotkey(
event
){

const target =
event.target;

if(
!target
){
return false;
}

const tag =
target.tagName?.toLowerCase();

if(
tag ===
"input" ||
tag ===
"textarea" ||
tag ===
"select"
){
return true;
}

if(
target.isContentEditable
){
return true;
}

return false;

}

async function closeActiveChartPosition(){

const api =
tradingApi();

if(
!api?.closePosition
){
window.alert(
"Торговля доступна только в десктоп-приложении."
);
return;
}

if(
closeBusy ||
entryBusy
){
return;
}

const symbol =
getCurrentSymbol();

if(
!symbol
){
window.alert(
"Символ не выбран."
);
return;
}

if(
isDominanceSymbol(
symbol
)
){
return;
}

closeBusy =
true;

try{
const matches =
listCachedPositionsForSymbol(
symbol
);
let cached =
null;

if(
matches.length >
1
){
window.alert(
"По символу открыты long и short. Закройте нужную сторону в панели позиций."
);
return;
}

if(
matches.length ===
1
){
cached =
matches[
0
];
}else{
cached =
getCachedPosition(
symbol
);
}

const label =
cached?.ticker ||
symbol;

if(
!window.confirm(
`Закрыть ${label} по рынку?`
)
){
return;
}

const closeOptions =
cached
? {
positionSide:
cached.positionSide,
side:
cached.side,
position:
cached
}
: {};
const result =
await api.closePosition(
symbol,
closeOptions
);

if(
result?.ok ===
false
){
window.alert(
result.message ||
"Не удалось закрыть позицию"
);
return;
}

removeTradePositionFromCache(
symbol,
closeOptions
);

window.dispatchEvent(
new CustomEvent(
"trade-open-positions-changed"
)
);
}catch(
err
){
window.alert(
err?.message ||
"Ошибка закрытия"
);
}finally{
closeBusy =
false;
}

}

function onTradeMarketHotkey(
event
){

if(
shouldIgnoreTradeHotkey(
event
)
){
return;
}

if(
event.isComposing
){
return;
}

if(
isDominanceSymbol(
getCurrentSymbol()
)
){
return;
}

/*
  Option+D (Mac) и Alt+D (Windows/Linux) — закрыть позицию на активном графике.
*/
if(
event.altKey &&
!event.ctrlKey &&
!event.metaKey &&
event.code ===
"KeyD"
){
event.preventDefault();
void closeActiveChartPosition();
return;
}

if(
event.altKey ||
event.ctrlKey ||
event.metaKey ||
event.shiftKey
){
return;
}

if(
event.code ===
"KeyT"
){
event.preventDefault();
void submitMarketEntry(
"Buy",
null
);
return;
}

if(
event.code ===
"KeyY"
){
event.preventDefault();
void submitMarketEntry(
"Sell",
null
);
}

}


export function initTradeMarketEntry(){

if(
!document.body.classList.contains(
"trade-page"
)
){
return null;
}

const topbar =
document.getElementById(
"topbar"
);
const volumeWrap =
document.getElementById(
"trade-volume-presets-wrap"
);

if(
!topbar ||
!volumeWrap ||
document.getElementById(
"trade-market-entry"
)
){
return null;
}

const actions =
ensureActionsWrap(
topbar,
volumeWrap
);

const entry =
document.createElement(
"div"
);
entry.id =
"trade-market-entry";
entry.className =
"trade-market-entry";

entry.innerHTML =
`
<button type="button" class="trade-market-entry-btn trade-market-entry-btn--buy" data-side="Buy" title="Купить по рынку (T)">
<span class="trade-market-entry-arrow" aria-hidden="true">↑</span>
<span class="trade-market-entry-price" data-role="buy-price">—</span>
</button>
<button type="button" class="trade-market-entry-btn trade-market-entry-btn--sell" data-side="Sell" title="Продать по рынку (Y)">
<span class="trade-market-entry-arrow" aria-hidden="true">↓</span>
<span class="trade-market-entry-price" data-role="sell-price">—</span>
</button>
`;

actions.insertBefore(
entry,
volumeWrap
);

const spotBtn =
document.createElement(
"button"
);
spotBtn.type =
"button";
spotBtn.className =
"trade-spot-open";
spotBtn.textContent =
"Спот";
spotBtn.title =
"Купить или продать эту монету на споте";
entry.after(
spotBtn
);
spotBtn.addEventListener(
"click",
()=>{
openSpotWindow({
getSymbol:
getCurrentSymbol,
getVolumeUsdt:()=>
getActiveTradeVolumeUsdt(
getCurrentSymbol()
)
});
}
);

mountTradeChartMarkersToggle(
actions,
entry
);

mountTradeChartMarkersToggle(
actions,
entry
);

const buyBtn =
entry.querySelector(
".trade-market-entry-btn--buy"
);
const sellBtn =
entry.querySelector(
".trade-market-entry-btn--sell"
);
const buyPriceEl =
entry.querySelector(
'[data-role="buy-price"]'
);
const sellPriceEl =
entry.querySelector(
'[data-role="sell-price"]'
);

[buyBtn, sellBtn].forEach(
btn=>{
btn?.addEventListener(
"mousedown",
event=>{
if(
event.button ===
0
){
event.preventDefault();
}
},
true
);

btn?.addEventListener(
"keydown",
event=>{
if(
event.code === "Space" ||
event.code === "Enter"
){
event.preventDefault();
}
},
true
);

btn?.addEventListener(
"click",
()=>{
queueMicrotask(
()=>{
btn.blur();
}
);
},
true
);
}
);

function refreshPrices(){

const chartOnly =
isDominanceSymbol(
getCurrentSymbol()
);

entry.hidden =
chartOnly;
spotBtn.hidden =
chartOnly;

if(
chartOnly
){
return;
}

const tick =
marketMap.get(
getCurrentSymbol()
);
const ask =
Number(
tick?.ask
);
const bid =
Number(
tick?.bid
);
const last =
Number(
tick?.price
);

buyPriceEl.textContent =
formatEntryPrice(
Number.isFinite(
ask
) &&
ask >
0
? ask
: last
);

sellPriceEl.textContent =
formatEntryPrice(
Number.isFinite(
bid
) &&
bid >
0
? bid
: last
);

}

buyBtn.addEventListener(
"click",
()=>{
void submitMarketEntry(
"Buy",
buyBtn
);
}
);

sellBtn.addEventListener(
"click",
()=>{
void submitMarketEntry(
"Sell",
sellBtn
);
}
);

refreshPrices();

const timer =
window.setInterval(
refreshPrices,
REFRESH_MS
);

window.addEventListener(
"chart-candles-loaded",
refreshPrices
);

const symEl =
document.getElementById(
"current-symbol"
);

if(
symEl
){
const observer =
new MutationObserver(
refreshPrices
);
observer.observe(
symEl,
{
childList:
true,
characterData:
true,
subtree:
true
}
);
}

document.addEventListener(
"keydown",
onTradeMarketHotkey
);

return {
destroy:()=>{
window.clearInterval(
timer
);
document.removeEventListener(
"keydown",
onTradeMarketHotkey
);
entry.remove();
}
};

}
