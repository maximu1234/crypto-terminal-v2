import {
coinsState,
marketMap,
coinElements,
isTerminalPage
} from "./terminal-state.js?v=4747a92f";

import {
dominanceListRows,
isDominanceSymbol,
watchDominanceList
} from "../dominance-charts.js?v=5a91a116";

import {
dominanceSymbolOrder
} from "../dominance-series.js?v=bcc36c21";

import {
consumeTerminalGridCoin
} from "../terminal-multi-chart.js?v=94aa1b9d";

import {
isTerminalReplayActive
} from "./terminal-replay.js?v=5a697640";

import {
normalizeMinVolume,
filterMarketItemsByMinVolume
} from "../screener-volume-filter.js?v=2018f0b9";

import {
isActiveRealtimeMarketDataset,
isExchangeTradingEnabled,
peekMarketQuote
} from "../market-api.js?v=794d6779";

import {
connectKlineStream,
subscribeTicker,
bindLiveCandleCatchup
} from "../market-ws.js?v=a0b26600";

import {
connectTickerStream,
fetchTickersInto
} from "../tickers.js?v=29143545";

import {
createTickerUiBatcher
} from "../ticker-update-batch.js?v=cc523cbc";

import {
processAlertCandle
} from "../alert-monitor.js?v=d34f2ff7";

import {
getFavoriteGroup,
flagSortRank,
emptyFavorites
} from "../favorites.js?v=d5f9b002";

import {
isTradePage
} from "./terminal-state.js?v=4747a92f";

import {
applyLiveOhlcBar,
ensureOhlcRollover,
liveBarPeriodSec,
paintCatchupLiveSeries
} from "../chart/live-bar-roll.js?v=b31f3797";

import {
alignCandlesToTradePrice
} from "../chart/kline-trade-scale.js?v=3b0f786d";

import {
canonicalChartSymbol,
shouldApplyLivePriceToChart
} from "./chart-live-guard.js?v=596569fd";

/** Desktop /trade only — не тянем trade-open-positions в открытый web /coins. */
function escapeHtml(
value
){

return String(
value ??
""
).replace(
/&/g,
"&amp;"
).replace(
/</g,
"&lt;"
).replace(
/>/g,
"&gt;"
).replace(
/"/g,
"&quot;"
);

}

let hasOpenPosition =
()=>
false;
let positionPinEnabled =
isTradePage;

if(
isTradePage
){
const tradePositions =
await import(
"../trade-open-positions.js?v=c4feaa59"
);
hasOpenPosition =
tradePositions.hasOpenPosition;
}

/**
 * AlgoTrading (и др.) могут подключить свой checker без импорта Terminal trade.
 * @param {(symbol: string) => boolean} fn
 * @param {boolean} [enabled]
 */
export function setCoinOpenPositionChecker(
fn,
enabled =
true
){

hasOpenPosition =
typeof fn ===
"function"
? fn
: ()=>
false;
positionPinEnabled =
!!enabled;

}

const hooks = {};

/** Virtual window for #coins-body (large markets). */
const COIN_ROW_HEIGHT_PX =
24;
const COIN_ROW_OVERSCAN =
14;

/** @type {Array<object>} */
let virtualCoinData =
[];

let virtualScrollBound =
false;

/** @type {Element|null} */
let virtualScrollRoot =
null;

/** @type {(() => void)|null} */
let virtualScrollHandler =
null;

let virtualPaintRaf =
0;

let coinListScrollRestoreRaf =
0;

let coinListVisibleDeferRaf =
0;

let coinListVisibleDeferTries =
0;

export function setCoinsTableHooks(next){

Object.assign(
hooks,
next
);

}

/** @type {{ id: string, label: string }[]} */
let extraCoinMarkets =
[];

/**
 * Extra coin-list markets (plugin datasets). Not exchange registry ids.
 * @param {{ id?: string, label?: string }[]|null|undefined} markets
 */
export function setExtraCoinMarkets(
markets
){

extraCoinMarkets =
Array.isArray(
markets
)
? markets.filter(
m=>
m &&
String(
m.id ||
""
).trim()
).map(
m=>({
id:
String(
m.id
).trim(),
label:
String(
m.label ||
m.id
).trim() ||
String(
m.id
).trim()
})
)
: [];

}

export function getExtraCoinMarkets(){

return extraCoinMarkets.slice();

}

