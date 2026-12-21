/**
 * Свечной график на своём холсте с тем же интерфейсом, что ждал Lightweight Charts.
 * Рисунки, алерты и линии сделок остаются своими: им отдаются те же координаты.
 * Тик не шлёт смену видимого диапазона, поэтому эти слои на тике не перерисовываются.
 */

import {
CandleBenchChart
} from "../canvas-bench/chart.js?v=afceb307";

import {
candleIndexAt,
candleOpenAtIndex,
candleX,
clampPan,
panForAnchor
} from "../canvas-bench/live-plan.js?v=05443e6a";

import {
PRICE_SCALE_LOG,
PRICE_SCALE_REGULAR,
yToPrice
} from "../canvas-bench/price-scale.js?v=c4cb3a14";

import {
formatChartPrice,
scaleLabelTextColorForBackground
} from "./chart-options.js?v=39a91135";

import {
formatCanvasAxisTime
} from "./chart-local-time.js?v=b06bde44";

import {
fractionalIndexAtTime,
timeAtFractionalIndex
} from "../canvas-bench/drawings.js?v=3d8184dc";

function applyPaneFormat(host, options){

const precision =
options?.priceFormat?.precision;
const engine =
host?.engine;

if(!engine){
return;
}

const formatter =
options?.priceFormat?.formatter;

if(typeof formatter === "function"){
engine.formatAxisPrice = price=>{

try{
return formatter(price);
}catch{
return "";
}

};
return;
}

if(!Number.isFinite(precision)){
return;
}

engine.formatAxisPrice = price=>
Number.isFinite(price) ? price.toFixed(precision) : "";

}

function formatAxisTime(
time,
stepSec
){

return formatCanvasAxisTime(
time,
stepSec
);

}

export function logicalRangeFromView(
engine
){

const layout = engine.layout;

if(!layout || !engine.candles.length){
return null;
}

const last = engine.candles.length - 1;
const gapBars =
engine.barSpacing > 0
? engine.rightGap / engine.barSpacing
: 0;

return {
from: candleIndexAt(
layout.plotLeft,
last,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
),
to: candleIndexAt(
layout.plotRight,
last,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
) - gapBars
};

}

export function applyLogicalRange(
engine,
range
){

const layout = engine.layout;

if(
!layout ||
!range ||
!Number.isFinite(range.from) ||
!Number.isFinite(range.to) ||
range.to <= range.from
){
return false;
}

const width = Math.max(1, layout.plotW);
const content = range.to - range.from;

if(
engine.maxZoomOutBars > 0 &&
content > engine.maxZoomOutBars + 0.25
){
return false;
}
const offset = Math.max(0, Number(engine.rightOffsetBars) || 0);
const ratio = Math.min(
0.35,
Math.max(0, Number(engine.rightMarginRatio) || 0)
);

/*
 * Диапазон занимает plot за вычетом правого запаса.
 * Запас — это доля ширины (как раньше 15% окна) либо
 * rightOffset в барах, если он шире. Пол 1.5px здесь
 * нельзя: плотный скринер выталкивало за левый край.
 */
let spacing = width / (content + offset);

if(
ratio > 0 &&
offset * spacing < width * ratio
){
spacing = (width * (1 - ratio)) / content;
}

engine.barSpacing = Math.min(500, Math.max(0.01, spacing));
engine.panPx =
(Math.max(0, engine.candles.length - 1) - range.to) *
engine.barSpacing;
restoreZoomHold(engine);
return true;

}

function zoomHoldNow(){
return typeof performance !== "undefined"
? performance.now()
: Date.now();
}

/** Снимок зума жив, пока не истёк или пользователь сам не сдвинул график. */
function activeZoomHold(engine){
const hold = engine?.zoomHold;
if(!hold){
return null;
}
if(zoomHoldNow() > hold.until){
engine.zoomHold = null;
return null;
}
return hold;
}

function restoreZoomHold(engine){
const hold = activeZoomHold(engine);
if(!hold){
return false;
}
engine.barSpacing = hold.barSpacing;
engine.panPx = hold.panPx;
if(
hold.manualScale &&
Number.isFinite(hold.manualScale.min) &&
Number.isFinite(hold.manualScale.max)
){
engine.manualScale = {
min: hold.manualScale.min,
max: hold.manualScale.max
};
}
return true;
}

/** Старый индексный диапазон нельзя переносить на другую длину серии. */
export function logicalRangeFitsSeries(range, count, rightOffset = 0){

if(
!range ||
!(count > 0) ||
!Number.isFinite(range.from) ||
!Number.isFinite(range.to) ||
range.to <= range.from
){
return false;
}

return (
range.from > -2 &&
range.to <= count + rightOffset + 1
);

}

/**
 * Симметричные scaleMargins — это запас цены (его уже даёт expandPriceScale),
 * а не пустая полоса пикселей. Асимметрия (линия над гистограммой) остаётся
 * сдвигом по вертикали.
 */
export function mainScalePixelMargins(top, bottom){

const t = Number(top);
const b = Number(bottom);

if(!Number.isFinite(t) || !Number.isFinite(b)){
return null;
}

if(Math.abs(t - b) <= 0.001){
return { top: 0, bottom: 0 };
}

return { top: t, bottom: b };

}

function overlayCanvas(stage, before){

const canvas = document.createElement("canvas");
canvas.style.position = "absolute";
canvas.style.inset = "0";
canvas.style.width = "100%";
canvas.style.height = "100%";
canvas.style.pointerEvents = "none";
stage.insertBefore(canvas, before);
return canvas;

}

function sizeCanvas(canvas, layout){

const dpr = layout.dpr || 1;
const bw = Math.floor(layout.cssW * dpr);
const bh = Math.floor(layout.cssH * dpr);

if(canvas.width !== bw || canvas.height !== bh){
canvas.width = bw;
canvas.height = bh;
}

const ctx = canvas.getContext("2d");
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
return ctx;

}

function makeSeries(host, kind, options){

const series = {
kind,
options: { ...(options || {}) },
rows: [],
priceLines: [],
applyOptions(next){
Object.assign(this.options, next || {});

if(kind === "candle"){
host.applyCandlePaint(this.options);
}

applyPaneFormat(host, this.options);
host.afterSeriesData?.();
},
setData(rows){
this.rows = Array.isArray(rows) ? rows.slice() : [];
this.rev = (this.rev || 0) + 1;

if(kind === "candle"){
host.replaceCandles(this.rows);
return;
}

host.afterSeriesData?.();
},
update(bar){

if(!bar || bar.time == null){
return;
}

if(kind === "candle"){

/*
 * Справа уже лежат пустые будущие бары. Их время новее
 * живой свечи, и старая проверка «последний ряд новее»
 * выходила до onCandle: плашка читала новый close,
 * а линия текущей цены оставалась на кадре загрузки.
 */
if(!placeSeriesPoint(this.rows, bar)){
return;
}

host.engine.onCandle(bar);
return;

}

if(!placeSeriesPoint(this.rows, bar)){
return;
}

this.rev = (this.rev || 0) + 1;
host.afterSeriesData?.();
},
data(){
return this.rows.map(row=>({ ...row }));
},
setMarkers(markers){

this.markers = Array.isArray(markers) ? markers : [];

if(kind === "candle"){
host.markers = this.markers;
}

host.paintMarkers();
},
priceToCoordinate(price){
return host.priceToCoordinate(price);
},
coordinateToPrice(y){
return host.coordinateToPrice(y);
},
createPriceLine(options){

const line = {
...(options || {})
};

this.priceLines.push(line);
host.paintStudies?.();

return {
applyOptions(next){
Object.assign(line, next || {});
host.paintStudies?.();
},
options(){
return { ...line };
},
remove(){
const index = series.priceLines.indexOf(line);

if(index >= 0){
series.priceLines.splice(index, 1);
}

host.paintStudies?.();
}
};

},
priceScale(){
return host.chart.priceScale("right");
}
};

return series;

}

