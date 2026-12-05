import {
loadMarketHistory,
getActiveExchangeId
} from "./market-api.js?v=794d6779";

import {
peekHistoryCache,
putHistoryCache,
mergeCandleRows,
logicalIndexShift
} from "./market-history-cache.js?v=2e3913a7";

import {
createScreenerChart,
createRSIChart,
applyChartPriceFormat,
applyScreenerZoom,
restoreScreenerViewport,
linkPairedChartTimeScales,
syncLinkedChartTimescales,
equalizeLinkedPanePriceScales,
mountChartPriceHud,
mountWidgetStackCrosshair,
SCREENER_PAGE_VISIBLE_BARS,
SCREENER_PAGE_MAX_BARS,
SCREENER_PAGE_HISTORY_REQUESTS
} from "./chart-import.js?v=07a54463";

import {
isIpadWebViewport
} from "./ipad-web-viewport.js?v=68cc93ec";

import {
subscribeKline,
bindLiveCandleCatchup
} from "./market-ws.js?v=a0b26600";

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
SCREENER_WIDGET_OSCILLATOR_AO,
SCREENER_WIDGET_OSCILLATOR_MACD,
createScreenerAoChart,
createScreenerMacdChart,
isScreenerHistogramOscillator
} from "./screener-widget-oscillator.js?v=b189da16";

import {
readStoredRsiPaneSettings
} from "./indicators/rsi-pane.js?v=d7ad43e7";

let deps = null;

/** Ширина ценовой шкалы виджетов Скринера (1 = без изменения). */
const SCREENER_AXIS_WIDTH_SCALE =
0.9;

export function screenerGridAxisPx(
count
){

const cells =
Number(
count
);

if(
!(
cells >
0
)
){
return 12;
}

if(
cells <=
1
){
return 12;
}

if(
cells <=
3
){
return 11;
}

if(
cells <=
6
){
return 10;
}

return 9;

}

function screenerAxisPx(){

const count =
Number(
deps?.getLayout?.() ||
deps?.activeWidgets?.length ||
1
);

return screenerGridAxisPx(
count
);

}

let screenerAxisTimer =
0;
const screenerAxisBound =
new WeakSet();

function scheduleScreenerGridAxis(){

if(
screenerAxisTimer
){
return;
}

screenerAxisTimer =
window.setTimeout(
()=>{
screenerAxisTimer =
0;
applyScreenerGridAxis();
},
80
);

}

function bindScreenerAxisSync(
chart
){

if(
!chart ||
screenerAxisBound.has(
chart
)
){
return;
}

screenerAxisBound.add(
chart
);

try{
let armed =
false;
chart.timeScale?.().subscribeVisibleLogicalRangeChange?.(
()=>{
if(
armed
){
scheduleScreenerGridAxis();
}
}
);
window.setTimeout(
()=>{
armed =
true;
},
500
);
}catch{
/* ignore */
}

}

export function applyScreenerGridAxis(){

const widgets =
deps?.activeWidgets ||
[];
const px =
screenerAxisPx();
const charts =
[];

for(
const widget of
widgets
){

for(
const chart of [
widget?.chart,
widget?.rsiChart
]
){

if(
!chart?.setAxisLabelPx
){
continue;
}

chart.setAxisLabelPx(
px
);
bindScreenerAxisSync(
chart
);
charts.push(
chart
);

}

}

let width =
56;
let measured =
false;

for(
const widget of
widgets
){

if(
!widget?.candles?.length
){
continue;
}

for(
const chart of [
widget.chart,
widget.rsiChart
]
){

const need =
Number(
chart?.measurePriceAxis?.()
);

if(
Number.isFinite(
need
) &&
need >
0
){
width =
Math.max(
width,
need
);
measured =
true;
}

}

}

if(
!measured
){
return;
}

/* Пробуем: ценовая шкала виджетов на 10% у́же (откат — убрать множитель). */
width =
Math.max(
40,
Math.round(
width *
SCREENER_AXIS_WIDTH_SCALE
)
);

for(
const chart of
charts
){
chart.setAxisWidth?.(
width
);
}

for(
const widget of
widgets
){
widget?.rsiWrapEl?.style.setProperty(
"--chart-scale-width",
`${Math.round(width)}px`
);
}

}

