/**
 * Страница Скрипт — сетка виджетов (как Скринер), по одному на сетап сканера.
 */
import {
screenerGridAxisPx
} from "./screener-widgets.js?v=2e9baa9d";

import {
createScreenerChart,
createRSIChart,
applyChartPriceFormat,
applyScreenerZoom,
restoreScreenerViewport,
updateRsiBandLayout,
updateRsiLevelLinesLayout,
linkPairedChartTimeScales,
SCREENER_PAGE_MAX_BARS,
SCREENER_PAGE_VISIBLE_BARS,
SCREENER_PAGE_HISTORY_REQUESTS
} from "./chart-import.js?v=ef519598";

import {
loadMarketHistory,
getActiveExchangeId,
getExchangeDefinition
} from "./market-api.js?v=e0ff532c";

import {
calculateRSI,
alignRsiWithCandleTimes
} from "./indicators.js?v=85e28ecc";

import {
subscribeKline,
bindLiveCandleCatchup
} from "./market-ws.js?v=48fca60e";

import {
ensureOhlcRollover,
ingestLiveOhlcKline,
lastOhlcBar,
liveBarPeriodSec,
paintCatchupLiveSeries,
paintLiveOhlcSeries
} from "./chart/live-bar-roll.js?v=b31f3797";

import {
subscribeOhlcSecondTick
} from "./chart/ohlc-second-tick.js?v=d4fce2a0";

import {
fetchTickersInto
} from "./tickers.js?v=783adc86";

import {
isScreenerWidgetCurrent as isWidgetCurrentGuard
} from "./screener-widget-guard.js?v=0a29711c";

import {
mapWithConcurrency
} from "./load-concurrency.js?v=8a9792d3";

import {
getWidgetFlagHtml,
wireWidgetFlagUi,
updateWidgetFlagUi,
bindWidgetFlagGlobalListeners
} from "./widget-favorite-flag.js?v=387bc3a8";

const SCRIPT_MAX_CONCURRENT_CHART_LOADS =
4;

let refreshZoomFavoriteUi =
()=>{};
/** @type {null | typeof import("./screener-widget-zoom.js").mountScreenerWidgetZoom} */
let mountScreenerWidgetZoom =
null;
/** @type {null | typeof import("./screener-widget-zoom.js").openScreenerWidgetZoom} */
let openScreenerWidgetZoom =
null;
let scriptZoomModulePromise =
null;
/** @type {Promise<void>|null} */
let scriptZoomMountPromise =
null;

async function ensureScriptZoomModule(){

if(
!scriptZoomModulePromise
){
scriptZoomModulePromise =
import(
"./screener-widget-zoom.js?v=cbe6b8eb"
).then(
mod=>{
refreshZoomFavoriteUi =
mod.refreshZoomFavoriteUi;
mountScreenerWidgetZoom =
mod.mountScreenerWidgetZoom;
openScreenerWidgetZoom =
mod.openScreenerWidgetZoom;
return mod;
}
);
}

return scriptZoomModulePromise;

}

import {
PATTERN_SCAN_TF_LABELS,
PATTERN_SCAN_SIDE_LABELS
} from "./pattern-12-scanner.js?v=de3f89f6";

let patternOverlayApi =
null;

/** Видимое окно виджета Скрипта — как на Скринере. */
let resolvePatternVisibleBars =
()=>
SCREENER_PAGE_VISIBLE_BARS;

function patternVisibleBars(){

try{

const n =
Number(
resolvePatternVisibleBars()
);

if(
Number.isFinite(
n
) &&
n >
0
){
return Math.min(
SCREENER_PAGE_VISIBLE_BARS,
Math.max(
80,
Math.round(
n
)
)
);
}

}catch{
/* ignore */
}

return SCREENER_PAGE_VISIBLE_BARS;

}

async function ensurePatternOverlayApi(){

if(
!patternOverlayApi
){
patternOverlayApi =
await import(
"./screener-pattern-overlay.js?v=36a6e28c"
);
}

return patternOverlayApi;

}