/** Точка индикатора пишется в свой бар, даже если справа уже есть пустое «будущее». */
export function placeSeriesPoint(
rows,
bar
){

const stamp =
bar?.time;

if(
!Array.isArray(rows) ||
stamp == null
){
return false;
}

for(
let i = rows.length - 1;
i >= 0;
i--
){

if(rows[i].time === stamp){
Object.assign(rows[i], bar);
return true;
}

if(rows[i].time < stamp){
rows.splice(i + 1, 0, { ...bar });
return true;
}

}

if(!rows.length){
rows.push({ ...bar });
return true;
}

return false;

}

/**
 * Колонка свечи переносится на панель сдвигом левого края.
 * Долю ширины не умножаем: более узкая шкала RSI растягивала
 * конец линии вправо от последней свечи.
 */
export function mapGuideX(
x,
originDelta
){

if(!Number.isFinite(x)){
return null;
}

const shift =
Number.isFinite(originDelta)
? originDelta
: 0;

return x + shift;

}

export function histogramRowSpan(
rows,
fromTime,
toTime
){

if(
!rows?.length ||
!Number.isFinite(fromTime) ||
!Number.isFinite(toTime)
){
return [0, rows?.length || 0];
}

const from =
Math.min(fromTime, toTime);
const to =
Math.max(fromTime, toTime);
let start =
0;
let endSearch =
rows.length;

while(start < endSearch){

const mid =
(start + endSearch) >> 1;

if(Number(rows[mid].time) < from){
start = mid + 1;
}else{
endSearch = mid;
}

}

let end =
start;

while(end < rows.length && Number(rows[end].time) <= to){
end++;
}

return [
Math.max(0, start - 1),
Math.min(rows.length, end + 1)
];

}

/** Точка пересечения отрезка с базой baseline (цена). null — нет пересечения. */
export function baselineCrossingPoint(
prevValue,
nextValue,
base,
prevX,
prevY,
nextX,
nextY
){

if(
!Number.isFinite(prevValue) ||
!Number.isFinite(nextValue) ||
!Number.isFinite(base)
){
return null;
}

const prevAbove =
prevValue >= base;
const nextAbove =
nextValue >= base;

if(prevAbove === nextAbove){
return null;
}

const denom =
nextValue - prevValue;

if(denom === 0){
return null;
}

const t =
(base - prevValue) / denom;

if(
!Number.isFinite(t) ||
t <= 0 ||
t >= 1
){
return null;
}

return {
t,
x: prevX + t * (nextX - prevX),
y: prevY + t * (nextY - prevY)
};

}

function findChartTimeAxisEl(
container
){

if(
typeof container?.closest !==
"function"
){
return null;
}

const root =
container.closest(
"#charts-plot-panes, .screener-widget-zoom-body, .screener-widget-body, .widget-chart-body, .coins-chart-slot-body, #charts-stack-panes, .screener-widget"
);

return root?.querySelector(
":scope > .chart-time-scale"
) || null;

}