export function bindScreenerWidgets(next){
deps = next;
}

function paintScreenerWidgetLive(
widget,
{
isNewBar,
kind,
shifted
} = {}
){

const {
chart,
series,
chartEl
} =
widget;
const last =
lastOhlcBar(
widget.candles
);

paintLiveOhlcSeries(
series,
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
series,
last.close
);
}

if(
widget.rsiSeries &&
(
isNewBar ||
kind ===
"hist" ||
isScreenerHistogramOscillator(
widget.oscKind
)
)
){
deps.updateWidgetRsiData(
widget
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
SCREENER_PAGE_VISIBLE_BARS,
total
);

restoreScreenerViewport(
chart,
chartEl.clientWidth,
visible,
total
);

}

}

export function destroyWidgets(){

deps.activeWidgets.forEach(w=>{

w.disposed =
true;

cancelScheduledPark(
w
);

unobserveWidgetKlineVisibility(
w
);

w.unsubKline?.();

w.priceHudCtrl?.stop?.();
w.priceHudCtrl = null;

try{
w.disposeCrosshair?.();
}catch{
/* ignore */
}

w.disposeCrosshair =
null;

try{
w.unlinkTimeScales?.();
}catch{
/* ignore */
}

w.unlinkTimeScales =
null;

if(w.resizeObserver){
w.resizeObserver.disconnect();
}

if(w.chart){

try{
w.chart.remove();
}catch{
/* ignore */
}

}

if(w.rsiChart){

try{
w.rsiChart.remove();
}catch{
/* ignore */
}

}

w.root?.remove();

});

deps.activeWidgets = [];
deps.gridEl.innerHTML = "";

}

export function updateWidgetMeta(symbol, root){

const tick =
deps.tickerMap.get(symbol);

const volEl =
root.querySelector(".screener-volume");

const chEl =
root.querySelector(".screener-change");

if(!tick){
return;
}

if(volEl){
const valueEl =
volEl.querySelector(
".screener-volume-value"
);
const compact =
deps.formatVolume(
tick.volume24
);

if(
valueEl
){
if(
valueEl.textContent !==
compact
){
valueEl.textContent =
compact;
}
}else{
volEl.innerHTML =
`Объём 24ч <span class="screener-volume-value">${compact}</span>`;
}
}

if(chEl){

const ch =
tick.change24 ?? 0;
const nextText =
`${ch >= 0 ? "+" : ""}${ch.toFixed(2)}%`;
const nextClass =
`screener-change ${ch >= 0 ? "positive" : "negative"}`;

if(
chEl.textContent !==
nextText
){
chEl.textContent =
nextText;
}

if(
chEl.className !==
nextClass
){
chEl.className =
nextClass;
}

}

}

function openTerminal(symbol, e){

if(e){
e.stopPropagation();
}

window.location.href =
`terminal.html?symbol=${encodeURIComponent(symbol)}&tf=${encodeURIComponent(deps.currentTF)}`;

}

const SCREENER_KLINE_VISIBILITY_MARGIN =
"200px 0px";

const SCREENER_PARK_DELAY_MS =
400;

const screenerParkTimers =
new WeakMap();

let screenerKlineVisibilityObserver =
null;

function cancelScheduledPark(
widget
){

const timer =
screenerParkTimers.get(
widget
);

if(
!timer
){
return;
}

clearTimeout(
timer
);
screenerParkTimers.delete(
widget
);

}