export function isExtraCoinMarket(
id
){

const key =
String(
id ||
""
).trim();

return extraCoinMarkets.some(
m=>
m.id ===
key
);

}

export function getCurrentSymbols(){

if(
typeof hooks.getCurrentSymbols ===
"function"
){
const custom =
hooks.getCurrentSymbols(
coinsState().currentDataset
);

if(
Array.isArray(
custom
)
){
return custom;
}

}

const dataset =
coinsState().currentDataset;

if(
dataset ===
"all"
){
return coinsState().allListings;
}

if(
dataset === "crypto"
){
return coinsState().allBybitSymbols;
}

if(
dataset === "new"
){
return coinsState().newListings;
}

if(
dataset ===
"usdc"
){
return coinsState().usdcListings;
}

if(
dataset ===
"indices"
){
return coinsState().indicesListings;
}

if(
dataset ===
"innovation"
){
return coinsState().innovationListings;
}

if(
dataset ===
"stocks"
){
return coinsState().stockListings;
}

if(
dataset ===
"shares"
){
return coinsState().shareListings;
}

if(
dataset ===
"etf"
){
return coinsState().etfListings;
}

if(
dataset ===
"commodities"
){
return coinsState().commodityListings;
}

if(
dataset ===
"forex"
){
return coinsState().forexListings;
}

if(
dataset ===
"currency"
){
return coinsState().currencyListings;
}

console.warn(
"[coins] неизвестный рынок:",
dataset
);

return [];

}

export function generateMarketData(){

const previous =
new Map(
marketMap
);

marketMap.clear();

const symbols =
getCurrentSymbols();

const dataset =
coinsState().currentDataset;

const next =
symbols.map(
symbol=>{

const prev =
previous.get(
symbol
);
const seeded =
Number(
prev?.price
) >
0
? null
: peekMarketQuote(
symbol
);

return {
symbol,
price:
Number(
prev?.price
) ||
Number(
seeded?.price
) ||
0,
change24:
Number(
prev?.change24
) ||
Number(
seeded?.change24
) ||
0,
change1h:
Number(
prev?.change1h
) ||
0,
volume24:
Number(
prev?.volume24
) ||
Number(
seeded?.volume24
) ||
0
};
}
);

coinsState().marketData =
next;

next.forEach(
item=>{
marketMap.set(
item.symbol,
item
);
}
);

}

/*
  После обновления % рынка список должен перестраиваться, иначе
  при сохранённой сортировке по 24h/volume24 все строки с нулём после
  перезагрузки выглядят «несохранённой» сортировкой.
*/
let resortPriceColsTimer =
null;

let coinListRenderFrozen =
false;

let coinListRenderPending =
false;

let coinListVirtualPaintPending =
false;

/** @type {ResizeObserver|null} */
let coinListResizeObserver =
null;

export function syncCoinListFreezeFromFlagMenus(){

const anyOpen =
!!document.querySelector(
".coin-flag-menu:not(.hidden)"
);

if(
anyOpen
){
coinListRenderFrozen =
true;
return;
}

coinListRenderFrozen =
false;

if(
coinListRenderPending
){
coinListRenderPending =
false;
coinListVirtualPaintPending =
false;
renderListImpl();
return;
}

if(
coinListVirtualPaintPending
){
coinListVirtualPaintPending =
false;
const list =
document.getElementById(
"coins-body"
);
paintCoinListWindow(
list
);
}

}

export function scheduleResortPriceColumns(){

const volumeFilterOn =
isTerminalPage &&
normalizeMinVolume(
coinsState().minVolumeFilter
) >
0;

if(
coinsState().innerSortMode !== "24h" &&
coinsState().innerSortMode !== "volume24" &&
!volumeFilterOn
){
return;
}

if(resortPriceColsTimer){
return;
}

resortPriceColsTimer =
setTimeout(()=>{

resortPriceColsTimer = null;

renderList();

},200);

}

export async function primeTickerSnapshots(){

if(
!isActiveRealtimeMarketDataset(
coinsState().currentDataset
)
){
return;
}

try{

const snap =
new Map();

await fetchTickersInto(snap);

snap.forEach((payload,symbol)=>{

const item =
marketMap.get(symbol);

if(!item){
return;
}

item.price =
payload.price;

item.change24 =
payload.change24;

item.change1h =
payload.change1h;

item.volume24 =
Number(
payload.volume24
) ||
0;

});

}catch(err){

console.warn(
"prime tickers:",
err
);

}

}