export function createCanvasLwChart(
container,
chartOpts = {}
){

const position = getComputedStyle(container).position;

if(position === "static"){
container.style.position = "relative";
}

const engine = new CandleBenchChart(container, {
opaque: false,
scaleMenu: false,
axisLabelPx: chartOpts.axisLabelPx
});
engine.axisMin = chartOpts.axisWidth || engine.axisW;
engine.axisW = engine.axisMin;
engine.alignAxisLabelsLeft = true;
engine.formatAxisPrice = price=>{

const ref =
engine.candles.at(-1)?.close;

return formatChartPrice(
price,
Number.isFinite(ref) ? ref : price
);

};
engine.priceScaleMode =
chartOpts.priceScaleMode === "regular"
? PRICE_SCALE_REGULAR
: PRICE_SCALE_LOG;
engine.showGrid = chartOpts.showGrid === true;

if(chartOpts.background){
container.style.background = chartOpts.background;
}

if(Number.isFinite(chartOpts.rightOffsetBars)){
engine.rightOffsetBars = chartOpts.rightOffsetBars;
}

if(Number.isFinite(chartOpts.rightMarginRatio)){
engine.rightMarginRatio = chartOpts.rightMarginRatio;
}

const timeAxisEl =
chartOpts.timeAxisEl ||
(
chartOpts.timeScaleVisible
? findChartTimeAxisEl(container)
: null
);

if(timeAxisEl){
engine.bindExternalTimeAxis(timeAxisEl);
engine.formatTime = formatAxisTime;
engine.timeH = 0;
}else if(chartOpts.timeScaleVisible){
engine.timeH = 22;
engine.formatTime = formatAxisTime;
}

engine.timeToX = time=>{

const guided =
guideX(time);

if(guided != null){
return guided;
}

if(!engine.layout || !engine.candles.length || !Number.isFinite(Number(time))){
return null;
}

const index =
fractionalIndexAtTime(engine.candles, Number(time));

return candleX(
index,
engine.candles.length - 1,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

};
engine.timeFromX = x=>guideTime(x);

const studies = overlayCanvas(container, engine.live);
const markers = overlayCanvas(container, engine.live);
engine.history.style.zIndex = "1";
studies.style.zIndex = "2";
engine.live.style.zIndex = "3";
markers.style.zIndex = "4";
const lineSeries = [];
const overlayScales = new Map();
const pane = chartOpts.pane === true;

if(pane){
engine.candlesVisible = false;
engine.priceLineVisible = false;
engine.lastValueVisible = false;
}
const rangeListeners = new Set();
const afterDrawListeners = new Set();
/*
 * Guide panes must rebuild on every main view change. rangesClose in
 * notifyRange would skip sub-0.25-bar pans, so time labels on RSI stayed
 * glued while candles moved (Terminal). Algo synced local pan without
 * isLocked; Terminal needs this eager path when the guide is bound.
 */
const guideViewListeners = new Set();
let lastNotified = null;
let pinnedRange = null;
let pinWaitingForLayout = false;
let reportedScaleMargins = { top: 0.12, bottom: 0.12 };
const priceRangeListeners = new Set();
let lastPriceNotified = null;
let paneAligned = -1;
let paneAutoScale = true;
let timeGuide = null;
let guideShiftX = 0;
let guideShiftAt = -1;
let guideRangeListener = null;

function rangesClose(a, b){

return !!(
a &&
b &&
Math.abs(a.from - b.from) < 0.25 &&
Math.abs(a.to - b.to) < 0.25
);

}
const clickListeners = new Set();
const crosshairListeners = new Set();
let candleSeries = null;

const host = {
engine,
markers: [],
chart: null,
series: null
};

function collectTimes(){

const times =
new Set();

for(const series of lineSeries){

for(const row of series.rows){

if(row?.time != null){
times.add(row.time);
}

}

}

return [...times].sort((a, b)=>a - b);

}

function syncPaneIndex(){

if(!pane){
return;
}

const times =
collectTimes();

if(!times.length){
return;
}

const close =
engine.manualScale
? (engine.manualScale.min + engine.manualScale.max) / 2
: 1;

engine.candles = times.map(time=>({
time: Number(time),
open: close,
high: close,
low: close,
close,
volume: 0
}));
engine.candlesVisible = false;

}

function paneVisibleTimeSpan(){

const guided =
timeGuide?.timeScale?.().getVisibleRange?.();

if(
guided &&
Number.isFinite(guided.from) &&
Number.isFinite(guided.to) &&
guided.to !== guided.from
){
const lo =
Math.min(guided.from, guided.to);
const hi =
Math.max(guided.from, guided.to);
const pad =
(hi - lo) * 0.02;
return {
from: lo - pad,
to: hi + pad
};
}

const range =
logicalRangeFromView(engine);

if(
!range ||
!engine.candles.length
){
return null;
}

const from =
timeAtFractionalIndex(
engine.candles,
range.from
);
const to =
timeAtFractionalIndex(
engine.candles,
range.to
);

if(
!Number.isFinite(from) ||
!Number.isFinite(to) ||
from === to
){
return null;
}

const lo =
Math.min(from, to);
const hi =
Math.max(from, to);
const pad =
(hi - lo) * 0.02;

return {
from: lo - pad,
to: hi + pad
};

}

function fitPaneScale(){

if(!pane || !paneAutoScale){
return;
}

for(const series of lineSeries){

if(!onRightScale(series)){
continue;
}

let fixed =
null;

try{
fixed =
series.options.autoscaleInfoProvider?.(()=>null);
}catch{
fixed = null;
}

if(
fixed?.priceRange &&
Number.isFinite(fixed.priceRange.minValue) &&
Number.isFinite(fixed.priceRange.maxValue)
){
engine.manualScale = {
min: fixed.priceRange.minValue,
max: fixed.priceRange.maxValue
};
engine.priceScaleMode = PRICE_SCALE_REGULAR;
return;
}

}

let min =
Infinity;
let max =
-Infinity;
let includeZero =
false;
const visible =
paneVisibleTimeSpan();

for(const series of lineSeries){

if(series.options.visible === false || !onRightScale(series)){
continue;
}

if(series.options.base === 0 || series.options.autoscaleInfoProvider){
includeZero = true;
}

for(const row of series.rows){

if(
visible &&
Number.isFinite(row?.time) &&
(
row.time < visible.from ||
row.time > visible.to
)
){
continue;
}

const value =
seriesValue(row);

if(value == null){
continue;
}

min = Math.min(min, value);
max = Math.max(max, value);

}

}

if(min === Infinity){
return;
}

if(includeZero){
min = Math.min(0, min);
max = Math.max(0, max);
}

if(min === max){
min -= 1;
max += 1;
}

const pad =
(max - min) * 0.08 || 1;

engine.manualScale = {
min: min - pad,
max: max + pad
};
engine.priceScaleMode = PRICE_SCALE_REGULAR;

}

host.afterSeriesData = function afterSeriesData(){

if(!pane){
/*
 * Линии EMA/SMA и остальные оверлеи рисуются и на overlay,
 * и в bitmap истории. Без пересборки история держит старые
 * линии, пока график не сдвинут мышкой.
 */
host.paintStudies?.();
engine.scheduleRebuild();
return;
}

paneAligned = -1;
syncPaneIndex();
fitPaneScale();
engine.scheduleRebuild();

};

function notifyRange(){

const range = logicalRangeFromView(engine);

if(!range){
return;
}

for(const listener of guideViewListeners){
listener(range);
}

if(rangesClose(range, lastNotified)){
return;
}

lastNotified = {
from: range.from,
to: range.to
};

for(const listener of rangeListeners){
listener(range);
}

}

function onRightScale(series){

const id =
series?.options?.priceScaleId;

return !id || id === "right";

}

function seriesValue(row){

const value =
row?.value ?? row?.close;

return Number.isFinite(value) ? value : null;

}

function guideOriginDelta(){

const sourceEl =
timeGuide?.hostElement;

if(
!sourceEl ||
typeof sourceEl.getBoundingClientRect !== "function" ||
typeof container.getBoundingClientRect !== "function"
){
return 0;
}

const now =
typeof performance !== "undefined"
? performance.now()
: Date.now();

if(
guideShiftAt >= 0 &&
now - guideShiftAt < 32
){
return guideShiftX;
}

guideShiftAt = now;
guideShiftX =
sourceEl.getBoundingClientRect().left -
container.getBoundingClientRect().left;

return guideShiftX;

}

function guideX(time){

const scale =
timeGuide?.timeScale?.();

if(!scale || time == null){
return null;
}

return mapGuideX(
scale.timeToCoordinate?.(time),
guideOriginDelta()
);

}

function guideTime(x){

const scale =
timeGuide?.timeScale?.();

if(!scale || !Number.isFinite(x)){
return null;
}

const time =
scale.coordinateToTime?.(
x - guideOriginDelta()
);

return time == null ? null : time;

}

/** Ближайший open, в том числе слот правее последней свечи. */
function snapCandleAtPlotX(x){

const last =
engine.candles.length - 1;

if(
last < 0 ||
!engine.layout ||
!Number.isFinite(x)
){
return null;
}

const index =
candleIndexAt(
x,
last,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);
const slot =
candleOpenAtIndex(
engine.candles,
index
);

if(!slot){
return null;
}

return {
bar: slot.bar,
time: slot.time,
x: candleX(
slot.bar,
last,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
)
};

}

function seriesX(layout, time){

const guided =
guideX(time);

if(guided != null){
return guided;
}

const stamp =
Number(time);

if(!engine.candles.length || !Number.isFinite(stamp)){
return null;
}

const index =
fractionalIndexAtTime(engine.candles, stamp);

if(!Number.isFinite(index)){
return null;
}

return candleX(
index,
engine.candles.length - 1,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

}

function clampSeriesCoord(value, min, max){

if(!Number.isFinite(value)){
return null;
}

const pad =
Math.max(1, max - min) * 2;

return Math.min(
max + pad,
Math.max(min - pad, value)
);

}

function overlaySlot(series){

const id =
series.options.priceScaleId;

if(!id || id === "right"){
return null;
}

if(!overlayScales.has(id)){
overlayScales.set(id, {
top: 0,
bottom: 0,
invert: false
});
}

return overlayScales.get(id);

}

function overlaySpan(series){

const rev =
series.rev ||
0;

if(
series._spanRev ===
rev &&
series._span
){
return series._span;
}

let min =
0;
let max =
0;
const rows =
series.rows;

for(let i = 0; i < rows.length; i++){

const v =
seriesValue(rows[i]);

if(v == null){
continue;
}

if(v < min){
min = v;
}

if(v > max){
max = v;
}

}

if(max === min){
max = min + 1;
}

const span =
{
min,
max
};

series._spanRev = rev;
series._span = span;

return span;

}

function yFor(layout, series, value){

const slot =
overlaySlot(series);

if(!slot){
return engine.yOf(value);
}

const span =
overlaySpan(series);
const min =
span.min;
const max =
span.max;

const top =
layout.plotTop + layout.plotH * (slot.top || 0);
const height =
Math.max(
1,
layout.plotH * (1 - (slot.top || 0) - (slot.bottom || 0))
);
let t =
(value - min) / (max - min);

if(slot.invert){
t = 1 - t;
}

return top + (1 - t) * height;

}

function paintStudies(){

const layout = engine.layout;

if(!layout || !engine.scale){
return;
}

paintStudyLayer(
sizeCanvas(studies, layout),
true
);

}

function paintStudyLayer(ctx, clear){

const layout = engine.layout;

if(!layout || !engine.scale || !ctx){
return;
}

if(clear){
ctx.clearRect(0, 0, layout.cssW, layout.cssH);
}

ctx.save();
ctx.beginPath();
ctx.rect(layout.plotLeft, layout.plotTop, layout.plotW, layout.plotH);
ctx.clip();
ctx.lineWidth = 1;

const tags =
[];

for(const series of lineSeries){

if(series.options.visible === false){
continue;
}

if(series.kind === "histogram"){
paintHistogram(ctx, layout, series);
}else if(series.kind === "baseline"){
paintBaseline(ctx, layout, series);
}else{
paintLine(ctx, layout, series);
}

for(const priceLine of series.priceLines || []){

const y =
yFor(layout, series, priceLine.price);

if(!Number.isFinite(y)){
continue;
}

ctx.strokeStyle = priceLine.color || "#374151";
ctx.setLineDash(priceLine.lineStyle === 2 ? [4, 4] : []);
ctx.beginPath();
ctx.moveTo(layout.plotLeft, y);
ctx.lineTo(layout.plotRight, y);
ctx.stroke();
ctx.setLineDash([]);

}

if(series.options.lastValueVisible){
const last =
[...series.rows].reverse().map(seriesValue).find(v => v != null);

if(last != null){
const base =
series.kind === "baseline"
? (series.options.baseValue?.price ?? 0)
: null;
const tagColor =
base == null
? (series.options.color || series.options.topLineColor || "#b2b5be")
: last >= base
? (series.options.topLineColor || series.options.color || "#b2b5be")
: (series.options.bottomLineColor || series.options.color || "#b2b5be");
tags.push({
y: yFor(layout, series, last),
color: tagColor,
text: engine.formatAxisPrice
? engine.formatAxisPrice(last)
: formatChartPrice(last, last)
});
}

}

}

ctx.restore();

for(const tag of tags){

if(!Number.isFinite(tag.y)){
continue;
}

const labelPx =
Math.max(
8,
Math.min(12, Number(engine.axisLabelPx) || 12)
);
ctx.font =
typeof engine.axisLabelFont === "function"
? engine.axisLabelFont()
: `${labelPx}px -apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif`;
ctx.textBaseline = "middle";
ctx.textAlign = "left";
const w =
Math.max(0, layout.cssW - layout.plotRight);
const h =
Math.max(12, labelPx + 4);
const y =
tag.y - h / 2;
const pad =
labelPx <= 10
? 6
: 10;

if(engine.axisFitText && typeof engine.fitAxisPx === "function"){
ctx.font =
engine.axisLabelFont(
engine.fitAxisPx([String(tag.text)], w - pad - 3)
);
}

ctx.fillStyle = tag.color;
ctx.fillRect(layout.plotRight, y, w, h);
ctx.fillStyle = scaleLabelTextColorForBackground(tag.color);
ctx.fillText(String(tag.text), layout.plotRight + pad, tag.y);

}

}

function visibleRowBounds(rows){

if(!rows.length || !engine.layout){
return [0, rows.length];
}

/*
 * Панель смотрит на график цены. Её собственный логический to
 * не включает свечи, которые сдвиг уже занёс в правый запас.
 * Из-за этого гистограмма AO/MACD обрывалась, а линия — нет.
 */
if(timeGuide){

const pad =
Math.max(4, engine.barSpacing || 0);
const t0 =
Number(guideTime(engine.layout.plotLeft - pad));
const t1 =
Number(guideTime(engine.layout.plotRight + pad));

if(Number.isFinite(t0) && Number.isFinite(t1)){
return histogramRowSpan(rows, t0, t1);
}

}

if(!engine.candles.length){
return [0, rows.length];
}

const layout =
engine.layout;
const last =
engine.candles.length - 1;
const iLeft =
candleIndexAt(
layout.plotLeft,
last,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);
const iRight =
candleIndexAt(
layout.plotRight,
last,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);
const lo =
Math.max(0, Math.floor(Math.min(iLeft, iRight)) - 1);
const hi =
Math.min(last, Math.ceil(Math.max(iLeft, iRight)) + 1);
const t0 =
Number(engine.candles[lo]?.time);
const t1 =
Number(engine.candles[hi]?.time);

if(!Number.isFinite(t0) || !Number.isFinite(t1)){
return [0, rows.length];
}

return histogramRowSpan(rows, t0, t1);

}

function paintHistogram(ctx, layout, series){

const base =
Number.isFinite(series.options.base) ? series.options.base : 0;
const width =
Math.max(1, Math.min(engine.barSpacing * 0.72, 18));
const y0 =
yFor(layout, series, base);
const bounds =
visibleRowBounds(series.rows);

if(!Number.isFinite(y0)){
return;
}

for(let i = bounds[0]; i < bounds[1]; i++){

const row =
series.rows[i];

const value =
seriesValue(row);

if(value == null){
continue;
}

const x =
seriesX(layout, row.time);

if(x == null || x < layout.plotLeft - width || x > layout.plotRight + width){
continue;
}

const y =
yFor(layout, series, value);

ctx.fillStyle = row.color || series.options.color || "#26a69a";
ctx.fillRect(
x - width / 2,
Math.min(y, y0),
width,
Math.max(1, Math.abs(y - y0))
);

}

}

function paintBaseline(ctx, layout, series){

const base =
series.options.baseValue?.price ?? 0;
const topColor =
series.options.topLineColor || series.options.color || "#b2b5be";
const bottomColor =
series.options.bottomLineColor || series.options.color || "#b2b5be";
const colorAt =
(value)=>
value >= base ? topColor : bottomColor;

let prev =
null;
let pathColor =
null;

ctx.lineWidth = series.options.lineWidth || 1;
ctx.lineJoin = "round";
ctx.lineCap = "round";
ctx.setLineDash([]);

const flushPath =
()=>{

if(pathColor != null){
ctx.stroke();
pathColor = null;
}

};

const ensurePath =
(color)=>{

if(pathColor === color){
return false;
}

flushPath();
ctx.beginPath();
ctx.strokeStyle = color;
pathColor = color;
return true;

};

for(const row of series.rows){

const value =
seriesValue(row);
const x =
clampSeriesCoord(
seriesX(layout, row.time),
layout.plotLeft,
layout.plotRight
);
const y =
clampSeriesCoord(
value == null ? null : yFor(layout, series, value),
layout.plotTop,
layout.plotTop + layout.plotH
);

if(value == null || x == null || y == null){
flushPath();
prev = null;
continue;
}

if(!prev){
prev = { x, y, value };
continue;
}

const fromColor =
colorAt(prev.value);
const toColor =
colorAt(value);
const cross =
fromColor !== toColor
? baselineCrossingPoint(
prev.value,
value,
base,
prev.x,
prev.y,
x,
y
)
: null;

if(cross){
const crossY =
clampSeriesCoord(
yFor(layout, series, base),
layout.plotTop,
layout.plotTop + layout.plotH
) ?? cross.y;

if(ensurePath(fromColor)){
ctx.moveTo(prev.x, prev.y);
}

ctx.lineTo(cross.x, crossY);
flushPath();
ensurePath(toColor);
ctx.moveTo(cross.x, crossY);
ctx.lineTo(x, y);
}else{
if(ensurePath(fromColor)){
ctx.moveTo(prev.x, prev.y);
}

ctx.lineTo(x, y);
}

prev = { x, y, value };

}

flushPath();

}

function paintLine(ctx, layout, series){

ctx.strokeStyle = series.options.color || "#5b9cf6";
ctx.lineWidth = series.options.lineWidth || 1;
ctx.lineJoin = "round";
ctx.lineCap = "round";
ctx.setLineDash(series.options.lineStyle === 2 ? [4, 4] : []);
ctx.beginPath();

let started =
false;

for(const row of series.rows){

const value =
seriesValue(row);

if(value == null){
if(started){
ctx.stroke();
ctx.beginPath();
}
started = false;
continue;
}

const x =
clampSeriesCoord(
seriesX(layout, row.time),
layout.plotLeft,
layout.plotRight
);
const y =
clampSeriesCoord(
yFor(layout, series, value),
layout.plotTop,
layout.plotTop + layout.plotH
);

if(x == null || y == null){
if(started){
ctx.stroke();
ctx.beginPath();
}
started = false;
continue;
}

if(!started){
ctx.moveTo(x, y);
started = true;
}else{
ctx.lineTo(x, y);
}

}

ctx.stroke();
ctx.setLineDash([]);

}

function paintStudyLive(){

paintStudies();

}

function paintMarkers(){

const layout = engine.layout;

if(!layout){
return;
}

const ctx = sizeCanvas(markers, layout);
ctx.clearRect(0, 0, layout.cssW, layout.cssH);

for(const marker of host.markers){

const index = fractionalIndexAtTime(engine.candles, marker.time);
const candle = engine.candles[Math.round(index)];

if(!candle){
continue;
}

const x = candleX(
index,
engine.candles.length - 1,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);
const above = marker.position !== "belowBar";
const y = engine.yOf(above ? candle.high : candle.low) + (above ? -8 : 8);

ctx.fillStyle = marker.color || "#22c55e";
ctx.beginPath();
ctx.moveTo(x, y);
ctx.lineTo(x - 4, y + (above ? -7 : 7));
ctx.lineTo(x + 4, y + (above ? -7 : 7));
ctx.closePath();
ctx.fill();

}

for(const series of lineSeries){

for(const marker of series.markers || []){

const value =
seriesValue(marker) ?? seriesValue(
series.rows.find(row => row.time === marker.time) || null
);
const x =
seriesX(layout, marker.time);
const y =
value == null ? null : yFor(layout, series, value);

if(x == null || y == null){
continue;
}

const above = marker.position !== "belowBar";
const tip = y + (above ? -8 : 8);

ctx.fillStyle = marker.color || "#22c55e";
ctx.beginPath();
ctx.moveTo(x, tip);
ctx.lineTo(x - 4, tip + (above ? -7 : 7));
ctx.lineTo(x + 4, tip + (above ? -7 : 7));
ctx.closePath();
ctx.fill();

}

}

}

host.applyCandlePaint = function applyCandlePaint(options){

if(options.upColor){
engine.candleColors.up = options.upColor;
}

if(options.downColor){
engine.candleColors.down = options.downColor;
}

if("visible" in (options || {})){
engine.candlesVisible = options.visible !== false;
}

if("priceLineVisible" in (options || {})){
engine.priceLineVisible = !!options.priceLineVisible;
}

if("lastValueVisible" in (options || {})){
engine.lastValueVisible = !!options.lastValueVisible;
}

engine.scheduleRebuild();

};

host.replaceCandles = function replaceCandles(rows){

const prevCount = engine.candles.length;
const range = logicalRangeFromView(engine);
const onView = engine.onView;
engine.onView = null;
engine.setSeries(rows, engine.tf || "1");
engine.onView = onView;

const nextCount = engine.candles.length;
const shift = Math.abs(nextCount - prevCount);
const sameSeries =
prevCount > 0 &&
shift <= Math.max(3, prevCount * 0.05);
const keep =
sameSeries &&
logicalRangeFitsSeries(
range,
nextCount,
engine.rightOffsetBars
);

if(keep && engine.layout){
applyLogicalRange(engine, range);
pinnedRange = {
from: range.from,
to: range.to
};
pinWaitingForLayout = false;
}else if(!sameSeries){
pinnedRange = null;
pinWaitingForLayout = false;
}

engine.scheduleRebuild();

};

host.paintStudies = paintStudies;
host.paintStudyLive = paintStudyLive;
host.paintMarkers = paintMarkers;

const rebuildChart =
engine.rebuild.bind(engine);

engine.rebuild = function rebuildWithStudies(){
rebuildChart();
paintStudies();
paintMarkers();
};

if(pane){

function paneValueX(row){

const value =
seriesValue(row);

if(value == null || row?.time == null || !engine.layout){
return null;
}

const index =
fractionalIndexAtTime(
engine.candles,
Number(row.time)
);

return candleX(
index,
engine.candles.length - 1,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

}

function paneHasVisibleValue(){

const layout =
engine.layout;

for(const series of lineSeries){

if(!onRightScale(series) || series.options.visible === false){
continue;
}

for(const row of series.rows){

const x =
paneValueX(row);

if(
x != null &&
x >= layout.plotLeft &&
x <= layout.plotRight
){
return true;
}

}

}

return false;

}

function revealLastPaneValue(){

let lastIndex =
-1;

for(const series of lineSeries){

if(!onRightScale(series) || series.options.visible === false){
continue;
}

for(const row of series.rows){

if(seriesValue(row) == null || row?.time == null){
continue;
}

const index =
fractionalIndexAtTime(
engine.candles,
Number(row.time)
);

if(index > lastIndex){
lastIndex = index;
}

}

}

if(lastIndex < 0 || !engine.layout){
return;
}

const plotW =
Math.max(1, engine.layout.plotW);
const desiredGap =
Math.min(
engine.rightGap,
plotW * 0.22
);

engine.panPx =
(
engine.candles.length -
1 -
lastIndex
) * engine.barSpacing -
engine.rightGap +
desiredGap;

}

engine.beforeDraw = function alignPaneRange(){

if(!engine.layout || !engine.candles.length){
return;
}

/*
 * Пока индикатор меняет раскладку, не отдавать зум старому
 * широкому pinnedRange и чужому setVisibleLogicalRange.
 */
if(restoreZoomHold(engine)){
engine.userMovedView = true;
}

/*
 * Панель с bindTimeGuide: всегда копируем окно main.
 * Иначе paneAligned/pinnedRange оставляют старый panPx,
 * а подписи оси времени «стоят на месте» при панорамировании.
 */
if(timeGuide){

const guideRange =
timeGuide.timeScale?.().getVisibleLogicalRange?.();

if(
guideRange &&
Number.isFinite(guideRange.from) &&
Number.isFinite(guideRange.to) &&
guideRange.to > guideRange.from
){
applyLogicalRange(engine, guideRange);
pinnedRange = {
from: guideRange.from,
to: guideRange.to
};
/*
 * Подгоняем spacing/pan к main — иначе guideX и локальная ось
 * расходятся на доли пикселя и подписи дрожат на скринере/zoom.
 */
const mainSpacing =
Number(
timeGuide.timeScale?.().options?.()?.barSpacing
);

if(
mainSpacing > 0 &&
engine.candles.length > 0
){
engine.barSpacing = mainSpacing;
engine.panPx =
(
Math.max(0, engine.candles.length - 1) -
guideRange.to
) * mainSpacing;
}

if(pane && paneAutoScale){
fitPaneScale();
}

}

if(pane && paneAutoScale){
fitPaneScale();
}

return;
}

const mark =
engine.candles.length + engine.layout.plotW / 1000;

if(engine.userMovedView){
engine.userMovedView = false;
const seen = logicalRangeFromView(engine);
if(seen){
pinnedRange = {
from: seen.from,
to: seen.to
};
}
paneAligned = mark;
if(pane && paneAutoScale){
fitPaneScale();
}
return;
}

if(paneAligned === mark){
if(pane && paneAutoScale){
fitPaneScale();
}
return;
}

if(pinnedRange){

const current =
logicalRangeFromView(engine);

/*
 * Старый pin на всё окно не должен сбрасывать приближение,
 * когда ширина плота меняется из-за панели MACD.
 */
if(
current &&
pinnedRange.to - pinnedRange.from >
(current.to - current.from) * 1.35
){
pinnedRange = {
from: current.from,
to: current.to
};
}else if(!rangesClose(current, pinnedRange)){
applyLogicalRange(engine, pinnedRange);
}

}

if(!paneHasVisibleValue()){
revealLastPaneValue();
}

paneAligned = mark;

if(pane && paneAutoScale){
fitPaneScale();
}

};

}else{

engine.beforeDraw = function applyPinnedWhenReady(){

if(engine.userMovedView){
engine.userMovedView = false;
pinWaitingForLayout = false;
const seen = logicalRangeFromView(engine);
if(seen){
pinnedRange = {
from: seen.from,
to: seen.to
};
}
return;
}

if(
!pinWaitingForLayout ||
!pinnedRange ||
!engine.layout ||
engine.layout.plotW < 2 ||
!engine.candles.length
){
return;
}

if(
!logicalRangeFitsSeries(
pinnedRange,
engine.candles.length,
engine.rightOffsetBars
)
){
pinnedRange = null;
pinWaitingForLayout = false;
return;
}

applyLogicalRange(engine, pinnedRange);
pinWaitingForLayout = false;

};

}

engine.afterDraw = function drawStudiesOnHistory(){

if(!engine.layout || !engine.scale || !lineSeries.length){
return;
}

paintStudyLayer(engine.hctx, false);

};

engine.onAutoScale = function onAutoScale(){
paneAutoScale = true;

if(pane){
fitPaneScale();
}

};

engine.onPriceScaleDrag = function onPriceScaleDrag(){

if(pane){
paneAutoScale = false;
}

};
host.priceToCoordinate = function priceToCoordinate(price){

if(!engine.scale || !Number.isFinite(Number(price))){
return null;
}

return engine.yOf(Number(price));

};
host.coordinateToPrice = function coordinateToPrice(y){

if(typeof engine.priceAtY === "function"){
return engine.priceAtY(y);
}

if(!engine.scale || !engine.layout){
return null;
}

return yToPrice(
y,
engine.scale,
engine.layout.plotTop,
engine.layout.plotH,
engine.priceScaleMode
);

};

let publishedScaleW = 0;

function publishScaleWidth(){

if(engine.axisW === publishedScaleW){
return;
}

publishedScaleW = engine.axisW;
const px = `${publishedScaleW}px`;
const wrap =
container.closest("#chart-wrap, .widget-chart-wrap");

wrap?.style.setProperty("--chart-scale-width", px);

for(const id of ["rsi-wrap", "ao-wrap", "macd-wrap", "volume-wrap"]){
document.getElementById(id)?.style.setProperty("--chart-scale-width", px);
}

}

function notifyPriceRange(){

const scale =
engine.manualScale || engine.scale;

if(!scale || !Number.isFinite(scale.min) || !Number.isFinite(scale.max)){
return;
}

const next = {
from: scale.min,
to: scale.max
};
const span =
Math.max(
Math.abs(next.to),
Math.abs(next.from),
1e-12
);

if(
lastPriceNotified &&
Math.abs(next.from - lastPriceNotified.from) <= span * 1e-6 &&
Math.abs(next.to - lastPriceNotified.to) <= span * 1e-6
){
return;
}

lastPriceNotified = next;

for(const listener of priceRangeListeners){
listener(next);
}

}

engine.onView = ()=>{
publishScaleWidth();
paintStudies();
paintMarkers();
notifyRange();
notifyPriceRange();

for(
const listener of afterDrawListeners
){

try{
listener();
}catch{
/* overlay paint must not break the frame */
}

}

};
engine.onLive = ()=>{

if(lineSeries.length){
paintStudyLive();
}

};

container.addEventListener("pointermove", event=>{

if(!crosshairListeners.size || !engine.layout){
return;
}

const rect = container.getBoundingClientRect();
const x = event.clientX - rect.left;
const y = event.clientY - rect.top;
const snap = snapCandleAtPlotX(x);
const param = {
point: {
x: snap ? snap.x : x,
y
},
time: snap ? snap.time : null,
seriesData: new Map()
};

for(const listener of crosshairListeners){
listener(param);
}

});

/*
 * pointerdown на холсте вызывает preventDefault, и браузер
 * уже не шлёт click. Реплей и рисунки ждут именно его,
 * вместе со временем свечи под курсором.
 */
const CLICK_SLOP_PX = 5;
let chartPress = null;

function emitChartClick(event){

if(!clickListeners.size || !engine.layout || !engine.candles.length){
return;
}

const rect = container.getBoundingClientRect();
const x = event.clientX - rect.left;
const y = event.clientY - rect.top;

if(x < engine.layout.plotLeft || x >= engine.layout.plotRight){
return;
}

const last = engine.candles.length - 1;
const index = candleIndexAt(
x,
last,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);
const bar = Math.min(
last,
Math.max(0, Math.round(index))
);
const time = Number(engine.candles[bar]?.time);

if(!Number.isFinite(time)){
return;
}

const param = {
point: { x, y },
time,
seriesData: new Map()
};

for(const listener of clickListeners){
listener(param);
}

}

container.addEventListener("pointerdown", event=>{

if(event.button !== 0){
return;
}

chartPress = {
id: event.pointerId,
x: event.clientX,
y: event.clientY
};

});

container.addEventListener("pointerup", event=>{

if(!chartPress || event.pointerId !== chartPress.id){
return;
}

const dx = event.clientX - chartPress.x;
const dy = event.clientY - chartPress.y;
chartPress = null;

if(dx * dx + dy * dy > CLICK_SLOP_PX * CLICK_SLOP_PX){
return;
}

emitChartClick(event);

});

container.addEventListener("pointercancel", event=>{

if(chartPress && event.pointerId === chartPress.id){
chartPress = null;
}

});

const timeScale = {
getVisibleLogicalRange(){
return logicalRangeFromView(engine);
},
setVisibleLogicalRange(range){

if(restoreZoomHold(engine)){
const seen = logicalRangeFromView(engine);
if(seen){
pinnedRange = {
from: seen.from,
to: seen.to
};
}
return;
}

if(!Number.isFinite(range?.from) || !Number.isFinite(range?.to)){
return;
}

/*
 * Чужое индексное окно (другая ячейка, догон истории, панель)
 * длиннее этой серии уезжает в пустоту: шкала и рисунки
 * остаются, свечи пропадают. Пока ряд не загружен — окно
 * можно отложить, его проверит следующий вызов.
 */
if(
engine.candles.length > 1 &&
!logicalRangeFitsSeries(
range,
engine.candles.length,
engine.rightOffsetBars
)
){
return;
}

/*
 * Сразу после колёсика не принимать чужое узкое окно:
 * оно раздувает свечи и выглядит как сброс зума.
 * Порог 1.5 (раньше 2.2): даже «умеренный» sync после жеста
 * не должен скачком увеличить свечи.
 */
if(
engine.layout &&
engine.wheelZoomAt &&
(typeof performance !== "undefined"
? performance.now()
: Date.now()) - engine.wheelZoomAt < 500
){

const content =
Math.abs(range.to - range.from);
const nextSpacing =
engine.layout.plotW / Math.max(content, 1e-6);

if(nextSpacing > engine.barSpacing * 1.5){
return;
}

}

pinnedRange = {
from: range.from,
to: range.to
};
paneAligned = -1;

if(
!engine.layout ||
!engine.candles.length ||
engine.layout.plotW < 2
){
pinWaitingForLayout = true;
return;
}

pinWaitingForLayout = false;

const current = logicalRangeFromView(engine);
const followGuide =
!!timeGuide;

if(rangesClose(current, range)){

/*
 * Локальный диапазон уже совпал, но подписи оси идут через
 * guideX главного графика — его пан всё равно надо дорисовать.
 */
if(followGuide){
engine.scheduleRebuild();
}

return;
}

const pan = engine.panPx;
const spacing = engine.barSpacing;

if(!applyLogicalRange(engine, range)){

if(followGuide){
engine.scheduleRebuild();
}

return;
}

if(
Math.abs(engine.panPx - pan) < 0.5 &&
Math.abs(engine.barSpacing - spacing) < 0.01
){

if(followGuide){
engine.scheduleRebuild();
}

return;
}

lastNotified = null;
engine.scheduleRebuild();

},
subscribeVisibleLogicalRangeChange(listener){
rangeListeners.add(listener);
},
unsubscribeVisibleLogicalRangeChange(listener){
rangeListeners.delete(listener);
},
subscribeAfterDraw(listener){
afterDrawListeners.add(listener);
},
unsubscribeAfterDraw(listener){
afterDrawListeners.delete(listener);
},
subscribeGuideViewChange(listener){
guideViewListeners.add(listener);
},
unsubscribeGuideViewChange(listener){
guideViewListeners.delete(listener);
},
timeToCoordinate(time){

const guided =
guideX(time);

if(guided != null){
return guided;
}

if(!engine.layout || !engine.candles.length || !Number.isFinite(Number(time))){
return null;
}

const index = fractionalIndexAtTime(engine.candles, Number(time));

return candleX(
index,
engine.candles.length - 1,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

},
logicalToCoordinate(index){

if(!engine.layout || !engine.candles.length || !Number.isFinite(Number(index))){
return null;
}

return candleX(
Number(index),
engine.candles.length - 1,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

},
coordinateToLogical(x){

if(!engine.layout || !engine.candles.length || !Number.isFinite(Number(x))){
return null;
}

return candleIndexAt(
Number(x),
engine.candles.length - 1,
engine.layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

},
getVisibleRange(){

const range =
logicalRangeFromView(engine);

if(!range || !engine.candles.length){
return null;
}

return {
from: timeAtFractionalIndex(engine.candles, range.from),
to: timeAtFractionalIndex(engine.candles, range.to)
};

},
setVisibleRange(range){

if(!engine.candles.length || !Number.isFinite(range?.from) || !Number.isFinite(range?.to)){
return;
}

timeScale.setVisibleLogicalRange({
from: fractionalIndexAtTime(engine.candles, range.from),
to: fractionalIndexAtTime(engine.candles, range.to)
});

},
coordinateToTime(x){

const guided =
guideTime(x);

if(guided != null){
return guided;
}

const snap =
snapCandleAtPlotX(x);

return snap ? snap.time : null;

},
applyOptions(options){

if(Number.isFinite(options?.rightOffset)){
engine.rightOffsetBars = options.rightOffset;
}

if(Number.isFinite(options?.barSpacing)){
const nextSpacing = options.barSpacing;

/*
 * Ширина плота изменилась (шкала цены). Масштаб и пан
 * двигаются вместе, чтобы окно свечей не пересчитывалось заново.
 */
if(
options.preserveLogicalRange &&
engine.barSpacing > 0 &&
nextSpacing > 0
){
engine.panPx *= nextSpacing / engine.barSpacing;
}

engine.barSpacing = nextSpacing;
restoreZoomHold(engine);
}

if(
Number.isFinite(options?.maxZoomOutBars)
){
engine.maxZoomOutBars =
Math.max(
0,
options.maxZoomOutBars
);
}

if(options?.visible === true){
engine.formatTime = formatAxisTime;
engine.timeH =
engine.externalTimeCanvas
? 0
: 22;
}

if(options?.visible === false){
engine.timeH = 0;
}

engine.scheduleRebuild();
},
width(){
const cssW = container.getBoundingClientRect?.().width || 0;
if(cssW >= 2){
return Math.max(0, Math.floor(cssW) - (engine.axisW || 0));
}
return engine.layout?.plotW || 0;
},
getZoom(){
return {
barSpacing: engine.barSpacing,
panPx: engine.panPx
};
},
holdZoom(ms){
const manual = engine.manualScale;
const span = Math.max(0, Number(ms) || 0);
engine.zoomHold = {
until: zoomHoldNow() + span,
barSpacing: engine.barSpacing,
panPx: engine.panPx,
manualScale: manual &&
Number.isFinite(manual.min) &&
Number.isFinite(manual.max)
? {
min: manual.min,
max: manual.max
}
: null
};
},
/*
 * Вернуть размер свечи и сдвиг, не пересчитывая spacing из окна.
 * setVisibleLogicalRange этого не умеет: он заново делит плот на диапазон.
 */
lockZoom(zoom){
const next = Number(zoom?.barSpacing);
if(!(next > 0) || !engine.candles.length){
return;
}
engine.barSpacing = Math.min(500, Math.max(0.01, next));
if(Number.isFinite(zoom?.panPx)){
engine.panPx = zoom.panPx;
}
engine.userMovedView = true;
lastNotified = null;
engine.scheduleRebuild();
},
/*
 * Сдвиг пальцем в пикселях. setVisibleLogicalRange глушит
 * шаг меньше 0.25 бара и заново делит окно.
 */
panByPixels(dx){

const layout =
engine.layout;
const delta =
Number(dx) || 0;

if(
!layout ||
!engine.candles.length ||
!delta
){
return false;
}

const next =
clampPan(
engine.panPx + delta,
engine.candles.length,
layout.plotLeft,
layout.plotRight,
engine.rightGap,
engine.barSpacing
);

if(
next ===
engine.panPx
){
return false;
}

engine.panPx = next;
engine.userMovedView = true;
engine.zoomHold = null;
lastNotified = null;
engine.scheduleRebuild();
return true;

},
/*
 * factor умножает ширину свечи. Больше 1 — приближение.
 * Ценовую шкалу не трогает.
 */
zoomByFactor(factor, plotX){

const layout =
engine.layout;
const scale =
Number(factor);

if(
!layout ||
!engine.candles.length ||
!(scale > 0) ||
scale ===
1
){
return false;
}

const minSpacing =
typeof engine.zoomOutFloor ===
"function"
? engine.zoomOutFloor()
: 0.05;
const maxSpacing =
64;
let nextSpacing =
engine.barSpacing * scale;

if(
scale <
1
){
nextSpacing =
Math.min(
engine.barSpacing,
Math.max(
minSpacing,
nextSpacing
)
);
}else{
nextSpacing =
Math.max(
engine.barSpacing,
Math.min(
maxSpacing,
nextSpacing
)
);
}

if(
!(
Math.abs(
nextSpacing -
engine.barSpacing
) >
1e-6
)
){
return false;
}

const x =
Number.isFinite(
Number(plotX)
)
? Number(plotX)
: layout.plotW / 2;
const last =
engine.candles.length - 1;
const index =
candleIndexAt(
x,
last,
layout.plotRight,
engine.rightGap,
engine.barSpacing,
engine.panPx
);

engine.barSpacing = nextSpacing;
engine.wheelZoomAt =
typeof performance !==
"undefined"
? performance.now()
: Date.now();
engine.panPx =
clampPan(
panForAnchor(
index,
x,
last,
layout.plotRight,
engine.rightGap,
nextSpacing
),
engine.candles.length,
layout.plotLeft,
layout.plotRight,
engine.rightGap,
nextSpacing
);
engine.userMovedView = true;
engine.zoomHold = null;
lastNotified = null;
engine.scheduleRebuild();
return true;

},
fitContent(){
engine.panPx = 0;
const count = engine.candles.length || 1;
const width = engine.layout?.plotW || 1;
engine.barSpacing = Math.max(
1.5,
width / (count + engine.rightOffsetBars)
);
engine.scheduleRebuild();
},
options(){
return {
rightOffset: engine.rightOffsetBars,
barSpacing: engine.barSpacing,
maxZoomOutBars: engine.maxZoomOutBars,
visible: engine.timeH > 0
};
}
};

const priceScale = {
applyOptions(options){

if(Number.isFinite(options?.minimumWidth) && options.minimumWidth > 0){

const floor =
options.minimumWidth;
const prevMin =
engine.axisMin;

engine.axisMin = floor;

let grew =
false;

if(engine.axisW < floor){
engine.axisW = floor;
grew = true;
}

if(prevMin !== floor || grew){
engine.scheduleRebuild();
}

}

if(options && "mode" in options){
engine.priceScaleMode =
options.mode === 0
? PRICE_SCALE_REGULAR
: PRICE_SCALE_LOG;

if(!pane){
engine.manualScale = null;
}

engine.scheduleRebuild();
}

if("invertScale" in (options || {})){
engine.invertScale = !!options.invertScale;
engine.scheduleRebuild();
}

if(options?.scaleMargins){

if(Number.isFinite(options.scaleMargins.top)){
reportedScaleMargins = {
...reportedScaleMargins,
top: options.scaleMargins.top
};
}

if(Number.isFinite(options.scaleMargins.bottom)){
reportedScaleMargins = {
...reportedScaleMargins,
bottom: options.scaleMargins.bottom
};
}

const pixel =
mainScalePixelMargins(
reportedScaleMargins.top,
reportedScaleMargins.bottom
);

if(pixel){
engine.marginTop = pixel.top;
engine.marginBottom = pixel.bottom;
}

engine.scheduleRebuild();

}

if(options?.autoScale === false){
paneAutoScale = false;
engine.manualScale = engine.manualScale || engine.scale;
}

if(options?.autoScale === true && !pane){
paneAutoScale = true;
engine.manualScale = null;
engine.scheduleRebuild();
}

if(options?.autoScale === true && pane){
paneAutoScale = true;
fitPaneScale();
engine.scheduleRebuild();
}

},
options(){
return {
mode: engine.priceScaleMode === PRICE_SCALE_REGULAR ? 0 : 1,
autoScale: !engine.manualScale,
invertScale: !!engine.invertScale,
scaleMargins: {
top: reportedScaleMargins.top,
bottom: reportedScaleMargins.bottom
}
};
},
width(){
return engine.axisW;
},
getVisibleRange(){

const scale =
engine.manualScale || engine.scale;

if(!scale || !Number.isFinite(scale.min) || !Number.isFinite(scale.max)){
return null;
}

return {
from: scale.min,
to: scale.max
};

},
setVisibleRange(range){

if(!Number.isFinite(range?.from) || !Number.isFinite(range?.to) || range.from === range.to){
return;
}

paneAutoScale = false;
engine.manualScale = {
min: Math.min(range.from, range.to),
max: Math.max(range.from, range.to)
};
engine.scheduleRebuild();

},
subscribeVisibleLogicalRangeChange(listener){
priceRangeListeners.add(listener);
},
unsubscribeVisibleLogicalRangeChange(listener){
priceRangeListeners.delete(listener);
}
};

const chart = {
takeover: "canvas",
hostElement: container,
applyOptions(options){

if(options?.width || options?.height){
container.style.width = options.width ? `${options.width}px` : container.style.width;
container.style.height = options.height ? `${options.height}px` : container.style.height;
engine.syncCanvasSize();
engine.scheduleRebuild();
}

const right = options?.rightPriceScale;

if(right){
priceScale.applyOptions(right);
}

const time = options?.timeScale;

if(time){
timeScale.applyOptions(time);
}

},
priceScale(id){

if(!id || id === "right"){
return priceScale;
}

if(!overlayScales.has(id)){
overlayScales.set(id, {
top: 0,
bottom: 0,
invert: false
});
}

return {
applyOptions(options){

const slot =
overlayScales.get(id);

if(options?.scaleMargins){

if(Number.isFinite(options.scaleMargins.top)){
slot.top = options.scaleMargins.top;
}

if(Number.isFinite(options.scaleMargins.bottom)){
slot.bottom = options.scaleMargins.bottom;
}

}

if("invertScale" in (options || {})){
slot.invert = !!options.invertScale;
}

host.paintStudies?.();

},
options(){
return {
mode: 0,
autoScale: true
};
},
width(){
return engine.axisW;
}
};

},
bindTimeGuide(source){

const next =
source &&
source !== chart &&
source.timeScale
? source
: null;

const same =
timeGuide === next;

if(
guideRangeListener &&
timeGuide?.timeScale
){
timeGuide.timeScale().unsubscribeGuideViewChange?.(
guideRangeListener
);
timeGuide.timeScale().unsubscribeVisibleLogicalRangeChange(
guideRangeListener
);
guideRangeListener = null;
}

timeGuide = next;
guideShiftAt = -1;

if(next?.timeScale){

/*
 * Подписи оси и seriesX идут через guideX главного графика.
 * Eager guideView: каждый пан main, без порога rangesClose.
 * Иначе даты на RSI «залипают», пока свечи уже едут.
 */
guideRangeListener =
()=>{
engine.scheduleRebuild();
};
if(
typeof next.timeScale().subscribeGuideViewChange ===
"function"
){
next.timeScale().subscribeGuideViewChange(
guideRangeListener
);
}else{
next.timeScale().subscribeVisibleLogicalRangeChange(
guideRangeListener
);
}

}

if(!same){
paneAligned = -1;
}

engine.scheduleRebuild();

},
timeScale(){
return timeScale;
},
resize(width, height){
chart.applyOptions({ width, height });
engine.scheduleRebuild();
},
flushLayout(){
engine.flushRebuild();
},
remove(){
try{
chart.bindTimeGuide?.(
null
);
}catch{
/* ignore */
}

engine._ro?.disconnect();
guideViewListeners.clear();
rangeListeners.clear();
afterDrawListeners.clear();
priceRangeListeners.clear();
clickListeners.clear();
crosshairListeners.clear();
container.replaceChildren();

if(
container.__canvasLwChart ===
chart
){
container.__canvasLwChart =
null;
}

},
subscribeClick(listener){
clickListeners.add(listener);
},
unsubscribeClick(listener){
clickListeners.delete(listener);
},
subscribeCrosshairMove(listener){
crosshairListeners.add(listener);
},
unsubscribeCrosshairMove(listener){
crosshairListeners.delete(listener);
},
subscribeAfterDraw(listener){
afterDrawListeners.add(listener);
},
unsubscribeAfterDraw(listener){
afterDrawListeners.delete(listener);
},
setCrosshairPosition(){},
clearCrosshairPosition(){},
addCandlestickSeries(options){
candleSeries = makeSeries(host, "candle", options);
host.applyCandlePaint(candleSeries.options);
return candleSeries;
},
addLineSeries(options){
const series = makeSeries(host, "line", options);
lineSeries.push(series);
return series;
},
addBaselineSeries(options){
const series = makeSeries(host, "baseline", {
...options,
color: options?.topLineColor || options?.bottomLineColor || options?.color
});
lineSeries.push(series);
return series;
},
addHistogramSeries(options){
const series = makeSeries(host, "histogram", options);
lineSeries.push(series);
return series;
},
removeSeries(series){
const index = lineSeries.indexOf(series);

if(index >= 0){
lineSeries.splice(index, 1);
paintStudies();
engine.scheduleRebuild();
}

},
setAxisLabelPx(px){
engine.setAxisLabelPx?.(px);
},
setAxisFitText(on){
engine.setAxisFitText?.(on);
},
isAxisFitText(){
return Boolean(engine.axisFitText);
},
getEffectiveAxisLabelPx(){
return engine.getEffectiveAxisLabelPx?.() ?? engine.axisLabelPx;
},
getAxisLabelPx(){
return engine.axisLabelPx;
},
measurePriceAxis(){
return engine.measurePriceAxis?.() || engine.axisW || 64;
},
setAxisWidth(px){
engine.setAxisWidth?.(px);
},
setChartLook(look){
const clean = look === "clean";
engine.chartLook = clean ? "clean" : "standard";
engine.showGrid = !clean;
if(!pane){
engine.priceLineVisible = true;
}
engine.scheduleRebuild();
},
syncSize(){
container.style.width = "";
container.style.height = "";
engine.syncCanvasSize();
engine.scheduleRebuild();
}
};

host.chart = chart;
container.__canvasLwChart = chart;

if(!chartOpts.pane && !chartOpts.bare){
candleSeries = chart.addCandlestickSeries(chartOpts.paint || {});
host.series = candleSeries;
}

return {
chart,
series: candleSeries
};

}