function scheduleParkWidgetSurface(
widget
){

if(
!widget ||
widget.disposed ||
widget.chartParked ||
screenerParkTimers.has(
widget
)
){
return;
}

const timer =
setTimeout(
()=>{
screenerParkTimers.delete(
widget
);

if(
widget.disposed ||
isScreenerWidgetInView(
widget.root
)
){
return;
}

parkWidgetSurface(
widget
);
},
SCREENER_PARK_DELAY_MS
);

screenerParkTimers.set(
widget,
timer
);

}

function ensureScreenerKlineVisibilityObserver(){

if(
screenerKlineVisibilityObserver ||
typeof IntersectionObserver ===
"undefined"
){
return;
}

screenerKlineVisibilityObserver =
new IntersectionObserver(
entries=>{

entries.forEach(
entry=>{

const widget =
deps.activeWidgets.find(
w=>
w.root ===
entry.target
);

if(
!widget
){
return;
}

if(
entry.isIntersecting ||
isScreenerWidgetInView(
widget.root
)
){
cancelScheduledPark(
widget
);
resumeWidgetSurface(
widget
);
}else{
scheduleParkWidgetSurface(
widget
);
}

}
);

},
{
rootMargin:
SCREENER_KLINE_VISIBILITY_MARGIN,
threshold:
0.01
}
);

}

export function observeWidgetKlineVisibility(
widget
){

ensureScreenerKlineVisibilityObserver();
screenerKlineVisibilityObserver?.observe(
widget.root
);

}

function unobserveWidgetKlineVisibility(
widget
){

screenerKlineVisibilityObserver?.unobserve(
widget.root
);
cancelScheduledPark(
widget
);

}

function parkWidgetSurface(
widget
){

if(
!widget ||
widget.disposed ||
widget.chartParked
){
return;
}

widget.unsubKline?.();
widget.unsubKline =
null;

widget.priceHudCtrl?.stop?.();
widget.priceHudCtrl = null;

try{
widget.disposeCrosshair?.();
}catch{
/* ignore */
}

widget.disposeCrosshair =
null;

try{
widget.unlinkTimeScales?.();
}catch{
/* ignore */
}

widget.unlinkTimeScales =
null;

try{
widget.chart?.remove();
}catch{
/* ignore */
}

try{
widget.rsiChart?.remove();
}catch{
/* ignore */
}

widget.chart =
null;
widget.series =
null;
widget.rsiChart =
null;
widget.rsiSeries =
null;
widget.macdHistSeries =
null;
widget.macdSignalSeries =
null;
widget.chartParked =
true;
widget._rsiPlaced =
false;
widget._lastRsiSizeKey =
"";
widget._lastChartSizeKey =
"";
widget._lastZoomCandleLen =
0;

}

function resumeWidgetSurface(
widget
){

if(
!widget ||
widget.disposed ||
!deps.isScreenerWidgetCurrent(
widget
)
){
return;
}

if(
widget.chartParked ||
!widget.chart
){
widget.mountCharts?.();
widget.chartParked =
false;
widget._rsiPlaced =
false;
widget._lastRsiSizeKey =
"";
widget._lastChartSizeKey =
"";
widget._lastZoomCandleLen =
0;

if(
widget.candles?.length
){
widget.syncChartSize?.();
}

widget.chartEl?.classList.remove(
"loading"
);
widget.rsiWrapEl?.classList.remove(
"screener-rsi-pending"
);
widget.root?.classList.remove(
"screener-osc-settling"
);
}

if(
widget.candles?.length &&
!widget.unsubKline
){
attachWidgetKlineStream(
widget
);
}

}

export function listInViewWidgetSymbols(){

return deps.activeWidgets
.filter(
widget=>
widget?.root &&
!widget.disposed &&
isScreenerWidgetInView(
widget.root
)
)
.map(
widget=>
widget.symbol
);

}

function isScreenerWidgetInView(
root
){

if(
typeof IntersectionObserver ===
"undefined"
){
return true;
}

const rect =
root.getBoundingClientRect();
const margin =
200;

return (
rect.bottom >=
-margin &&
rect.top <=
window.innerHeight +
margin
);

}