/* =========================================================
   REALTIME TICKERS
========================================================= */

export function startTickerStream(){

const scheduleTickerUiFlush =
createTickerUiBatcher(
()=>{

scheduleResortPriceColumns();

}
);

connectTickerStream(
tick=>{

const item =
marketMap.get(
tick.symbol
);

if(
!item
){
return;
}

item.price =
tick.price;

item.change24 =
tick.change24;

item.change1h =
tick.change1h;

if(
tick.volume24 !=
null
){
item.volume24 =
Number(
tick.volume24
) ||
0;
}

updateCoinRow(
item
);
scheduleTickerUiFlush();

applyLivePriceToLastCandle(
tick.price ||
tick.lastPrice,
tick.symbol
);

window.dispatchEvent(
new CustomEvent(
"market-last-price",
{
detail:{
symbol:
tick.symbol,
price:
tick.price ||
tick.lastPrice
}
}
)
);

if(
typeof hooks.onTickerTick ===
"function"
){
hooks.onTickerTick(
item
);
}

}
);

}

/* =========================================================
   REALTIME
========================================================= */

let lastPublicKlineAt =
0;
let liveMarkUnsub =
null;
let liveTickerUnsub =
null;
let livePriceFlushTimer =
null;
let liveLinePaintFrame =
0;
let liveBarRollTimer =
null;
const LIVE_CHART_PAINT_MS =
250;
let pendingLiveBar =
null;
let pendingLiveBarSymbol =
"";
let pendingLiveRsiMode =
"";
let unbindLiveCatchup =
null;

function paintLiveChartBar(
bar
){

if(isTerminalReplayActive()){
return;
}

const last =
bar ||
coinsState().candles[
coinsState().candles.length -
1
];

if(
!last
){
return;
}

try{
if(
hooks.applyChartLiveCandle
){
hooks.applyChartLiveCandle(
last
);
}else{
coinsState().candleSeries?.update(
last
);
}
}catch{
try{
coinsState().candleSeries?.setData?.(
coinsState().candles
);
}catch{
/* ignore */
}
}

}

function liveChartGuard(
sourceSymbol
){

return shouldApplyLivePriceToChart({
sourceSymbol,
currentSymbol: coinsState().currentSymbol,
chartCandlesSymbol: coinsState().chartCandlesSymbol
});

}

function canPaintLiveChartBar(
sourceSymbol
){

return liveChartGuard(
sourceSymbol ??
coinsState().chartCandlesSymbol
);

}

function rollLiveBarsIfNeeded(){

if(
!canPaintLiveChartBar()
){
return false;
}

const candles =
coinsState().candles;

if(
!ensureOhlcRollover(
candles,
liveBarPeriodSec(
coinsState().currentTF
)
)
){
return false;
}

const last =
candles[
candles.length -
1
];
pendingLiveBar =
last;
pendingLiveBarSymbol =
canonicalChartSymbol(
coinsState().chartCandlesSymbol
);
paintLiveChartBar(
last
);
return true;

}

function flushPendingLiveBar(){

livePriceFlushTimer =
null;
const bar =
pendingLiveBar;
const barSymbol =
pendingLiveBarSymbol;
pendingLiveBar =
null;
pendingLiveBarSymbol =
"";

if(
!bar ||
!canPaintLiveChartBar(
barSymbol
)
){
pendingLiveRsiMode =
"";
return;
}

paintLiveChartBar(
bar
);

const rsiMode =
pendingLiveRsiMode;
pendingLiveRsiMode =
"";

if(
rsiMode ===
"full"
){
hooks.rebuildRsiFromCandles?.();
}else if(
rsiMode ===
"last"
){
hooks.rebuildRsiFromCandles?.(
{
liveLastOnly:
true
}
);
}

}

function scheduleLiveChartPaint(
bar,
sourceSymbol,
rsiMode
){

pendingLiveBar =
bar;
pendingLiveBarSymbol =
canonicalChartSymbol(
sourceSymbol
);

if(
rsiMode ===
"full" ||
pendingLiveRsiMode !==
"full"
){
pendingLiveRsiMode =
rsiMode ||
pendingLiveRsiMode;
}

if(
rsiMode ===
"full"
){
if(
livePriceFlushTimer
){
clearTimeout(
livePriceFlushTimer
);
livePriceFlushTimer =
null;
}
flushPendingLiveBar();
return;
}

/*
 * Линия и плашка — в следующем кадре, по последнему тику.
 * Таймер ниже только дорисовывает RSI, линию он не держит.
 */
if(
!liveLinePaintFrame
){
liveLinePaintFrame =
requestAnimationFrame(
flushLiveLineFrame
);
}

if(
!livePriceFlushTimer
){
livePriceFlushTimer =
setTimeout(
flushPendingLiveBar,
LIVE_CHART_PAINT_MS
);
}

}