function paintScriptWidgetLive(
widget,
renderToken,
activeWidgets,
{
isNewBar,
kind,
shifted
} = {}
){

const last =
lastOhlcBar(
widget.candles
);

paintLiveOhlcSeries(
widget.series,
widget.candles,
{
kind,
shifted
}
);

if(
last
){
applyChartPriceFormat(
widget.series,
last.close
);
}

if(
widget.rsiSeries &&
(
isNewBar ||
kind ===
"hist"
)
){
updateWidgetRsiData(
widget,
renderToken,
activeWidgets
);
}

if(
isNewBar ||
kind ===
"hist"
){
updateWidgetPatternData(
widget,
renderToken,
activeWidgets
);
}

if(
!widget.userAdjustedZoom &&
isNewBar
){

const total =
widget.candles.length;
const visible =
Math.min(
patternVisibleBars(),
total
);

restoreScreenerViewport(
widget.chart,
widget.chartEl.clientWidth,
visible,
total
);

}

}

function buildWidgetBodyHtml(
showRsi
){

if(
!showRsi
){
return `<div class="screener-chart"></div><div class="chart-time-scale"></div>`;
}

return `
<div class="screener-widget-body">
<div class="screener-chart"></div>
<div class="screener-rsi-wrap">
<div class="screener-rsi-band"></div>
<div class="rsi-level-line hidden" data-rsi-level="70" aria-hidden="true"></div>
<div class="rsi-level-line hidden" data-rsi-level="50" aria-hidden="true"></div>
<div class="rsi-level-line hidden" data-rsi-level="30" aria-hidden="true"></div>
<div class="screener-rsi-chart"></div>
</div>
<div class="chart-time-scale"></div>
</div>`;

}

function displaySymbol(
symbol
){

return String(
symbol ||
""
).replace(
/\.P$/i,
""
);

}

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

function formatVolume(
value
){

if(
!Number.isFinite(
value
) ||
value <=
0
){
return "—";
}

if(
value >=
1e9
){
return `${Number((value / 1e9).toFixed(2))}B`;
}

if(
value >=
1e6
){
return `${Number((value / 1e6).toFixed(2))}M`;
}

if(
value >=
1e3
){
return `${Number((value / 1e3).toFixed(2))}K`;
}

return String(
Math.round(
value
)
);

}

function activeExchangeLabel(){

return getExchangeDefinition(
getActiveExchangeId()
)?.name ||
"";

}

function widgetShowsRsi(
layout
){

return layout ===
4 ||
layout ===
6;

}

function isWidgetCurrent(
widget,
renderToken,
activeWidgets
){

return isWidgetCurrentGuard(
widget,
renderToken,
activeWidgets
);

}

function layoutWidgetRsi(
widget
){

if(
!widget?.rsiSeries ||
!widget?.rsiWrapEl
){
return;
}

updateRsiBandLayout(
widget.rsiSeries,
widget.rsiWrapEl.querySelector(
".screener-rsi-band"
)
);

updateRsiLevelLinesLayout(
widget.rsiSeries,
widget.rsiWrapEl
);

}

function updateWidgetRsiData(
widget,
renderToken,
activeWidgets
){

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
) ||
!widget?.rsiSeries ||
!widget.candles?.length
){
return;
}

try{

const raw =
calculateRSI(
widget.candles
);

const points =
alignRsiWithCandleTimes(
widget.candles,
raw
);

widget.rsiSeries.setData(
points
);

layoutWidgetRsi(
widget
);

}catch{
/* chart disposed */
}

}

async function mountWidgetPattern(
widget,
renderToken,
activeWidgets
){

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
)
){
return;
}

const api =
await ensurePatternOverlayApi();

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
)
){
return;
}

api.mountScreenerPatternOverlay(
widget
);

}

function destroyWidgetPattern(
widget
){

widget?.patternOverlayDestroy?.();

}

function updateWidgetPatternData(
widget,
renderToken,
activeWidgets
){

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
)
){
return;
}

try{
widget?.patternOverlayRecompute?.();
}catch{
/* chart disposed */
}

}

