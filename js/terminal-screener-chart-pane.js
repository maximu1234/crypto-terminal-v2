/**
 * Доп. график на Терминале — bootstrap виджета Скринера (свечи + RSI).
 */
import {
createScreenerChart,
createRSIChart,
applyRsiSeriesColorMode,
applyChartPriceFormat,
applyScreenerZoom,
restoreScreenerViewport,
linkPairedChartTimeScales,
updateRsiBandLayout,
updateRsiLevelLinesLayout,
applyRsiFixedPriceScale,
SCREENER_MAX_BARS,
SCREENER_VISIBLE_BARS,
applyCoinsChartViewport,
appendFutureWhitespaceBars,
computeChartFutureMarginBars,
coinsTfVisibleBars,
linkChartsCrosshair
} from "./chart-import.js?v=7dc02ddf";

import {
readCoinsPrefs
} from "./terminal/terminal-prefs.js?v=b4976b92";

import {
stripTerminalSymbol
} from "./terminal/terminal-symbol.js?v=8aaa0830";

import {
calculateRSI,
alignRsiWithCandleTimes
} from "./indicators.js?v=85e28ecc";

import {
getActiveExchangeId,
loadMarketHistory
} from "./market-api.js?v=a6e17a78";

import {
chartHistoryNeedsReload
} from "./kline-history-pages.js?v=6406aee5";

import {
subscribeKline,
subscribeTicker,
bindLiveCandleCatchup
} from "./market-ws.js?v=9bc365bd";

import {
applyLiveOhlcBar,
applyLiveSeriesUpdate,
ensureOhlcRollover,
liveBarPeriodSec,
paintCatchupLiveSeries
} from "./chart/live-bar-roll.js?v=fa7fb451";

import {
subscribeOhlcSecondTick
} from "./chart/ohlc-second-tick.js?v=d4fce2a0";

import {
alignCandlesToTradePrice
} from "./chart/kline-trade-scale.js?v=3b0f786d";

import {
mountWidgetDomCrosshair
} from "./chart-widget-host.js?v=46ed1b8f";

import {
createCellLowerPanes
} from "./terminal-cell-lower-panes.js?v=58175b3f";

function buildBodyHtml(
showRsi
){

if(
!showRsi
){
return `<div class="screener-chart"></div><div class="chart-time-scale"></div>`;
}

return `
<div class="screener-chart"></div>
<div class="screener-rsi-wrap">
<div class="screener-rsi-band"></div>
<div class="screener-rsi-hud" aria-hidden="true">
<span class="rsi-hud-title">RSI <span class="screener-rsi-hud-period">14</span></span><span class="rsi-hud-muted">close</span><span class="screener-rsi-hud-value">—</span>
</div>
<div class="rsi-level-line hidden" data-rsi-level="70" aria-hidden="true"></div>
<div class="rsi-level-line hidden" data-rsi-level="50" aria-hidden="true"></div>
<div class="rsi-level-line hidden" data-rsi-level="30" aria-hidden="true"></div>
<div class="screener-rsi-chart"></div>
</div>
<div class="chart-time-scale"></div>`;

}