function flushLiveLineFrame(){

liveLinePaintFrame =
0;
const bar =
pendingLiveBar;
const barSymbol =
pendingLiveBarSymbol;

if(
!bar ||
!canPaintLiveChartBar(
barSymbol
)
){
return;
}

paintLiveChartBar(
bar
);

}

function applyLivePriceToLastCandle(
price,
sourceSymbol
){

if(
!canPaintLiveChartBar(
sourceSymbol
)
){
return;
}

const px =
Number(
price
);

if(
!Number.isFinite(
px
) ||
px <=
0 ||
!coinsState().candles.length
){
return;
}

const scaled =
alignCandlesToTradePrice(
coinsState().candles,
px
);

rollLiveBarsIfNeeded();

const last =
coinsState().candles[
coinsState().candles.length -
1
];
const high =
Number(
last.high
);
const low =
Number(
last.low
);
const nextHigh =
Number.isFinite(
high
)
? Math.max(
high,
px
)
: px;
const nextLow =
Number.isFinite(
low
)
? Math.min(
low,
px
)
: px;

if(
Number(
last.close
) ===
px &&
Number(
last.high
) ===
nextHigh &&
Number(
last.low
) ===
nextLow
){
return;
}

const bar =
{
...last,
close:
px,
high:
nextHigh,
low:
nextLow
};

coinsState().candles[
coinsState().candles.length -
1
] =
bar;

if(
scaled
){
hooks.repaintScaledCandles?.();
return;
}

scheduleLiveChartPaint(
bar,
sourceSymbol,
"last"
);

}

export function stopLivePriceFallbacks(){

unbindLiveCatchup?.();
unbindLiveCatchup =
null;

if(
liveMarkUnsub
){
liveMarkUnsub();
liveMarkUnsub =
null;
}

if(
liveTickerUnsub
){
liveTickerUnsub();
liveTickerUnsub =
null;
}

if(
livePriceFlushTimer
){
clearTimeout(
livePriceFlushTimer
);
livePriceFlushTimer =
null;
}

if(
liveLinePaintFrame
){
cancelAnimationFrame(
liveLinePaintFrame
);
liveLinePaintFrame =
0;
}

if(
liveBarRollTimer
){
clearInterval(
liveBarRollTimer
);
liveBarRollTimer =
null;
}

pendingLiveBar =
null;
pendingLiveBarSymbol =
"";
pendingLiveRsiMode =
"";

}

export function startRealtime(){

if(
isDominanceSymbol(
coinsState().currentSymbol
)
){
stopLivePriceFallbacks();
return;
}

if(
!isActiveRealtimeMarketDataset(
coinsState().currentDataset
)
){
return;
}

const streamSymbol =
coinsState().currentSymbol;

stopLivePriceFallbacks();
lastPublicKlineAt =
0;

const onPositionMark =
event=>{

if(
Date.now() -
lastPublicKlineAt <
2000
){
return;
}

applyLivePriceToLastCandle(
event?.detail?.position?.markPrice,
event?.detail?.symbol
);

};

window.addEventListener(
"trade-position-updated",
onPositionMark
);

liveMarkUnsub =
()=>{
window.removeEventListener(
"trade-position-updated",
onPositionMark
);
};

try{
liveTickerUnsub =
subscribeTicker(
streamSymbol,
tick=>{
applyLivePriceToLastCandle(
tick?.lastPrice ||
tick?.markPrice,
streamSymbol
);
}
);
}catch{
liveTickerUnsub =
null;
}

liveBarRollTimer =
setInterval(
()=>{
if(
rollLiveBarsIfNeeded()
){
hooks.rebuildRsiFromCandles?.();
}
},
1000
);

connectKlineStream({

symbol:coinsState().currentSymbol,
tf:coinsState().currentTF,

onCandle:candle=>{

if(
streamSymbol !== coinsState().currentSymbol
){
return;
}

if(
!canPaintLiveChartBar(
streamSymbol
)
){
return;
}

if(!coinsState().candles.length){
return;
}

const time =
Number(
candle?.time
);

if(
!Number.isFinite(
time
)
){
return;
}

const bar = {
...candle,
time
};

rollLiveBarsIfNeeded();

const kind =
applyLiveOhlcBar(
coinsState().candles,
bar,
4000,
liveBarPeriodSec(
coinsState().currentTF
)
);

if(
!kind
){
return;
}

lastPublicKlineAt =
Date.now();

processAlertCandle(
streamSymbol,
bar,
coinsState().currentTF
);

scheduleLiveChartPaint(
coinsState().candles[
coinsState().candles.length -
1
],
streamSymbol,
kind ===
"last"
? "last"
: "full"
);

}

});

unbindLiveCatchup =
bindLiveCandleCatchup({
getSymbol:
()=>
coinsState().currentSymbol,
getTf:
()=>
coinsState().currentTF,
getCandles:
()=>
coinsState().candles,
maxLen:
4000,
isAlive:
()=>
canPaintLiveChartBar(
streamSymbol
) &&
coinsState().currentSymbol ===
streamSymbol,
paint:
(rows, info)=>{
paintCatchupLiveSeries(
coinsState().candleSeries,
rows,
coinsState().chart,
info?.appended,
info?.prevLen
);
hooks.rebuildRsiFromCandles?.();
}
});

}