function attachWidgetKlineStream(
widget,
renderToken,
activeWidgets
){

const {
symbol,
tf
} =
widget;

if(
!widget.candles.length
){
return;
}

widget.unsubKline?.();

const unsub =
subscribeKline(
symbol,
tf,
candle=>{

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
)
){
return;
}

try{

const maxLen =
widget.userAdjustedZoom
? 0
: SCREENER_PAGE_MAX_BARS;
const {
rolled,
kind,
shifted
} =
ingestLiveOhlcKline(
widget.candles,
candle,
liveBarPeriodSec(
tf
),
maxLen
);

if(
!kind &&
!rolled
){
return;
}

paintScriptWidgetLive(
widget,
renderToken,
activeWidgets,
{
isNewBar:
kind ===
"new" ||
rolled,
kind,
shifted
}
);

}catch{
/* chart disposed */
}

}
);
const unsubSecondTick =
subscribeOhlcSecondTick(
()=>{

if(
!isWidgetCurrent(
widget,
renderToken,
activeWidgets
) ||
!widget.candles.length
){
return;
}

if(
!ensureOhlcRollover(
widget.candles,
liveBarPeriodSec(
tf
)
)
){
return;
}

try{
paintScriptWidgetLive(
widget,
renderToken,
activeWidgets,
{
isNewBar:
true,
kind:
"new"
}
);
}catch{
/* chart disposed */
}

}
);

const unbindCatchup =
bindLiveCandleCatchup({
getSymbol:
()=>
widget.symbol,
getTf:
()=>
widget.tf,
getCandles:
()=>
widget.candles,
maxLen:
widget.userAdjustedZoom
? 0
: SCREENER_PAGE_MAX_BARS,
isAlive:
()=>
isWidgetCurrent(
widget,
renderToken,
activeWidgets
),
paint:
(rows, info)=>{
paintCatchupLiveSeries(
widget.series,
rows,
widget.chart,
info?.appended,
info?.prevLen
);
paintScriptWidgetLive(
widget,
renderToken,
activeWidgets,
{
isNewBar:
false,
kind:
"hist"
}
);
}
});

widget.unsubKline =
()=>{
unbindCatchup?.();
unsub?.();
unsubSecondTick?.();
};

}