export function createTerminalScreenerChartPane({
mountEl,
showRsi =
true,
historyRequests =
2,
viewportMode =
"screener",
linkedCrosshairVertEl =
null,
lowerPanes =
false,
onLowerChartCreated =
null
}){

const target =
mountEl;

mountEl.classList.add(
"screener-widget-body"
);

if(
showRsi
){
mountEl.classList.add(
"has-rsi"
);
}

mountEl.innerHTML =
buildBodyHtml(
showRsi
);

const chartContainer =
mountEl.querySelector(
".screener-chart"
);

let chart =
null;
let series =
null;
let rsiChart =
null;
let rsiSeries =
null;
let rsiWrapEl =
null;
let rsiChartEl =
null;
let rsiHudValueEl =
null;
let unlinkTimeScales =
null;
let alive =
true;
let loadSeq =
0;
let unsubKline =
null;
let unbindCatchup =
null;
let unsubTicker =
null;
let unsubSecondTick =
null;
let onMarketLastPrice =
null;
let streamPaused =
false;
let candles =
[];
let userAdjustedZoom =
false;
let symbol =
"";
let tf =
"15";
let disposeCrosshair =
null;
/** AO / MACD / Volume ячейки (только Терминал, lowerPanes: true). */
let lower =
null;

function layoutRsi(){

if(
!rsiSeries ||
!rsiWrapEl
){
return;
}

updateRsiBandLayout(
rsiSeries,
rsiWrapEl.querySelector(
".screener-rsi-band"
)
);

updateRsiLevelLinesLayout(
rsiSeries,
rsiWrapEl
);

}

function setRsiHudValue(
value
){

if(
!rsiHudValueEl
){
return;
}

if(
value ===
null ||
value ===
undefined ||
!Number.isFinite(
value
)
){

rsiHudValueEl.textContent =
"—";
return;

}

rsiHudValueEl.textContent =
value.toFixed(
2
);

}

function resetRsiHudToLast(){

if(
!candles.length
){
setRsiHudValue(
null
);
return;
}

try{

const raw =
calculateRSI(
candles
);
const points =
alignRsiWithCandleTimes(
candles,
raw
);
const last =
points[
points.length -
1
];

setRsiHudValue(
last?.value ??
null
);

}catch{
setRsiHudValue(
null
);
}

}

function ensureCrosshair(){

if(
disposeCrosshair ||
!chart ||
!series ||
!chartContainer
){
return;
}

if(
showRsi &&
linkedCrosshairVertEl &&
rsiChart &&
rsiSeries
){

const link =
linkChartsCrosshair(
{
mainChart:
chart,
linkedChart:
rsiChart,
mainSeries:
series,
linkedSeries:
rsiSeries,
linkedVertOverlayEl:
linkedCrosshairVertEl,
chartWrapEl:
chartContainer,
chartEl:
chartContainer,
linkedWrapEl:
rsiWrapEl,
linkedChartEl:
rsiChartEl,
onLinkedCrosshairRsiValue:
setRsiHudValue,
onLinkedCrosshairClear:
resetRsiHudToLast
}
);

disposeCrosshair =
()=>{
link.detachPointerCrosshair?.();
link.clearLinked?.();
};

return;

}

disposeCrosshair =
mountWidgetDomCrosshair(
{
chart,
series,
wrapEl:
chartContainer,
chartContainer
}
);

}

function syncRsiPaneSize(){

if(
!alive ||
!rsiChart ||
!rsiWrapEl ||
!chart
){
return;
}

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

rsiWrapEl.style.setProperty(
"--chart-scale-width",
`${scaleW}px`
);

rsiWrapEl.style.setProperty(
"--chart-time-scale-height",
"0px"
);

const wrapRect =
rsiWrapEl.getBoundingClientRect();
const w =
Math.round(
wrapRect.width
) ||
chartContainer.clientWidth;
const h =
Math.round(
wrapRect.height
);

if(
w <
2 ||
h <
2
){
return;
}

if(
rsiChartEl
){
rsiChartEl.style.width =
"";
rsiChartEl.style.height =
"";
}

if(
typeof rsiChart.syncSize ===
"function"
){
rsiChart.syncSize();
}else{
rsiChart.applyOptions({
width:
w,
height:
h
});
}

applyRsiFixedPriceScale(
rsiChart,
rsiSeries
);

layoutRsi();

}

function scheduleRsiLayoutRetries(){

const run =
()=>{

if(
!alive
){
return;
}

syncRsiPaneSize();
layoutRsi();

};

run();
requestAnimationFrame(
run
);
requestAnimationFrame(
()=>{
requestAnimationFrame(
run
);
}
);

for(
const ms of [
50,
200,
500,
1200
]
){

setTimeout(
run,
ms
);

}

}

function bindRsiChartOptions(){

if(
!chart ||
!rsiChart
){
return;
}

chart.applyOptions({
timeScale:{
visible:
true,
borderVisible:
true,
timeVisible:
true,
ticksVisible:
true,
borderColor:
"#1f2937",
secondsVisible:
false
}
});

rsiChart.applyOptions({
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

try{

rsiChart.priceScale(
"right"
).applyOptions({
invertScale:
readCoinsPrefs().invertRsiChart ===
true
});

}catch{
/* ignore */
}

unlinkTimeScales?.();
unlinkTimeScales =
linkPairedChartTimeScales(
chart,
rsiChart,
()=>{
if(
alive
){
layoutRsi();
}
}
);

}

function ensureRsiChart(){

if(
!showRsi ||
rsiChart ||
!rsiChartEl ||
!rsiWrapEl ||
!chart
){
return !!rsiChart;
}

const wrapRect =
rsiWrapEl.getBoundingClientRect();

if(
wrapRect.height <
2 ||
wrapRect.width <
2
){
return false;
}

const rsiPair =
createRSIChart(
rsiChartEl
);

rsiChart =
rsiPair.chart;
rsiSeries =
rsiPair.series;

bindRsiChartOptions();
syncRsiPaneSize();
ensureCrosshair();

if(
lowerPanes &&
candles.length
){
updateRsiData();
}

return true;

}

function updateRsiData(){

if(
!alive ||
!rsiSeries ||
!candles.length
){
return;
}

try{

const raw =
calculateRSI(
candles
);

const points =
alignRsiWithCandleTimes(
candles,
raw
);

rsiSeries.setData(
buildRsiDisplayPoints(
points
)
);

const last =
points[
points.length -
1
];

setRsiHudValue(
last?.value ??
null
);

scheduleRsiLayoutRetries();

}catch{
/* chart disposed */
}

}

function hasPaneIndicators(){

return !!rsiSeries ||
lower?.hasActive?.() === true;

}

/** RSI + AO/MACD/Volume ячейки одним проходом. */
function refreshPaneIndicators(){

updateRsiData();
lower?.refresh?.();

}

function getFutureMarginBars(){

if(
viewportMode !==
"coins" ||
!candles.length
){
return 0;
}

const visibleBars =
coinsTfVisibleBars(
tf,
candles.length
);

return computeChartFutureMarginBars(
visibleBars
);

}

function buildDisplayCandles(){

if(
viewportMode !==
"coins" ||
!candles.length
){
return candles;
}

const futureMargin =
getFutureMarginBars();

if(
futureMargin <
1
){
return candles;
}

return appendFutureWhitespaceBars(
candles,
futureMargin,
tf
);

}

function buildRsiDisplayPoints(
points
){

if(
viewportMode !==
"coins" ||
!points?.length
){
return points;
}

const futureMargin =
getFutureMarginBars();

if(
futureMargin <
1
){
return points;
}

return appendFutureWhitespaceBars(
points,
futureMargin,
tf
);

}

function ensureChart(){

if(
chart
){
ensureRsiChart();
return true;
}

const w =
chartContainer.clientWidth;
const h =
chartContainer.clientHeight;

if(
w <
2 ||
h <
2
){
return false;
}

const pair =
createScreenerChart(
chartContainer
);

chart =
pair.chart;
series =
pair.series;

ensureRsiChart();
lower?.syncAll?.();

if(
!showRsi
){
ensureCrosshair();
}

const markUserZoom =
()=>{
userAdjustedZoom =
true;
};

chartContainer.addEventListener(
"wheel",
markUserZoom,
{
passive:
true
}
);
/*
 * Сцена гасит mousedown через preventDefault на pointerdown.
 * Без этого флага любой последующий resize ставит вид по умолчанию:
 * клик по пустой ячейке возвращает свечи и сбрасывает зум.
 */
chartContainer.addEventListener(
"pointerdown",
markUserZoom
);
chartContainer.addEventListener(
"mousedown",
markUserZoom
);
chartContainer.addEventListener(
"touchstart",
markUserZoom,
{
passive:
true
}
);

return true;

}

async function waitForChartReady(){

for(
let i =
0;
i <
60;
i++
){

if(
ensureChart()
){
return true;
}

await new Promise(
resolve=>{
requestAnimationFrame(
resolve
);
}
);

}

return ensureChart();

}

function applyViewportZoom(){

if(
!chart ||
!candles.length
){
return 0;
}

const w =
chartContainer.clientWidth;
const h =
chartContainer.clientHeight;

if(
w <
2 ||
h <
2
){
return 0;
}

if(
viewportMode ===
"coins"
){

return applyCoinsChartViewport(
chart,
rsiChart,
buildDisplayCandles(),
tf,
w,
candles.length
);

}

return applyScreenerZoom(
chart,
series,
candles,
w,
h,
{
shouldContinue:()=>
alive
}
);

}

function syncChartSize(){

if(
!alive ||
!chart ||
!series
){
return 0;
}

try{

const w =
chartContainer.clientWidth;
const h =
chartContainer.clientHeight;

if(
w <
2 ||
h <
2
){
return 0;
}

chartContainer.style.width =
"";
chartContainer.style.height =
"";

const nextW =
chartContainer.clientWidth;
const nextH =
chartContainer.clientHeight;

if(
nextW <
2 ||
nextH <
2
){
return 0;
}

if(
typeof chart.syncSize ===
"function"
){
chart.syncSize();
}else{
chart.applyOptions({
width:
nextW,
height:
nextH
});
}

ensureRsiChart();
syncRsiPaneSize();

if(
!candles.length
){
return 0;
}

if(
userAdjustedZoom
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

return applyViewportZoom();

}catch{
return 0;
}

}

let chartLoadAttempts =
0;
let loading =
false;

const resizeObserver =
new ResizeObserver(
()=>{
if(
!chart
){
if(
ensureChart() &&
symbol &&
!candles.length &&
!loading &&
chartLoadAttempts <
3
){
chartLoadAttempts +=
1;
void load(
symbol,
tf
);
}
return;
}
syncChartSize();
}
);

resizeObserver.observe(
target
);

rsiWrapEl =
mountEl.querySelector(
".screener-rsi-wrap"
);
rsiChartEl =
mountEl.querySelector(
".screener-rsi-chart"
);
rsiHudValueEl =
mountEl.querySelector(
".screener-rsi-hud-value"
);

if(
lowerPanes &&
showRsi
){

lower =
createCellLowerPanes({
mountEl,
getMainChart:()=>
chart,
getCandles:()=>
candles,
padRows:rows=>
buildRsiDisplayPoints(
rows
),
isAlive:()=>
alive,
onChartCreated:lowerChart=>{
onLowerChartCreated?.(
lowerChart
);
}
});

}

let rsiResizeObserver =
null;

if(
rsiWrapEl
){

rsiResizeObserver =
new ResizeObserver(
()=>{
if(
alive
){
ensureRsiChart();
syncRsiPaneSize();
}
}
);

rsiResizeObserver.observe(
rsiWrapEl
);

}

function detachKline(){

unbindCatchup?.();
unbindCatchup =
null;
unsubKline?.();
unsubKline =
null;
unsubTicker?.();
unsubTicker =
null;
unsubSecondTick?.();
unsubSecondTick =
null;
if(
onMarketLastPrice
){
window.removeEventListener(
"market-last-price",
onMarketLastPrice
);
onMarketLastPrice =
null;
}

}

function applyPaneLivePrice(
price
){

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
!candles.length ||
!series
){
return;
}

const scaled =
alignCandlesToTradePrice(
candles,
px
);

const rolled =
ensureOhlcRollover(
candles,
liveBarPeriodSec(
tf
)
);

const last =
candles[
candles.length -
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
const bar =
{
...last,
close:
px,
high:
Number.isFinite(
high
)
? Math.max(
high,
px
)
: px,
low:
Number.isFinite(
low
)
? Math.min(
low,
px
)
: px
};

candles[
candles.length -
1
] =
bar;

if(
scaled
){
try{
series.setData(
buildDisplayCandles()
);
}catch{
applyLiveSeriesUpdate(
series,
bar,
buildDisplayCandles
);
}
}else{
applyLiveSeriesUpdate(
series,
bar,
buildDisplayCandles
);
}
applyChartPriceFormat(
series,
px
);

if(
(
scaled ||
rolled
) &&
hasPaneIndicators()
){
refreshPaneIndicators();
}

}

function attachKline(){

detachKline();

if(
streamPaused ||
!symbol ||
!candles.length ||
!series
){
return;
}

unsubTicker =
subscribeTicker(
symbol,
tick=>{

if(
!alive ||
streamPaused
){
return;
}

applyPaneLivePrice(
tick?.lastPrice ||
tick?.markPrice
);

}
);

onMarketLastPrice =
event=>{

if(
!alive ||
streamPaused
){
return;
}

const incoming =
stripTerminalSymbol(
event?.detail?.symbol
);
const mine =
stripTerminalSymbol(
symbol
);

if(
!incoming ||
incoming !==
mine
){
return;
}

applyPaneLivePrice(
event?.detail?.price
);

};

window.addEventListener(
"market-last-price",
onMarketLastPrice
);

unsubKline =
subscribeKline(
symbol,
tf,
candle=>{

if(
!alive ||
streamPaused
){
return;
}

try{

const rolled =
ensureOhlcRollover(
candles,
liveBarPeriodSec(
tf
)
);

const kind =
applyLiveOhlcBar(
candles,
candle,
SCREENER_MAX_BARS,
liveBarPeriodSec(
tf
)
);

if(
!kind &&
!rolled
){
return;
}

const isNewBar =
rolled ||
kind ===
"new";

if(
isNewBar &&
candles.length >
SCREENER_MAX_BARS &&
!userAdjustedZoom
){

candles =
candles.slice(
-SCREENER_MAX_BARS
);

series.setData(
buildDisplayCandles()
);
refreshPaneIndicators();

}else if(
kind ===
"hist"
){

series.setData(
buildDisplayCandles()
);

}else{

applyLiveSeriesUpdate(
series,
candles[
candles.length -
1
],
buildDisplayCandles
);

if(
isNewBar &&
hasPaneIndicators()
){
refreshPaneIndicators();
}

}

applyChartPriceFormat(
series,
candle.close
);

if(
!userAdjustedZoom &&
isNewBar
){

if(
viewportMode ===
"coins"
){
applyViewportZoom();
}else{

const total =
candles.length;
const visible =
Math.min(
SCREENER_VISIBLE_BARS,
total
);

restoreScreenerViewport(
chart,
chartContainer.clientWidth,
visible,
total
);

}

}

}catch{
/* chart disposed */
}

}
);

unsubSecondTick?.();
unsubSecondTick =
subscribeOhlcSecondTick(
()=>{
if(
!alive ||
streamPaused ||
!candles.length
){
return;
}

if(
ensureOhlcRollover(
candles,
liveBarPeriodSec(
tf
)
)
){
applyLiveSeriesUpdate(
series,
candles[
candles.length -
1
],
buildDisplayCandles
);
if(
hasPaneIndicators()
){
refreshPaneIndicators();
}
}
}
);

unbindCatchup =
bindLiveCandleCatchup({
getSymbol:
()=>
symbol,
getTf:
()=>
tf,
getCandles:
()=>
candles,
maxLen:
userAdjustedZoom
? 0
: SCREENER_MAX_BARS,
isAlive:
()=>
alive &&
!streamPaused,
paint:
(rows, info)=>{
paintCatchupLiveSeries(
series,
buildDisplayCandles(),
chart,
info?.appended,
info?.prevLen
);
if(
hasPaneIndicators()
){
refreshPaneIndicators();
}
}
});

}

function scheduleZoomRetries(
seq
){

const runZoom =
()=>{

if(
!alive ||
seq !==
loadSeq
){
return;
}

syncChartSize();
layoutRsi();

};

runZoom();
scheduleRsiLayoutRetries();

}

async function load(
nextSymbol,
nextTf
){

symbol =
String(
nextSymbol ||
""
).trim();
tf =
String(
nextTf ||
"15"
);

loadSeq++;
const seq =
loadSeq;
loading =
true;

try{

userAdjustedZoom =
false;
detachKline();

if(
!symbol
){
return;
}

if(
!await waitForChartReady()
){
console.warn(
"Terminal screener chart pane: no layout size"
);
return;
}

try{

const raw =
await loadMarketHistory(
symbol,
tf,
historyRequests,
{
parallel:
true,
batchGapMs:
viewportMode ===
"coins"
? 0
: undefined
}
);

if(
!alive ||
seq !==
loadSeq
){
return;
}

let loaded =
Array.isArray(
raw
)
? raw
: [];

const historyGaps =
String(
getActiveExchangeId() ||
""
).toLowerCase() !==
"moex" &&
!String(
symbol
).toUpperCase().endsWith(
".D"
);

if(
chartHistoryNeedsReload(
loaded,
tf,
{
gaps:
historyGaps
}
)
){
const again =
await loadMarketHistory(
symbol,
tf,
historyRequests,
{
parallel:
true,
batchGapMs:
viewportMode ===
"coins"
? 0
: undefined
}
);
if(
!alive ||
seq !==
loadSeq
){
return;
}
if(
Array.isArray(
again
) &&
again.length
){
loaded =
again;
}
}

candles =
loaded.length >
SCREENER_MAX_BARS
? loaded.slice(
-SCREENER_MAX_BARS
)
: loaded;

if(
!candles.length
){
return;
}

series.setData(
buildDisplayCandles()
);
refreshPaneIndicators();

applyChartPriceFormat(
series,
candles[
candles.length -
1
].close
);

scheduleZoomRetries(
seq
);
attachKline();
return true;

}catch(
err
){

console.warn(
"Terminal screener chart pane:",
err
);

}

}finally{

if(
seq ===
loadSeq
){
loading =
false;
}

}

}

function setStreamPaused(
paused
){

const next =
!!paused;

if(
streamPaused ===
next
){
return;
}

streamPaused =
next;

if(
streamPaused
){
detachKline();
}else{
attachKline();
}

}

function destroy(){

alive =
false;
detachKline();
disposeCrosshair?.();
disposeCrosshair =
null;
resizeObserver.disconnect();
lower?.destroy?.();
lower =
null;
rsiResizeObserver?.disconnect?.();
rsiResizeObserver =
null;
unlinkTimeScales?.();
unlinkTimeScales =
null;

try{
chart?.remove?.();
}catch{
/* ignore */
}

try{
rsiChart?.remove?.();
}catch{
/* ignore */
}

chart =
null;
series =
null;
rsiChart =
null;
rsiSeries =
null;

}

return {
get chart(){
return chart;
},
get series(){
return series;
},
getCandles:()=>
candles.slice(),
getSymbol:()=>
symbol,
getTf:()=>
tf,
getChartEl:()=>
chartContainer,
getRsiChart:()=>
rsiChart,
getLowerPaneCharts:()=>
lower?.getCharts?.() ||
[],
/** Глобальные индикаторы Терминала: RSI, AO, MACD — панели, Volume — гистограмма. */
setIndicatorPanes(
next
){

if(
!lowerPanes ||
!alive
){
return;
}

rsiWrapEl?.classList.toggle(
"indicator-pane-hidden",
next?.rsi ===
false
);

lower?.setState?.(
next
);

requestAnimationFrame(
()=>{

if(
!alive
){
return;
}

syncChartSize();
ensureRsiChart();
syncRsiPaneSize();
refreshPaneIndicators();

}
);

},
applyRsiLineColor(
colorLines,
lineColor
){
applyRsiSeriesColorMode(
rsiSeries,
colorLines ===
true,
lineColor ||
""
);
},
load,
destroy,
syncChartSize,
setStreamPaused
};

}