export function getFilteredMarketData(){

let data = [...coinsState().marketData];

const query =
coinsState().searchQuery.trim().toUpperCase();

if(query){

data = data.filter(item=>
item.symbol.includes(query)
);

}

if(isTerminalPage){
data =
filterMarketItemsByMinVolume(
data,
coinsState().minVolumeFilter
);
const pins =
dominanceListRows(
query
);
const pinSymbols =
new Set(
pins.map(
item=>
item.symbol
)
);
data =
data.filter(
item=>
!pinSymbols.has(
item.symbol
)
);
data =
pins.concat(
data
);
}

return data;

}

export function getVisibleSymbolList(){

const data =
getFilteredMarketData();

data.sort(sortData);

return data.map(item=>item.symbol);

}

export function getFirstVisibleSymbol(){

const symbols =
getVisibleSymbolList();

return symbols[0] || null;

}

export function renderList(){

if(
coinListRenderFrozen
){
coinListRenderPending =
true;
return;
}

coinListRenderPending =
false;
renderListImpl();

}

function updateCoinsSymbolHeaderCount(
count
){

const header =
document.querySelector(
"#table-header .col-symbol"
);

if(
!header
){
return;
}

const n =
Number(
count
);

header.textContent =
Number.isFinite(
n
) &&
n >=
0
? `Symbol (${n})`
: "Symbol";

}

function resolveCoinListScrollRoot(
list
){

return list?.closest?.(
".coins-table-scroll"
) ||
list;

}

function ensureCoinListVirtualScroll(
list
){

if(
!list
){
return;
}

const scrollRoot =
resolveCoinListScrollRoot(
list
);

if(
virtualScrollBound &&
virtualScrollRoot ===
scrollRoot
){
return;
}

if(
virtualScrollRoot &&
virtualScrollHandler
){
virtualScrollRoot.removeEventListener(
"scroll",
virtualScrollHandler
);
}

if(
coinListScrollRestoreRaf
){
cancelAnimationFrame(
coinListScrollRestoreRaf
);
coinListScrollRestoreRaf =
0;
}

virtualScrollBound =
true;
virtualScrollRoot =
scrollRoot;

virtualScrollHandler =
()=>{
if(
virtualPaintRaf
){
return;
}

virtualPaintRaf =
requestAnimationFrame(
()=>{
virtualPaintRaf =
0;
paintCoinListWindow(
list
);
}
);
};

scrollRoot.addEventListener(
"scroll",
virtualScrollHandler,
{
passive:
true
}
);

if(
typeof ResizeObserver !==
"undefined"
){
coinListResizeObserver?.disconnect?.();
coinListResizeObserver =
new ResizeObserver(
()=>{
if(
virtualPaintRaf
){
return;
}

virtualPaintRaf =
requestAnimationFrame(
()=>{
virtualPaintRaf =
0;
paintCoinListWindow(
list
);
}
);
}
);
coinListResizeObserver.observe(
scrollRoot
);
}

}