function attachWidgetKlineStream(
widget
){

if(
!deps.isScreenerWidgetCurrent(
widget
)
){
return;
}

const {
symbol
} =
widget;

if(
!widget.candles.length
){
return;
}

widget.unsubKline?.();

if(
!isScreenerWidgetInView(
widget.root
)
){
widget.unsubKline =
null;
return;
}

const unsub =
subscribeKline(
symbol,
deps.currentTF,
candle=>{

if(
!deps.isScreenerWidgetCurrent(
widget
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
deps.currentTF
),
maxLen
);

if(
!kind &&
!rolled
){
return;
}

const isNewBar =
kind ===
"new" ||
rolled;

paintScreenerWidgetLive(
widget,
{
isNewBar,
kind,
shifted
}
);

}catch{
/* chart disposed during page change */
}

}
);
const unsubSecondTick =
subscribeOhlcSecondTick(
()=>{

if(
!deps.isScreenerWidgetCurrent(
widget
) ||
!widget.candles.length
){
return;
}

if(
!ensureOhlcRollover(
widget.candles,
liveBarPeriodSec(
deps.currentTF
)
)
){
return;
}

try{
paintScreenerWidgetLive(
widget,
{
isNewBar:
true,
kind:
"new"
}
);
}catch{
/* chart disposed during page change */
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
deps.currentTF,
getCandles:
()=>
widget.candles,
maxLen:
widget.userAdjustedZoom
? 0
: SCREENER_PAGE_MAX_BARS,
isAlive:
()=>
deps.isScreenerWidgetCurrent(
widget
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
paintScreenerWidgetLive(
widget,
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

async function refreshScreenerWidgetTail(
widget
){

if(
!widget?.candles?.length ||
!deps.isScreenerWidgetCurrent(
widget
)
){
return;
}

let latest;

try{
latest =
await loadMarketHistory(
widget.symbol,
deps.currentTF,
1,
{ parallel: true }
);
}catch{
return;
}

if(
widget.loadId !==
deps.renderToken ||
!deps.isScreenerWidgetCurrent(
widget
) ||
!latest?.length
){
return;
}

const previous =
widget.candles;
const merged =
mergeCandleRows(
previous,
latest,
{
preferIncoming:
true,
limit:
SCREENER_PAGE_MAX_BARS
}
);
const shift =
logicalIndexShift(
previous,
merged
);
if(
!widget.chart
){
widget.candles =
merged;
return;
}

const range =
widget.userAdjustedZoom
? widget.chart.timeScale().getVisibleLogicalRange()
: null;

widget.candles =
merged;
widget._lastZoomCandleLen =
0;

try{
deps.updateWidgetRsiData(
widget
);
}catch{
return;
}

if(
widget.userAdjustedZoom &&
range &&
shift
){
widget.chart.timeScale().setVisibleLogicalRange(
{
from:
range.from +
shift,
to:
range.to +
shift
}
);
}else if(
!widget.userAdjustedZoom
){
widget.syncChartSize?.();
}

putHistoryCache(
getActiveExchangeId(),
widget.symbol,
deps.currentTF,
merged,
{
coversVisible:
merged.length >=
SCREENER_PAGE_VISIBLE_BARS ||
merged.length <
500
}
);

}

export async function loadWidgetChart(widget){

const {
symbol,
chartEl,
loadId
} = widget;

let scaleSettled =
false;
let resolveScaleSettled =
()=>{};
const scaleSettledPromise =
new Promise(
resolve=>{
resolveScaleSettled =
resolve;
}
);

function markScaleSettled(){

if(
scaleSettled
){
return;
}

scaleSettled =
true;
resolveScaleSettled();

}

chartEl.classList.add("loading");

try{

const cached =
peekHistoryCache(
getActiveExchangeId(),
symbol,
deps.currentTF
);
let fromCache =
false;
let candles;

if(
cached &&
(
cached.candles.length >=
SCREENER_PAGE_VISIBLE_BARS ||
cached.candles.length <
500
)
){
candles =
cached.candles.slice(
-SCREENER_PAGE_MAX_BARS
);
fromCache =
true;
}else{
candles =
await loadMarketHistory(
symbol,
deps.currentTF,
SCREENER_PAGE_HISTORY_REQUESTS,
{ parallel: true }
);
}

if(loadId !== deps.renderToken){
return;
}

if(
candles.length
){
putHistoryCache(
getActiveExchangeId(),
symbol,
deps.currentTF,
candles,
{
coversVisible:
candles.length >=
SCREENER_PAGE_VISIBLE_BARS ||
candles.length <
500
}
);
}

if(!candles.length){

if(loadId === deps.renderToken){
deps.setStatus(
`График ${deps.activeExchangeName()} не загрузился — «Повторить» внизу экрана`,
true
);
}

return;

}

const loaded =
candles.length > SCREENER_PAGE_MAX_BARS
? candles.slice(-SCREENER_PAGE_MAX_BARS)
: candles;

widget.candles = loaded;
widget.userAdjustedZoom = false;

if(
!deps.isScreenerWidgetCurrent(
widget
)
){
return;
}

if(
!widget.chart ||
!widget.series
){
chartEl.classList.remove(
"loading"
);
return;
}

try{

applyChartPriceFormat(
widget.series,
loaded[loaded.length - 1].close
);

}catch{
chartEl.classList.remove(
"loading"
);
widget.rsiWrapEl?.classList.remove(
"screener-rsi-pending"
);
widget.root?.classList.remove(
"screener-osc-settling"
);
return;
}

widget._lastZoomCandleLen =
0;
widget._stableScaleW =
0;
widget._rsiPlaced =
false;

const runZoom =
()=>{

if(
!deps.isScreenerWidgetCurrent(
widget
)
){
return;
}

try{
widget.syncChartSize?.();
}catch{
/* chart disposed during page change */
}

};

function revealWidgetCharts(){

markScaleSettled();

if(
loadId !==
deps.renderToken
){
return;
}

chartEl.classList.remove(
"loading"
);
widget.rsiWrapEl?.classList.remove(
"screener-rsi-pending"
);

}

if(
!widget.rsiWrapEl
){

runZoom();
requestAnimationFrame(
()=>{
widget._lastZoomCandleLen =
0;
runZoom();
/*
  Ещё кадр после fit/rebuild: setData рисует sync,
  range догоняет на rAF — иначе виден «доезд».
*/
requestAnimationFrame(
()=>{
requestAnimationFrame(
()=>{
requestAnimationFrame(
revealWidgetCharts
);
}
);
}
);
}
);

}else{

/*
  RSI остаётся скрытым, пока ширина правой шкалы
  не совпадёт со свечами. Иначе первый кадр рисует
  линию в старом месте и она подскакивает.
*/
let settleTries =
0;

function settleWidgetRsi(){

if(
loadId !==
deps.renderToken ||
!deps.isScreenerWidgetCurrent(
widget
)
){
markScaleSettled();
return;
}

runZoom();

if(
!widget._rsiPlaced &&
widget.candles.length &&
widget._lastZoomCandleLen
){

try{
deps.updateWidgetRsiData(
widget
);
widget._rsiPlaced =
true;
}catch{
revealWidgetCharts();
return;
}

runZoom();

}

let scaleW =
0;

try{
scaleW =
widget.chart.priceScale(
"right"
).width() ||
0;
}catch{
scaleW =
0;
}

settleTries +=
1;

const stable =
widget._stableScaleW >
0 &&
scaleW >
0 &&
Math.abs(
scaleW -
widget._stableScaleW
) <=
1 &&
widget._rsiPlaced;

widget._stableScaleW =
scaleW;

if(
stable ||
settleTries >=
5
){
widget._lastZoomCandleLen =
0;
runZoom();
/*
  Ждём fit rAF + rebuild после sync setData,
  иначе первый видимый кадр ещё с «прежним» spacing.
*/
requestAnimationFrame(
()=>{
requestAnimationFrame(
()=>{
requestAnimationFrame(
revealWidgetCharts
);
}
);
}
);
return;
}

requestAnimationFrame(
settleWidgetRsi
);

}

settleWidgetRsi();

}

attachWidgetKlineStream(
widget
);

if(
fromCache
){
void refreshScreenerWidgetTail(
widget
);
}

}catch(err){

markScaleSettled();
console.error("Screener chart:", symbol, err);
chartEl.classList.remove(
"loading"
);
widget.rsiWrapEl?.classList.remove(
"screener-rsi-pending"
);
widget.root?.classList.remove(
"screener-osc-settling"
);

}finally{

if(
loadId ===
deps.renderToken &&
!widget.candles.length
){
chartEl.classList.remove(
"loading"
);
widget.rsiWrapEl?.classList.remove(
"screener-rsi-pending"
);
widget.root?.classList.remove(
"screener-osc-settling"
);
}

}

await scaleSettledPromise;

}

export function createWidget(symbol, loadId){

const showOscillator =
deps.screenerWidgetShowsOscillator();
const oscKind =
deps.screenerWidgetOscillatorKind();
const showMacd =
showOscillator &&
oscKind ===
SCREENER_WIDGET_OSCILLATOR_MACD;
const showAo =
showOscillator &&
oscKind ===
SCREENER_WIDGET_OSCILLATOR_AO;

const root =
document.createElement("article");

root.className =
showAo
? "screener-widget has-ao screener-osc-settling"
: showMacd
? "screener-widget has-macd screener-osc-settling"
: showOscillator
? "screener-widget has-rsi screener-osc-settling"
: "screener-widget screener-osc-settling";
root.dataset.symbol = symbol;

root.innerHTML = `

<div class="screener-widget-header">

<div class="screener-header-left">

${deps.SCREENER_FLAG_WRAP_HTML}

<div class="screener-symbol">${deps.escapeHtml(symbol)}</div>

</div>

<div class="screener-header-right">

<div class="screener-meta">

<span class="screener-change">—</span>

<span class="screener-volume">Объём 24ч <span class="screener-volume-value">—</span></span>

</div>

<button class="screener-open" type="button" title="Открыть в Монетах">↗</button>

</div>

</div>

${deps.buildWidgetBodyHtml(showOscillator, oscKind)}

`;

deps.wireScreenerFlagWrap(
root,
symbol
);

if(
isIpadWebViewport()
){

root.classList.add(
"screener-widget--ipad-web"
);

const expandBtn =
document.createElement(
"button"
);

expandBtn.type =
"button";
expandBtn.className =
"screener-widget-expand";
expandBtn.title =
"Увеличить график";
expandBtn.setAttribute(
"aria-label",
"Увеличить график"
);
expandBtn.textContent =
"увеличить";

root.querySelector(
".screener-header-left"
)?.after(
expandBtn
);

}

root.querySelector(".screener-open").onclick = e=>{
openTerminal(symbol, e);
};

const chartEl =
root.querySelector(".screener-chart");

const widget = {
symbol,
root,
chart: null,
series: null,
chartEl,
loadId,
disposed:
false,
chartParked:
false,
unlinkTimeScales:
null,
candles: [],
userAdjustedZoom:false,
oscKind:
showOscillator
? oscKind
: null,
rsiChart:null,
rsiSeries:null,
rsiChartEl:null,
rsiWrapEl:null,
macdHistSeries:null,
macdSignalSeries:null,
mountCharts: null,
syncChartSize: null
};

function mountWidgetCharts(){

if(
widget.disposed ||
widget.chart
){
return;
}

const axisPx =
screenerAxisPx();
const rsiLook =
readStoredRsiPaneSettings();
const {
chart,
series
} =
createScreenerChart(
chartEl,
{
axisLabelPx:
axisPx
}
);

widget.chart =
chart;
widget.series =
series;

try{
series.applyOptions({
lastValueVisible: false
});
}catch{
/* ignore */
}

widget.priceHudCtrl?.stop?.();
widget.priceHudCtrl =
mountChartPriceHud({
chart,
series,
wrapEl: chartEl,
getTf: ()=> deps.currentTF,
getLastCandle: ()=>
widget.candles[
widget.candles.length - 1
]
});

if(
showOscillator
){

const rsiWrapEl =
root.querySelector(
".screener-rsi-wrap"
);

const rsiChartEl =
root.querySelector(
".screener-rsi-chart"
);

widget.rsiWrapEl =
rsiWrapEl;
widget.rsiChartEl =
rsiChartEl;

if(
showMacd
){

const macdPair =
createScreenerMacdChart(
rsiChartEl
);
macdPair.chart?.setAxisLabelPx?.(
axisPx
);

widget.rsiChart =
macdPair.chart;
widget.rsiSeries =
macdPair.macdSeries;
widget.macdHistSeries =
macdPair.histSeries;
widget.macdSignalSeries =
macdPair.signalSeries;

}else if(
showAo
){

const aoPair =
createScreenerAoChart(
rsiChartEl
);
aoPair.chart?.setAxisLabelPx?.(
axisPx
);

widget.rsiChart =
aoPair.chart;
widget.rsiSeries =
aoPair.series;

}else{

const rsiPair =
createRSIChart(
rsiChartEl,
{
axisLabelPx:
axisPx,
colorLines:
rsiLook.colorLines,
lineColor:
rsiLook.lineColor
}
);

widget.rsiChart =
rsiPair.chart;
widget.rsiSeries =
rsiPair.series;

}

chart.applyOptions({
timeScale:{
visible:true,
timeVisible:true,
ticksVisible:true,
borderColor:"#1f2937",
borderVisible:true,
secondsVisible:false
}
});

widget.rsiChart.applyOptions({
timeScale:{
visible:false,
timeVisible:false,
ticksVisible:false,
borderVisible:false
},
rightPriceScale:{
borderVisible:false
}
});

widget.unlinkTimeScales =
linkPairedChartTimeScales(
chart,
widget.rsiChart,
()=>{

if(
deps.isScreenerWidgetCurrent(
widget
)
){
deps.layoutWidgetRsi(
widget
);
}

}
);

}

deps.applyWidgetInversion(
widget,
deps.invertCharts
);

try{
widget.disposeCrosshair?.();
}catch{
/* ignore */
}

widget.disposeCrosshair =
mountWidgetStackCrosshair({
stackEl: root.querySelector(
".screener-widget-body"
) ||
chartEl,
chart,
series,
wrapEl: chartEl,
chartEl,
linkedChart: widget.rsiChart,
linkedSeries: widget.rsiSeries,
linkedWrapEl: widget.rsiWrapEl,
linkedChartEl: widget.rsiChartEl
});

}

widget.mountCharts =
mountWidgetCharts;
mountWidgetCharts();

function markUserZoom(){

widget.userAdjustedZoom = true;

}

chartEl.addEventListener("wheel", markUserZoom, { passive:true });
chartEl.addEventListener("mousedown", markUserZoom);
chartEl.addEventListener("touchstart", markUserZoom, { passive:true });

function alignWidgetPaneScales(widget){

if(!widget?.chart || !widget.rsiChart){
return;
}

equalizeLinkedPanePriceScales(
widget.chart,
[widget.rsiChart]
);

syncLinkedChartTimescales(
widget.chart,
widget.rsiChart
);

try{
const scaleW =
widget.chart.priceScale("right").width();

if(scaleW > 0){
widget.rsiWrapEl?.style.setProperty(
"--chart-scale-width",
`${scaleW}px`
);
}
}catch{
/* ignore */
}

}

function syncChartSize(){

const chart =
widget.chart;
const series =
widget.series;

if(
!chart ||
!series ||
!deps.isScreenerWidgetCurrent(
widget
)
){
return 0;
}

try{

/*
 * createScreenerChart раньше писал width:120px, пока ячейка
 * ещё была 0. Явный width не даёт flex растянуть график,
 * clientWidth навсегда остаётся 120.
 */
chartEl.style.width = "";
chartEl.style.height = "";

if(widget.rsiChartEl){
widget.rsiChartEl.style.width = "";
widget.rsiChartEl.style.height = "";
}

const w =
chartEl.clientWidth;

const h =
chartEl.clientHeight;

if(w < 2 || h < 2){
return 0;
}

const sizeKey =
`${w}x${h}`;

const sizeUnchanged =
widget._lastChartSizeKey ===
sizeKey;

if(
!sizeUnchanged
){

widget._lastChartSizeKey =
sizeKey;

chart.applyOptions({ width: w, height: h });

}

if(
widget.rsiChart &&
widget.rsiChartEl
){

let scaleW =
56;

try{
scaleW =
chart.priceScale(
"right"
).width() ||
scaleW;
}catch{
/* ignore */
}

widget.rsiWrapEl?.style.setProperty(
"--chart-scale-width",
`${scaleW}px`
);

const rw =
widget.rsiChartEl.clientWidth;
const rh =
widget.rsiChartEl.clientHeight;

if(
rw >=
2 &&
rh >=
2
){

const rsiKey =
`${rw}x${rh}`;

if(
widget._lastRsiSizeKey !==
rsiKey
){
widget._lastRsiSizeKey =
rsiKey;
widget.rsiChart.applyOptions({
width: rw,
height: rh
});
}

deps.layoutWidgetRsi(
widget
);
}

}

if(
!widget._rsiPlaced &&
widget.candles.length &&
(
widget.rsiSeries ||
widget.macdHistSeries
)
){

try{
deps.updateWidgetRsiData(
widget
);
widget._rsiPlaced =
true;
}catch{
/* chart disposed during page change */
}

}

alignWidgetPaneScales(widget);

if(!widget.candles.length){
return 0;
}

if(widget.userAdjustedZoom){

const range =
chart.timeScale().getVisibleLogicalRange();

if(!range){
return 0;
}

const bars =
Math.max(
0,
Math.round(range.to - range.from)
);
widget._lastVisibleBars =
bars;
return bars;

}

if(
sizeUnchanged &&
widget._lastZoomCandleLen ===
widget.candles.length
){
return widget._lastVisibleBars ||
0;
}

const bars =
applyScreenerZoom(
chart,
series,
widget.candles,
w,
h,
{
visibleBars:
SCREENER_PAGE_VISIBLE_BARS,
shouldContinue:()=>
deps.isScreenerWidgetCurrent(
widget
)
}
);

widget._lastZoomCandleLen =
widget.candles.length;
widget._lastVisibleBars =
bars;
alignWidgetPaneScales(widget);
return bars;

}catch{
return 0;
}

}

const resizeTarget =
root.querySelector(
".screener-widget-body"
) ||
chartEl;

let screenerResizeRaf =
0;

function scheduleSyncChartSize(){

if(
screenerResizeRaf
){
cancelAnimationFrame(
screenerResizeRaf
);
}

screenerResizeRaf =
requestAnimationFrame(
()=>{
screenerResizeRaf =
0;
syncChartSize();
}
);

}

const resizeObserver =
new ResizeObserver(
scheduleSyncChartSize
);

resizeObserver.observe(resizeTarget);
widget.resizeObserver = resizeObserver;
widget.syncChartSize = syncChartSize;

requestAnimationFrame(syncChartSize);

updateWidgetMeta(symbol, root);

root.querySelector(
".screener-widget-expand"
)?.addEventListener(
"click",
event=>{
event.preventDefault();
event.stopPropagation();
void deps.openScreenerZoomFromWidget(
widget
);
}
);

return widget;

}
