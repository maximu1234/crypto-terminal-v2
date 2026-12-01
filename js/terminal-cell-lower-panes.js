/**
 * Индикаторы в доп. ячейках сетки Терминала: AO, MACD (нижние панели)
 * и Volume (гистограмма поверх графика цены). RSI живёт в самой ячейке
 * (terminal-screener-chart-pane.js), здесь только остальные.
 *
 * Включение/выключение приходит глобально из меню индикаторов Терминала.
 */
import {
createVolumeChart,
linkPairedChartTimeScales,
syncLinkedChartTimescales
} from "./chart-import.js?v=ef519598";

import {
createScreenerAoChart,
createScreenerMacdChart,
setScreenerAoData,
setScreenerMacdData
} from "./screener-widget-oscillator.js?v=e4e47d51";

const VOLUME_SCALE_ID =
"volume-overlay";
const VOLUME_SCALE_TOP =
0.75;
const VOLUME_OPACITY =
0.72;

const PANES =
[
{
kind:
"ao",
title:
"AO"
},
{
kind:
"macd",
title:
"MACD 12 26 9"
}
];

function volumeColor(
bar
){

if(
!(
Number(
bar.volume
) >
0
)
){
return "rgba(120,123,134,0.35)";
}

const rgb =
bar.close >=
bar.open
? "38, 166, 154"
: "239, 68, 68";

return `rgba(${rgb}, ${VOLUME_OPACITY})`;

}