function paintCoinListWindow(
list
){

if(
!list
){
return;
}

if(
coinListRenderFrozen
){
coinListVirtualPaintPending =
true;
return;
}

coinListVirtualPaintPending =
false;

const scrollRoot =
resolveCoinListScrollRoot(
list
);
const data =
virtualCoinData;
const total =
data.length;
const viewHRaw =
scrollRoot.clientHeight ||
0;
const laidOut =
viewHRaw >=
COIN_ROW_HEIGHT_PX;
const scrollTop =
laidOut
? scrollRoot.scrollTop
: 0;
const viewH =
Math.max(
viewHRaw,
240
);
const start =
Math.max(
0,
Math.floor(
scrollTop /
COIN_ROW_HEIGHT_PX
) -
COIN_ROW_OVERSCAN
);
const end =
Math.min(
total,
Math.ceil(
(
scrollTop +
viewH
) /
COIN_ROW_HEIGHT_PX
) +
COIN_ROW_OVERSCAN
);

const prevScroll =
scrollTop;

list.innerHTML =
"";
coinElements.clear();

const topPad =
document.createElement(
"div"
);

topPad.setAttribute(
"aria-hidden",
"true"
);
topPad.style.height =
`${start * COIN_ROW_HEIGHT_PX}px`;
topPad.style.flex =
"0 0 auto";
list.appendChild(
topPad
);

for(
let i =
start;
i <
end;
i++
){

const item =
data[
i
];

if(
!item
){
continue;
}

const div =
createCoinRow(
item
);

div.style.boxSizing =
"border-box";
div.style.minHeight =
`${COIN_ROW_HEIGHT_PX}px`;

coinElements.set(
item.symbol,
div
);
list.appendChild(
div
);

}

const bottomPad =
document.createElement(
"div"
);

bottomPad.setAttribute(
"aria-hidden",
"true"
);
bottomPad.style.height =
`${Math.max(
0,
(
total -
end
) *
COIN_ROW_HEIGHT_PX
)}px`;
bottomPad.style.flex =
"0 0 auto";
list.appendChild(
bottomPad
);

void scrollRoot.scrollHeight;

if(
laidOut
){
scrollRoot.scrollTop =
prevScroll;
}else{
scrollRoot.scrollTop =
0;
}

applyCoinRowStates();

if(
laidOut &&
Math.abs(
scrollRoot.scrollTop -
prevScroll
) >
1 &&
!coinListScrollRestoreRaf
){
coinListScrollRestoreRaf =
requestAnimationFrame(
()=>{
coinListScrollRestoreRaf =
0;
paintCoinListWindow(
list
);
}
);
}

}

function renderListImpl(){

const list =
document.getElementById(
"coins-body"
);

if(
!list
){
return;
}

const data =
getFilteredMarketData();

data.sort(
sortData
);

updateCoinsSymbolHeaderCount(
data.length
);

const wasEmpty =
!virtualCoinData.length;

virtualCoinData =
data;
ensureCoinListVirtualScroll(
list
);

if(
wasEmpty &&
data.length
){
resolveCoinListScrollRoot(
list
).scrollTop =
0;
}

paintCoinListWindow(
list
);

}