export function createScriptWidgetGrid(
{
gridEl,
paginationEl,
statusEl,
onPersist,
getScanIndicatorId
}
){

let layout =
9;
let currentPage =
1;
let activeWidgets =
[];
let renderToken =
0;
let unmountZoom =
null;
let zoomMountStarted =
false;
const tickerMap =
new Map();
let tickerPollTimer =
null;

resolvePatternVisibleBars =
()=>
SCREENER_PAGE_VISIBLE_BARS;

function updateWidgetMeta(
symbol,
root
){

const tick =
tickerMap.get(
symbol
) ||
tickerMap.get(
displaySymbol(
symbol
)
);

const volEl =
root?.querySelector(
".screener-volume"
);
const chEl =
root?.querySelector(
".screener-change"
);

if(
!tick
){
return;
}

if(
volEl
){
const valueEl =
volEl.querySelector(
".screener-volume-value"
);
const compact =
formatVolume(
tick.volume24
);

if(
valueEl
){
valueEl.textContent =
compact;
}else{
volEl.innerHTML =
`Объём 24ч <span class="screener-volume-value">${compact}</span>`;
}
}

if(
chEl
){
const ch =
tick.change24 ??
0;

chEl.textContent =
`${ch >= 0 ? "+" : ""}${ch.toFixed(2)}%`;
chEl.className =
`screener-change ${ch >= 0 ? "positive" : "negative"}`;
}

}

function refreshWidgetTickerMeta(){

activeWidgets.forEach(
widget=>{
updateWidgetMeta(
widget.symbol,
widget.root
);
}
);

}

async function refreshTickersMeta(){

try{
await fetchTickersInto(
tickerMap
);
}catch{
/* ignore */
}

refreshWidgetTickerMeta();

}

function startTickerMetaPoll(){

if(
tickerPollTimer !=
null
){
return;
}

void refreshTickersMeta();
tickerPollTimer =
setInterval(
()=>{
void refreshTickersMeta();
},
15000
);

}

function stopTickerMetaPoll(){

if(
tickerPollTimer !=
null
){
clearInterval(
tickerPollTimer
);
tickerPollTimer =
null;
}

}

function pageSize(){

return layout;

}

function scriptAxisPx(){

return screenerGridAxisPx(
layout
);

}

function applyScriptGridAxis(){

const px =
scriptAxisPx();

if(
gridEl
){
gridEl.style.setProperty(
"--screener-axis-px",
`${px}px`
);
}

let maxW =
56;
let measured =
false;

for(
const widget of activeWidgets
){

widget.chart?.setAxisLabelPx?.(
px
);
widget.rsiChart?.setAxisLabelPx?.(
px
);
widget.chart?.flushLayout?.();

if(
!widget.candles?.length
){
continue;
}

const width =
Number(
widget.chart?.measurePriceAxis?.()
);

if(
width >
0
){
measured =
true;
maxW =
Math.max(
maxW,
width
);
}

}

if(
!measured
){
return;
}

const locked =
Math.max(
56,
Math.ceil(
maxW
)
);

for(
const widget of activeWidgets
){

widget.chart?.setAxisWidth?.(
locked
);
widget.rsiChart?.setAxisWidth?.(
locked
);

if(
widget.rsiWrapEl
){
widget.rsiWrapEl.style.setProperty(
"--chart-scale-width",
`${locked}px`
);
}

widget.chart?.flushLayout?.();
widget.rsiChart?.flushLayout?.();

}

}

function totalPages(
rowCount
){

const size =
pageSize();

if(
!rowCount ||
!size
){
return 1;
}

return Math.max(
1,
Math.ceil(
rowCount /
size
)
);

}

function clampPage(
rowCount
){

const total =
totalPages(
rowCount
);

if(
currentPage >
total
){
currentPage =
total;
}

if(
currentPage <
1
){
currentPage =
1;
}

}

function rowsForPage(
rows
){

const size =
pageSize();
const start =
(
currentPage -
1
) *
size;

return rows.slice(
start,
start +
size
);

}

function gridClass(){

return `grid-${layout}`;

}

function setStatus(
text,
loading
){

if(
!statusEl
){
return;
}

if(
!text
){
statusEl.classList.add(
"hidden"
);
statusEl.textContent =
"";
return;
}

statusEl.textContent =
text;
statusEl.classList.toggle(
"hidden",
false
);
statusEl.classList.toggle(
"loading",
!!loading
);

}

function syncChartSize(
widget,
renderTokenRef,
activeWidgetsRef
){

if(
!isWidgetCurrent(
widget,
renderTokenRef,
activeWidgetsRef
)
){
return 0;
}

try{

const root =
widget.root;
const chart =
widget.chart;
const chartEl =
widget.chartEl;
const w =
chartEl.clientWidth;
const h =
chartEl.clientHeight;

if(
w <
2 ||
h <
2
){
return 0;
}

const axisPx =
scriptAxisPx();

chart.setAxisLabelPx?.(
axisPx
);
widget.rsiChart?.setAxisLabelPx?.(
axisPx
);

chart.applyOptions({
width:
w,
height:
h
});

if(
widget.rsiChart &&
widget.rsiChartEl
){

const body =
root.querySelector(
".screener-widget-body"
);
const rsiH =
widget.rsiChartEl.clientHeight;

widget.rsiChart.applyOptions({
width:
w,
height:
Math.max(
rsiH,
40
)
});

layoutWidgetRsi(
widget
);

}

if(
widget.userAdjustedZoom
){

const range =
chart.timeScale().getVisibleLogicalRange();

if(
!range
){
return 0;
}

return Math.max(
0,
Math.round(
range.to -
range.from
)
);

}

return applyScreenerZoom(
chart,
widget.series,
widget.candles,
w,
h,
{
visibleBars:
patternVisibleBars()
}
);

}catch{
return 0;
}finally{
widget.patternOverlayRedraw?.();
}

}

/*
 * Первый кадр нельзя показывать, пока клетка сетки ещё не
 * получила свой размер: иначе шкала рисуется крупной и
 * через долю секунды перерисовывается.
 */
async function settleWidgetChartPaint(
widget,
renderTokenRef,
activeWidgetsRef
){

let prevW =
-1;
let prevH =
-1;
let stable =
0;

for(
let i =
0;
i <
8 &&
stable <
2;
i++
){

await new Promise(
resolve=>
requestAnimationFrame(
resolve
)
);

if(
!isWidgetCurrent(
widget,
renderTokenRef,
activeWidgetsRef
)
){
return;
}

const w =
widget.chartEl?.clientWidth ||
0;
const h =
widget.chartEl?.clientHeight ||
0;

if(
w >
2 &&
h >
2 &&
w ===
prevW &&
h ===
prevH
){
stable++;
}else{
stable =
0;
}

prevW =
w;
prevH =
h;

}

if(
!isWidgetCurrent(
widget,
renderTokenRef,
activeWidgetsRef
)
){
return;
}

try{
widget.syncChartSize?.();
}catch{
/* chart disposed */
}

widget.chart?.setAxisLabelPx?.(
scriptAxisPx()
);
widget.rsiChart?.setAxisLabelPx?.(
scriptAxisPx()
);
widget.chart?.flushLayout?.();
widget.rsiChart?.flushLayout?.();

await new Promise(
resolve=>
requestAnimationFrame(
()=>
requestAnimationFrame(
resolve
)
)
);

if(
!isWidgetCurrent(
widget,
renderTokenRef,
activeWidgetsRef
)
){
return;
}

try{
widget.syncChartSize?.();
}catch{
/* chart disposed */
}

widget.chart?.flushLayout?.();
widget.rsiChart?.flushLayout?.();

}

function createWidget(
row,
loadId,
chartTf
){

const showRsi =
widgetShowsRsi(
layout
);
const tfLabel =
PATTERN_SCAN_TF_LABELS[
row.tf
] ||
row.tf;
const sideLabel =
PATTERN_SCAN_SIDE_LABELS[
row.side
] ||
row.side;
const sideClass =
row.side ===
"long"
? "script-side-long"
: "script-side-short";

const root =
document.createElement(
"article"
);

root.className =
showRsi
? "screener-widget has-rsi script-widget screener-osc-settling script-axis-pending"
: "screener-widget script-widget screener-osc-settling script-axis-pending";
root.dataset.symbol =
row.symbol;
root.dataset.tf =
chartTf;
root.dataset.scanTf =
row.tf;

const exchangeLabel =
activeExchangeLabel();
const metaParts =
[
tfLabel
];

if(
exchangeLabel
){
metaParts.push(
exchangeLabel
);
}

root.innerHTML =
`
<div class="screener-widget-header">
<div class="screener-header-left">
${getWidgetFlagHtml()}
<div class="screener-symbol">${escapeHtml(displaySymbol(row.symbol))}</div>
<span class="script-widget-meta">${metaParts.join(" · ")}</span>
<span class="script-widget-side ${sideClass}">${sideLabel}</span>
</div>
<div class="screener-header-right">
<div class="screener-meta">
<span class="screener-change">—</span>
<span class="screener-volume">Объём 24ч <span class="screener-volume-value">—</span></span>
</div>
<button class="screener-open" type="button" title="Открыть в Терминале">↗</button>
</div>
</div>
${buildWidgetBodyHtml(showRsi)}
`;

wireWidgetFlagUi(
root,
()=>
row.symbol,
()=>{
refreshAllWidgetFlags();
},
()=>
chartTf
);

updateWidgetFlagUi(
root,
row.symbol
);

root.querySelector(
".screener-open"
).onclick =
event=>{
event.stopPropagation();
const exchangeId =
encodeURIComponent(
getActiveExchangeId() ||
""
);
window.location.href =
`/terminal.html?symbol=${encodeURIComponent(row.symbol)}&tf=${encodeURIComponent(chartTf)}${exchangeId ? `&exchange=${exchangeId}` : ""}`;
};

const chartEl =
root.querySelector(
".screener-chart"
);

const {
chart,
series
} =
createScreenerChart(
chartEl,
{
axisLabelPx:
scriptAxisPx()
}
);

const widget =
{
symbol:
row.symbol,
tf:
chartTf,
scanTf:
row.tf,
side:
row.side,
scanIndicatorId:
typeof getScanIndicatorId ===
"function"
? getScanIndicatorId()
: "pattern-12",
root,
chart,
series,
chartEl,
loadId,
disposed:
false,
unlinkTimeScales:
null,
candles: [],
userAdjustedZoom:
false,
rsiChart:
null,
rsiSeries:
null,
rsiChartEl:
null,
rsiWrapEl:
null
};

if(
showRsi
){

const rsiWrapEl =
root.querySelector(
".screener-rsi-wrap"
);
const rsiChartEl =
root.querySelector(
".screener-rsi-chart"
);
const rsiPair =
createRSIChart(
rsiChartEl,
{
axisLabelPx:
scriptAxisPx()
}
);

widget.rsiWrapEl =
rsiWrapEl;
widget.rsiChartEl =
rsiChartEl;
widget.rsiChart =
rsiPair.chart;
widget.rsiSeries =
rsiPair.series;

chart.applyOptions({
timeScale:{
visible:
true,
timeVisible:
true,
ticksVisible:
true,
borderColor:
"#1f2937",
borderVisible:
true,
secondsVisible:
false
}
});

widget.rsiChart.applyOptions({
timeScale:{
visible:
false,
timeVisible:
false,
ticksVisible:
false,
borderVisible:
false
},
rightPriceScale:{
borderVisible:
false
}
});

widget.unlinkTimeScales =
linkPairedChartTimeScales(
chart,
widget.rsiChart,
()=>{

if(
isWidgetCurrent(
widget,
renderToken,
activeWidgets
)
){
layoutWidgetRsi(
widget
);
}

}
);

}

function markUserZoom(){

widget.userAdjustedZoom =
true;

}

chartEl.addEventListener(
"wheel",
markUserZoom,
{
passive:
true
}
);
chartEl.addEventListener(
"mousedown",
markUserZoom
);
chartEl.addEventListener(
"touchstart",
markUserZoom,
{
passive:
true
}
);

const syncSize =
()=>{
syncChartSize(
widget,
renderToken,
activeWidgets
);
};

const resizeTarget =
root.querySelector(
".screener-widget-body"
) ||
chartEl;
const resizeObserver =
new ResizeObserver(
syncSize
);

resizeObserver.observe(
resizeTarget
);
widget.resizeObserver =
resizeObserver;
widget.syncChartSize =
syncSize;

requestAnimationFrame(
syncSize
);

return widget;

}

function destroyWidgets(){

activeWidgets.forEach(
widget=>{

widget.disposed =
true;
widget.unsubKline?.();
destroyWidgetPattern(
widget
);

try{
widget.unlinkTimeScales?.();
}catch{
/* ignore */
}

widget.unlinkTimeScales =
null;
widget.resizeObserver?.disconnect?.();

try{
widget.chart?.remove?.();
}catch{
/* ignore */
}

try{
widget.rsiChart?.remove?.();
}catch{
/* ignore */
}

widget.root?.remove?.();

}
);

activeWidgets =
[];

if(
gridEl
){
gridEl.innerHTML =
"";
}

}

async function loadWidgetChart(
widget,
renderTokenRef,
activeWidgetsRef
){

const {
symbol,
tf,
chart,
series,
chartEl,
loadId
} =
widget;

chartEl.classList.add(
"loading"
);

try{

const candles =
await loadMarketHistory(
symbol,
tf,
SCREENER_PAGE_HISTORY_REQUESTS,
{
parallel:
true
}
);

if(
loadId !==
renderTokenRef
){
return;
}

if(
!candles.length
){
return;
}

const loaded =
candles.length >
SCREENER_PAGE_MAX_BARS
? candles.slice(
-SCREENER_PAGE_MAX_BARS
)
: candles;

widget.candles =
loaded;
widget.userAdjustedZoom =
false;

if(
!isWidgetCurrent(
widget,
renderTokenRef,
activeWidgetsRef
)
){
return;
}

series.setData(
loaded
);

applyChartPriceFormat(
series,
loaded[
loaded.length -
1
].close
);

updateWidgetRsiData(
widget,
renderTokenRef,
activeWidgetsRef
);
updateWidgetPatternData(
widget,
renderTokenRef,
activeWidgetsRef
);

attachWidgetKlineStream(
widget,
renderTokenRef,
activeWidgetsRef
);

await settleWidgetChartPaint(
widget,
renderTokenRef,
activeWidgetsRef
);

void mountWidgetPattern(
widget,
renderTokenRef,
activeWidgetsRef
);

}catch(
err
){
console.error(
"Script widget chart:",
symbol,
tf,
err
);
}finally{

if(
loadId ===
renderTokenRef
){
chartEl.classList.remove(
"loading"
);
}

}

}

function renderPagination(
rowCount
){

if(
!paginationEl
){
return;
}

clampPage(
rowCount
);

const total =
totalPages(
rowCount
);

paginationEl.innerHTML =
"";

const prev =
document.createElement(
"button"
);
prev.className =
"page-btn page-nav-prev";
prev.setAttribute(
"aria-label",
"Предыдущая страница"
);
prev.textContent =
"‹";
prev.disabled =
currentPage <=
1;
prev.onclick =
()=>{
currentPage--;
onPersist?.({
layout,
page:
currentPage
});
void renderPage(
cachedRows,
cachedChartTfFilter
);
};

paginationEl.appendChild(
prev
);

const pagesWrap =
document.createElement(
"div"
);
pagesWrap.className =
"pagination-pages";
paginationEl.appendChild(
pagesWrap
);

for(
let p =
1;
p <=
total;
p++
){

const btn =
document.createElement(
"button"
);
btn.className =
`page-btn${p === currentPage ? " active" : ""}`;
btn.textContent =
String(
p
);
btn.onclick =
()=>{

if(
p ===
currentPage
){
return;
}

currentPage =
p;
onPersist?.({
layout,
page:
currentPage
});
void renderPage(
cachedRows,
cachedChartTfFilter
);

};
pagesWrap.appendChild(
btn
);

}

const next =
document.createElement(
"button"
);
next.className =
"page-btn page-nav-next";
next.setAttribute(
"aria-label",
"Следующая страница"
);
next.textContent =
"›";
next.disabled =
currentPage >=
total;
next.onclick =
()=>{
currentPage++;
onPersist?.({
layout,
page:
currentPage
});
void renderPage(
cachedRows,
cachedChartTfFilter
);
};

paginationEl.appendChild(
next
);

}

let cachedRows =
[];
let cachedChartTfFilter =
"all";

function resolveWidgetChartTf(
_chartTfFilter,
row
){

return row.tf;

}

async function renderPage(
rows,
chartTfFilter =
cachedChartTfFilter
){

cachedRows =
rows;
cachedChartTfFilter =
chartTfFilter ||
"all";

const loadId =
++renderToken;

if(
gridEl
){
gridEl.className =
gridClass();
gridEl.style.setProperty(
"--screener-axis-px",
`${scriptAxisPx()}px`
);
}

renderPagination(
rows.length
);

if(
!rows.length
){

destroyWidgets();
setStatus(
"Нет сетапов",
false
);
return;
}

const pageRows =
rowsForPage(
rows
);

if(
!pageRows.length
){

destroyWidgets();
setStatus(
"Нет сетапов на этой странице",
false
);
return;
}

setStatus(
`Загрузка графиков (${pageRows.length})…`,
true
);

const nextWidgets =
pageRows.map(
row=>
createWidget(
row,
loadId,
resolveWidgetChartTf(
cachedChartTfFilter,
row
)
)
);

destroyWidgets();

const fragment =
document.createDocumentFragment();

nextWidgets.forEach(
widget=>{
fragment.appendChild(
widget.root
);
}
);

gridEl.appendChild(
fragment
);
activeWidgets =
nextWidgets;

void refreshTickersMeta();

const chartLoads =
mapWithConcurrency(
activeWidgets.map(
widget=>
()=>
loadWidgetChart(
widget,
renderToken,
activeWidgets
)
),
SCRIPT_MAX_CONCURRENT_CHART_LOADS
);

void Promise.all(
chartLoads
).then(
async()=>{

if(
loadId !==
renderToken
){
return;
}

applyScriptGridAxis();

await new Promise(
resolve=>
requestAnimationFrame(
()=>
requestAnimationFrame(
resolve
)
)
);

if(
loadId !==
renderToken
){
return;
}

for(
const widget of activeWidgets
){
widget.root?.classList.remove(
"script-axis-pending",
"screener-osc-settling"
);
}

setStatus(
"",
false
);

}
);

}

function setLayout(
next
){

const n =
Number(
next
);

if(
n !==
4 &&
n !==
6 &&
n !==
9
){
return;
}

layout =
n;
currentPage =
1;
onPersist?.({
layout,
page:
currentPage
});

}

function restoreLayoutState(
nextLayout,
nextPage
){

const n =
Number(
nextLayout
);

if(
n ===
4 ||
n ===
6 ||
n ===
9
){
layout =
n;
}

currentPage =
Math.max(
1,
Number(
nextPage
) ||
1
);

}

function refreshAllWidgetFlags(){

activeWidgets.forEach(
widget=>{
updateWidgetFlagUi(
widget.root,
widget.symbol
);
refreshZoomFavoriteUi(
widget.symbol
);
}
);

}

function mountZoom(){

if(
unmountZoom
){
return Promise.resolve();
}

if(
scriptZoomMountPromise
){
return scriptZoomMountPromise;
}

zoomMountStarted =
true;

scriptZoomMountPromise =
ensureScriptZoomModule().then(
()=>{
if(
unmountZoom ||
typeof mountScreenerWidgetZoom !==
"function"
){
return;
}

unmountZoom =
mountScreenerWidgetZoom(
{
gridElId:
"script-grid",
resolveWidget:
root=>
activeWidgets.find(
w=>
w.root ===
root
),
getCurrentTF:()=>
cachedChartTfFilter ===
"all"
? (
cachedRows[
0
]?.tf ||
"15"
)
: cachedChartTfFilter,
getZoomWidgets:()=>
activeWidgets.slice(),
shiftZoomPage:
async dir=>{
const total =
totalPages(
cachedRows.length
);
const next =
Math.max(
1,
Math.min(
total,
currentPage +
dir
)
);

if(
next ===
currentPage
){
return false;
}

currentPage =
next;
onPersist?.(
{
layout,
page:
currentPage
}
);
await renderPage(
cachedRows,
cachedChartTfFilter
);
return true;
},
isPatternOverlayEnabled:()=>
true,
wireFlagUi:
(
root,
symbol
)=>
wireWidgetFlagUi(
root,
()=>
symbol,
()=>{
refreshAllWidgetFlags();
refreshZoomFavoriteUi(
symbol
);
}
),
updateFlagUi:
updateWidgetFlagUi,
flagWrapHtml:
getWidgetFlagHtml()
}
);
}
);

return scriptZoomMountPromise;

}

bindWidgetFlagGlobalListeners(
refreshAllWidgetFlags
);

function destroy(){

stopTickerMetaPoll();
destroyWidgets();
unmountZoom?.();
unmountZoom =
null;
zoomMountStarted =
false;
scriptZoomMountPromise =
null;
cachedRows =
[];
tickerMap.clear();

}

mountZoom();
startTickerMetaPoll();

return {
renderPage,
destroy,
setLayout,
restoreLayoutState,
getLayout:()=>
layout,
getPage:()=>
currentPage,
goToPage(
page,
rowCount =
cachedRows.length
){

const total =
totalPages(
rowCount
);
const next =
Math.max(
1,
Math.min(
total,
page
)
);

if(
next ===
currentPage
){
return;
}

currentPage =
next;
onPersist?.({
layout,
page:
currentPage
});
void renderPage(
cachedRows,
cachedChartTfFilter
);

},
syncLayoutLabel:(
labelEl
)=>{

if(
labelEl
){
labelEl.textContent =
String(
layout
);
}

},
syncLayoutMenu:(
menuEl
)=>{

menuEl?.querySelectorAll?.(
"button[data-layout]"
)?.forEach(
btn=>{
btn.classList.toggle(
"active",
Number(
btn.dataset.layout
) ===
layout
);
}
);

}
};

}