export function createCellLowerPanes({
mountEl,
getMainChart,
getCandles,
padRows,
isAlive,
onChartCreated
}){

const state =
{
volume:
false,
ao:
false,
macd:
false
};

/** @type {Map<string, object>} */
const panes =
new Map();

let volumeSeries =
null;
let volumeChart =
null;
let destroyed =
false;

const rsiWrap =
mountEl.querySelector(
".screener-rsi-wrap"
);

for(
const def of PANES
){

const wrap =
document.createElement(
"div"
);
wrap.className =
`screener-lower-wrap screener-${def.kind}-wrap indicator-pane-hidden`;
wrap.dataset.pane =
def.kind;
wrap.innerHTML =
`<div class="screener-rsi-hud screener-lower-hud" aria-hidden="true"><span class="rsi-hud-title">${def.title}</span></div><div class="screener-lower-chart"></div>`;

if(
rsiWrap
){
mountEl.insertBefore(
wrap,
rsiWrap
);
}else{
mountEl.appendChild(
wrap
);
}

const pane =
{
kind:
def.kind,
wrap,
chartEl:
wrap.querySelector(
".screener-lower-chart"
),
chart:
null,
created:
null,
unlink:
null,
ranged:
false,
observer:
null
};

pane.observer =
new ResizeObserver(
()=>{
if(
alive()
){
ensurePane(
pane
);
syncPaneSize(
pane
);
}
}
);
pane.observer.observe(
wrap
);

panes.set(
def.kind,
pane
);

}

function alive(){

return !destroyed &&
(
typeof isAlive !==
"function" ||
isAlive()
);

}

function paneVisible(
pane
){

return !pane.wrap.classList.contains(
"indicator-pane-hidden"
);

}

function syncPaneSize(
pane
){

if(
!pane.chart ||
!paneVisible(
pane
)
){
return;
}

const rect =
pane.wrap.getBoundingClientRect();
const w =
Math.round(
rect.width
);
const h =
Math.round(
rect.height
);

if(
w <
2 ||
h <
2
){
return;
}

try{

if(
typeof pane.chart.syncSize ===
"function"
){
pane.chart.syncSize();
}else{
pane.chart.applyOptions({
width:
w,
height:
h
});
}

}catch{
/* chart disposed */
}

}

function ensurePane(
pane
){

if(
pane.chart ||
!paneVisible(
pane
)
){
return !!pane.chart;
}

const main =
getMainChart?.();

if(
!main
){
return false;
}

const rect =
pane.wrap.getBoundingClientRect();

if(
rect.width <
2 ||
rect.height <
2
){
return false;
}

pane.created =
pane.kind ===
"ao"
? createScreenerAoChart(
pane.chartEl
)
: createScreenerMacdChart(
pane.chartEl
);
pane.chart =
pane.created.chart;

pane.chart.applyOptions({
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

pane.unlink =
linkPairedChartTimeScales(
main,
pane.chart,
()=>{}
);

syncPaneSize(
pane
);
onChartCreated?.(
pane.chart
);

return true;

}

function destroyPaneChart(
pane
){

pane.unlink?.();
pane.unlink =
null;

try{
pane.chart?.remove?.();
}catch{
/* ignore */
}

pane.chart =
null;
pane.created =
null;
pane.ranged =
false;

}

/** Серия, которая дописывает пустые свечи справа, как у главного графика. */
function padSeries(
series
){

return {
setData(
rows
){
series.setData(
typeof padRows ===
"function"
? padRows(
rows
)
: rows
);
},
applyOptions(
options
){
series.applyOptions(
options
);
}
};

}

function setPaneData(
pane,
candles
){

if(
!pane.chart ||
!candles.length
){
return;
}

try{

if(
pane.kind ===
"ao"
){
setScreenerAoData(
padSeries(
pane.created.series
),
candles
);
}else{
setScreenerMacdData(
{
histSeries:
padSeries(
pane.created.histSeries
),
macdSeries:
padSeries(
pane.created.macdSeries
),
signalSeries:
padSeries(
pane.created.signalSeries
)
},
candles
);
}

if(
!pane.ranged
){

const main =
getMainChart?.();

if(
main
){
syncLinkedChartTimescales(
main,
pane.chart
);
pane.ranged =
true;
}

}

}catch{
/* chart disposed */
}

}

function dropVolume(){

if(
volumeChart &&
volumeSeries
){

try{
volumeChart.removeSeries(
volumeSeries
);
}catch{
/* ignore */
}

}

volumeSeries =
null;
volumeChart =
null;

}

function ensureVolume(){

const chart =
getMainChart?.();

if(
!chart
){
return false;
}

if(
volumeSeries &&
volumeChart ===
chart
){
return true;
}

dropVolume();

try{

volumeSeries =
chart.addHistogramSeries(
{
priceFormat:{
type:
"volume"
},
priceScaleId:
VOLUME_SCALE_ID,
priceLineVisible:
false,
lastValueVisible:
false,
base:
0
}
);
volumeChart =
chart;

chart.priceScale(
VOLUME_SCALE_ID
).applyOptions(
{
scaleMargins:{
top:
VOLUME_SCALE_TOP,
bottom:
0
},
visible:
false,
borderVisible:
false
}
);

return true;

}catch{
volumeSeries =
null;
volumeChart =
null;
return false;
}

}

function refreshVolume(
candles
){

if(
!state.volume
){
return;
}

if(
!candles.length ||
!ensureVolume()
){
return;
}

try{

const rows =
candles.map(
bar=>({
time:
bar.time,
value:
Number(
bar.volume
) ||
0,
color:
volumeColor(
bar
)
})
);

volumeSeries.setData(
typeof padRows ===
"function"
? padRows(
rows
)
: rows
);

}catch{
/* chart disposed */
}

}

function refresh(){

if(
!alive()
){
return;
}

const candles =
getCandles?.() ||
[];

for(
const pane of panes.values()
){

if(
!paneVisible(
pane
)
){
continue;
}

ensurePane(
pane
);
setPaneData(
pane,
candles
);

}

refreshVolume(
candles
);

}

function setState(
next
){

if(
destroyed
){
return;
}

state.volume =
next?.volume ===
true;

for(
const pane of panes.values()
){

const on =
next?.[
pane.kind
] ===
true;

state[
pane.kind
] =
on;
pane.wrap.classList.toggle(
"indicator-pane-hidden",
!on
);

if(
!on
){
destroyPaneChart(
pane
);
}

}

if(
!state.volume
){
dropVolume();
}

requestAnimationFrame(
()=>{

if(
!alive()
){
return;
}

for(
const pane of panes.values()
){
ensurePane(
pane
);
syncPaneSize(
pane
);
}

refresh();

}
);

}

return {
setState,
refresh,
/** Создать видимые панели, когда главный график уже готов. */
syncAll(){

if(
!alive()
){
return;
}

for(
const pane of panes.values()
){
ensurePane(
pane
);
syncPaneSize(
pane
);
}

},
hasActive(){

return state.volume ||
state.ao ||
state.macd;

},
getCharts(){

return [
...panes.values()
].map(
pane=>
pane.chart
).filter(
Boolean
);

},
destroy(){

destroyed =
true;

for(
const pane of panes.values()
){
pane.observer?.disconnect?.();
destroyPaneChart(
pane
);
pane.wrap.remove();
}

panes.clear();
dropVolume();

}
};

}