export function createCoinRow(item){

const div =
document.createElement("div");

const isIndexLink =
!!item.href;

div.className =
isIndexLink
? "coin coin-index-link"
: "coin";

const showFlags =
!isIndexLink;

const flagCol =
showFlags
? `
<div class="col-flag">

<div class="coin-flag-wrap">
<button type="button" class="flag coin-flag-btn" data-coin-flag-trigger data-symbol="${escapeHtml(item.symbol)}" title="Выбрать флаг" aria-haspopup="true" aria-expanded="false" aria-pressed="false"></button>
<div class="coin-flag-menu hidden" role="menu">
<button type="button" class="flag coin-flag-pick flag--red" data-flag-group="red" title="Красный" role="menuitem"></button>
<button type="button" class="flag coin-flag-pick flag--green" data-flag-group="green" title="Зелёный" role="menuitem"></button>
<button type="button" class="flag coin-flag-pick flag--gray" data-flag-group="gray" title="Серый" role="menuitem"></button>
<button type="button" class="flag coin-flag-pick flag--blue" data-flag-group="blue" title="Синий (Терминал)" role="menuitem"></button>
</div>
</div>

</div>`
: `<div class="col-flag" aria-hidden="true"></div>`;

div.innerHTML = `
${flagCol}
<div class="coin-symbol">
${escapeHtml(item.symbol)}
</div>
<div class="coin-change24 col-change">
0.00%
</div>

<div class="coin-volume24 col-change">
—
</div>
`;

if(
isIndexLink
){

div.onclick = ()=>{
window.location.href =
item.href;
};

updateCoinRow(
item,
div
);

return div;

}

div.onclick = async e=>{

if(
e.target.closest(".coin-flag-wrap")
){
return;
}

if(
consumeTerminalGridCoin(
item.symbol
)
){
return;
}

hooks.setCoinsChartSymbol(item.symbol);
await hooks.loadSymbol(item.symbol);

};

const flagWrap =
div.querySelector(".coin-flag-wrap");

const flagTrigger =
flagWrap?.querySelector("[data-coin-flag-trigger]");

const flagMenu =
flagWrap?.querySelector(".coin-flag-menu");

if(flagTrigger){
hooks.updateCoinFlagButton(flagTrigger, item.symbol);
}

flagTrigger?.addEventListener("click", e=>{

e.stopPropagation();

if(
flagTrigger.classList.contains(
"favorite"
)
){
hooks.closeAllCoinFlagMenus(
flagWrap
);
flagMenu?.classList.add(
"hidden"
);
flagTrigger.setAttribute(
"aria-expanded",
"false"
);
hooks.applyCoinFavoriteGroup(
item.symbol,
"clear"
);
syncCoinListFreezeFromFlagMenus();
return;
}

const open =
!flagMenu?.classList.contains("hidden");

hooks.closeAllCoinFlagMenus(flagWrap);

if(open){
flagMenu?.classList.add("hidden");
flagTrigger.setAttribute("aria-expanded", "false");
}else{
flagMenu?.classList.remove("hidden");
flagTrigger.setAttribute("aria-expanded", "true");
}

syncCoinListFreezeFromFlagMenus();

});

flagMenu?.querySelectorAll("[data-flag-group]").forEach(btn=>{

btn.addEventListener("click", e=>{

e.stopPropagation();

flagMenu?.classList.add("hidden");
flagTrigger?.setAttribute("aria-expanded", "false");
syncCoinListFreezeFromFlagMenus();

hooks.applyCoinFavoriteGroup(
item.symbol,
btn.dataset.flagGroup
);

});

});

updateCoinRow(item, div);

return div;

}

export function formatCoinVolume24(
value
){

const n =
Number(
value
);

if(
!Number.isFinite(
n
) ||
n <=
0
){
return "—";
}

if(
n >=
1e9
){
return `${Number((n / 1e9).toFixed(2))}B`;
}

if(
n >=
1e6
){
return `${Number((n / 1e6).toFixed(2))}M`;
}

if(
n >=
1e3
){
return `${Number((n / 1e3).toFixed(2))}K`;
}

return String(
Math.round(
n
)
);

}

export function updateCoinRow(item, element=null){

const div =
element ||
coinElements.get(item.symbol);

if(!div){
return;
}

const change24El =
div.querySelector(".coin-change24");

const volume24El =
div.querySelector(".coin-volume24") ||
div.querySelector(".coin-change1h");

if(!change24El || !volume24El){
return;
}

if(item.change24 >= 0){

change24El.classList.add("coin-change-pos");
change24El.classList.remove("coin-change-neg");

}else{

change24El.classList.add("coin-change-neg");
change24El.classList.remove("coin-change-pos");

}

volume24El.classList.remove(
"coin-change-pos",
"coin-change-neg"
);
volume24El.classList.add(
"coin-volume24"
);

change24El.innerText =
`${item.change24.toFixed(2)}%`;

volume24El.innerText =
item.levelText ||
formatCoinVolume24(
item.volume24
);

}

export function applyCoinRowStates(){

coinElements.forEach(
(
el,
symbol
)=>{

el.classList.toggle(
"active",
symbol ===
coinsState().currentSymbol
);

el.classList.toggle(
"has-position",
positionPinEnabled &&
(
!isTradePage ||
isExchangeTradingEnabled()
) &&
hasOpenPosition(
symbol
)
);

}
);

}

/**
 * Keep active ticker in the visible scroll window (TradingView-like).
 * Works with virtual list + `.coins-table-scroll` (Trade/Algo) and plain #coins-body.
 */
let ensuringActiveCoinVisible =
false;

export function ensureActiveCoinVisible(){

if(
ensuringActiveCoinVisible
){
return;
}

const list =
document.getElementById(
"coins-body"
);

if(
!list
){
return;
}

const symbol =
String(
coinsState().currentSymbol ||
""
).trim().toUpperCase();

if(
!symbol
){
applyCoinRowStates();
return;
}

const data =
virtualCoinData;

if(
!Array.isArray(
data
) ||
!data.length
){
applyCoinRowStates();
return;
}

const index =
data.findIndex(
item=>
String(
item?.symbol ||
""
).trim().toUpperCase() ===
symbol
);

if(
index <
0
){
applyCoinRowStates();
return;
}

ensuringActiveCoinVisible =
true;

try{
const scrollRoot =
resolveCoinListScrollRoot(
list
);
const rowH =
COIN_ROW_HEIGHT_PX;
let headerH =
0;

if(
scrollRoot !==
list
){
const header =
scrollRoot.querySelector(
"#table-header"
);
headerH =
header?.offsetHeight ||
0;
}

const clientH =
scrollRoot.clientHeight ||
0;

if(
clientH <
rowH
){
applyCoinRowStates();
if(
coinListVisibleDeferTries <
12
){
coinListVisibleDeferTries +=
1;
if(
!coinListVisibleDeferRaf
){
coinListVisibleDeferRaf =
requestAnimationFrame(
()=>{
coinListVisibleDeferRaf =
0;
ensureActiveCoinVisible();
}
);
}
}
return;
}

coinListVisibleDeferTries =
0;

const viewH =
Math.max(
clientH,
rowH *
3
);
/*
  Sticky header occupies the top of the viewport inside scrollRoot.
  Keep one row of margin so the active coin is never clipped.
*/
const margin =
rowH;
const rowTop =
headerH +
index *
rowH;
const rowBottom =
rowTop +
rowH;
const viewTop =
scrollRoot.scrollTop +
headerH +
margin;
const viewBottom =
scrollRoot.scrollTop +
viewH -
margin;

let nextScroll =
scrollRoot.scrollTop;

if(
rowTop <
viewTop
){
nextScroll =
rowTop -
headerH -
margin;
}else if(
rowBottom >
viewBottom
){
nextScroll =
rowBottom -
viewH +
margin;
}

nextScroll =
Math.max(
0,
Math.round(
nextScroll
)
);

if(
Math.abs(
nextScroll -
scrollRoot.scrollTop
) >=
1
){
scrollRoot.scrollTop =
nextScroll;
}

paintCoinListWindow(
list
);
applyCoinRowStates();
}finally{
ensuringActiveCoinVisible =
false;
}

}

/** CSS `.active` only — do not scroll the list here (first load must stay at the top). */
export function highlightActiveSymbol(){

applyCoinRowStates();

}

export function compareInnerSort(a, b){

let result = 0;

if(coinsState().innerSortMode === "symbol"){

result =
a.symbol.localeCompare(
b.symbol
);

}else if(coinsState().innerSortMode === "24h"){

result =
a.change24 - b.change24;

}else if(coinsState().innerSortMode === "volume24"){

result =
(
Number(
a.volume24
) ||
0
) -
(
Number(
b.volume24
) ||
0
);

}

return coinsState().sortAsc
? result
: -result;

}

export function sortData(a,b){

if(
a.listPin ||
b.listPin
){
if(
a.listPin &&
b.listPin
){
return dominanceSymbolOrder(
a.symbol
) -
dominanceSymbolOrder(
b.symbol
);
}

return a.listPin
? -1
: 1;
}

if(
positionPinEnabled
){
const aPos =
hasOpenPosition(
a.symbol
);
const bPos =
hasOpenPosition(
b.symbol
);

if(
aPos &&
!bPos
){
return -1;
}

if(
!aPos &&
bPos
){
return 1;
}

}

const favorites =
coinsState().favorites ||
emptyFavorites();

if(coinsState().flagSortActive){

const ar =
flagSortRank(
getFavoriteGroup(a.symbol, favorites),
coinsState().flagSortAsc
);

const br =
flagSortRank(
getFavoriteGroup(b.symbol, favorites),
coinsState().flagSortAsc
);

if(ar !== br){
return ar - br;
}

}

return compareInnerSort(a, b);

}

if(
isTerminalPage
){
watchDominanceList(
()=>{
renderList();
}
);
}
