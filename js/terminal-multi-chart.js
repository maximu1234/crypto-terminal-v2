/**
 * Сетка графиков Терминала, до 3×3.
 * У ячейки своя монета и свой таймфрейм.
 * Котировки и счёт общие. Рисунки монеты одни на биржу.
 */
import {
stripTerminalSymbol
} from "./terminal/terminal-symbol.js?v=8aaa0830";

import {
createTerminalScreenerChartPane
} from "./terminal-screener-chart-pane.js?v=879f91eb";

import {
initWidgetDrawings
} from "./chart-widget-host.js?v=bb56840c";

import {
mountPriceAlertUi
} from "./price-alert-ui.js?v=11274c54";

import {
createTradePlusMenuHandler
} from "./trade-order-plus-ui.js?v=a0bed99f";

import {
openWidgetMarketPosition
} from "./trade-market-entry.js?v=8bdb42ea";

import {
getActiveTradeVolumeUsdt,
switchTradeVolumeSymbol
} from "./trade-volume-presets.js?v=dc0d26d6";

import {
mountCellTradeLines
} from "./terminal/terminal-cell-trade-lines.js?v=34d0b1d5";

const STORAGE_LAYOUT =
"terminal_chart_layout_id_v2";

const STORAGE_CELLS =
"terminal_chart_cells_v2";

const LEGACY_LAYOUT =
"terminal_chart_layout_count_v1";

const TF_OPTIONS =
[
[
"1",
"1m"
],
[
"5",
"5m"
],
[
"15",
"15m"
],
[
"60",
"1h"
],
[
"240",
"4h"
],
[
"D",
"1D"
],
[
"W",
"W"
]
];

const LOOK_KEY =
"terminal_chart_look_v1";

const LEGACY_GRID =
{
"1":
"1x1",
"2":
"1x2",
"3":
"1x3",
"4":
"2x2",
"5":
"2x3",
"6":
"2x3",
"9":
"3x3"
};

const DEFAULT_TF =
[
"60",
"15",
"240",
"5",
"60",
"15",
"240",
"5",
"60"
];

let layoutId =
"1x1";
let activeSlot =
0;
let deps =
null;
let gridEl =
null;
let pickerUi =
null;
/** @type {Map<number, object>} */
const extraPanes =
new Map();
/** @type {{symbol:string, tf:string}[]} */
let cells =
[];

let visibilityObserver =
null;
let primaryRsiHome =
null;
let toolbarArmed =
false;

function parseLayout(
id
){

const raw =
String(
id ||
""
);
const pair =
raw.match(
/^([1-3])x([1-3])$/
);

if(
pair
){
const rows =
Number(
pair[1]
);
const cols =
Number(
pair[2]
);

return {
id:
`${rows}x${cols}`,
rows,
cols,
count:
rows *
cols
};
}

if(
LEGACY_GRID[
raw
]
){
return parseLayout(
LEGACY_GRID[
raw
]
);
}

return {
id:
"1x1",
rows:
1,
cols:
1,
count:
1
};

}

function layoutSpec(
id =
layoutId
){

return parseLayout(
id
);

}

export function terminalLayoutCellCount(
id =
layoutId
){

return layoutSpec(
id
).count;

}

function axisPx(
count
){

if(
count <=
1
){
/*
 * Временно на два шага меньше прежних 12px.
 * Сетку из нескольких ячеек не трогаем.
 */
return 10;
}

if(
count <=
3
){
return 11;
}

if(
count <=
6
){
return 10;
}

return 9;

}

function timeScalePx(
count
){

if(
count <=
1
){
return 28;
}

if(
count <=
3
){
return 22;
}

if(
count <=
6
){
return 18;
}

return 16;

}

function normalizeSymbol(
symbol
){

return stripTerminalSymbol(
symbol
);

}

function readLayoutId(){

const stored =
localStorage.getItem(
STORAGE_LAYOUT
);

if(
stored
){
return layoutSpec(
stored
).id;
}

const legacy =
String(
localStorage.getItem(
LEGACY_LAYOUT
) ||
""
);

if(
legacy
){
return layoutSpec(
legacy
).id;
}

return "1x1";

}

function readLook(){

return localStorage.getItem(
LOOK_KEY
) ===
"standard"
? "standard"
: "clean";

}

function saveLook(
look
){

localStorage.setItem(
LOOK_KEY,
look ===
"standard"
? "standard"
: "clean"
);

}

function saveLayoutId(){

localStorage.setItem(
STORAGE_LAYOUT,
layoutId
);

}

function readCells(){

try{
const raw =
JSON.parse(
localStorage.getItem(
STORAGE_CELLS
) ||
"null"
);

if(
!Array.isArray(
raw
)
){
return [];
}

return raw.map(
(
row,
i
)=>(
{
symbol:
normalizeSymbol(
row?.symbol
),
tf:
String(
row?.tf ||
DEFAULT_TF[
i
] ||
"60"
)
}
)
);
}catch{
return [];
}

}

function saveCells(){

localStorage.setItem(
STORAGE_CELLS,
JSON.stringify(
cells
)
);

}

function ensureCell(
slot
){

while(
cells.length <=
slot
){
cells.push(
{
symbol:
"",
tf:
DEFAULT_TF[
cells.length
] ||
"60"
}
);
}

const row =
cells[
slot
];

if(
!row.symbol
){
row.symbol =
normalizeSymbol(
deps?.getSymbol?.()
);
}

if(
!row.tf
){
row.tf =
DEFAULT_TF[
slot
] ||
"60";
}

return row;

}

function tfOptionsHtml(
slot,
value
){

return TF_OPTIONS.map(
([
v,
label
])=>
`<option value="${v}" ${v === value ? "selected" : ""}>${label}</option>`
).join(
""
);

}

function slotBarHtml(
slot,
tf
){

return `
<span class="coins-chart-slot-symbol" data-slot="${slot}"></span>
<select class="coins-chart-slot-tf" data-slot="${slot}" aria-label="Таймфрейм ячейки ${slot + 1}">${tfOptionsHtml(slot, tf)}</select>
<span class="coins-chart-slot-trade">
<button type="button" class="coins-cell-buy" data-side="Buy" title="Купить по рынку" aria-label="Купить по рынку">↑</button>
<button type="button" class="coins-cell-sell" data-side="Sell" title="Продать по рынку" aria-label="Продать по рынку">↓</button>
</span>
<button type="button" class="coins-chart-slot-expand" title="На весь экран" aria-label="Открыть ячейку на весь экран">↗</button>`;

}

function symbolOfSlot(
slot
){

if(
slot ===
0
){
return normalizeSymbol(
deps?.getSymbol?.()
);
}

return ensureCell(
slot
).symbol;

}

function tfOfSlot(
slot
){

if(
slot ===
0
){
return String(
deps?.getPrimaryTf?.() ||
"60"
);
}

return ensureCell(
slot
).tf;

}

function setSlotLabel(
slot
){

const el =
gridEl?.querySelector(
`.coins-chart-slot-symbol[data-slot="${slot}"]`
);

if(
el
){
el.textContent =
symbolOfSlot(
slot
);
}

}

function syncTfButtons(
tf
){

document.querySelectorAll(
".tf-btn"
).forEach(
btn=>{
btn.classList.toggle(
"active",
btn.dataset.tf ===
tf
);
}
);

}

function paintExtraRsiColors(){

const settings =
deps?.getRsiLineLook?.() ||
{};

for(
const pane of
extraPanes.values()
){
pane.api?.applyRsiLineColor?.(
settings.colorLines ===
true,
settings.lineColor ||
""
);
}

}

const INDICATOR_PANE_IDS =
[
"rsi",
"volume",
"ao",
"macd"
];

/** Включены ли RSI / Volume / AO / MACD в меню индикаторов Терминала (глобально). */
function readIndicatorPaneState(){

const out =
{};
let prefs =
null;

for(
const id of INDICATOR_PANE_IDS
){

let on =
deps?.getIndicatorEnabled?.(
id
);

if(
typeof on !==
"boolean"
){

if(
!prefs
){
try{
prefs =
JSON.parse(
localStorage.getItem(
"chart_indicators_v1"
) ||
"{}"
) ||
{};
}catch{
prefs =
{};
}
}

on =
prefs[
id
] !==
undefined
? !!prefs[
id
]
: id ===
"rsi";

}

out[
id
] =
on;

}

return out;

}

/**
 * Меню индикаторов действует на все ячейки сетки:
 * выключенная панель исчезает полностью, включённая появляется везде.
 */
function syncIndicatorPanes(){

const state =
readIndicatorPaneState();
const panes =
INDICATOR_PANE_IDS.filter(
id=>
id !==
"volume" &&
state[
id
]
).length;

document.body.dataset.lowerPanes =
String(
panes
);

for(
const pane of
extraPanes.values()
){
pane.api?.setIndicatorPanes?.(
state
);
}

}

function applyAxisFonts(){

const px =
axisPx(
terminalLayoutCellCount()
);

/* Плашка текущей цены (HUD) — тот же размер, что и подписи шкалы. */
document.body.style.setProperty(
"--chart-axis-px",
`${px}px`
);

deps?.getPrimaryChart?.()?.setAxisLabelPx?.(
px
);
deps?.getPrimaryRsiChart?.()?.setAxisLabelPx?.(
px
);

for(
const id of [
"rsi-chart",
"volume-chart",
"ao-chart",
"macd-chart"
]
){
document.getElementById(
id
)?.__canvasLwChart?.setAxisLabelPx?.(
px
);
}

for(
const pane of
extraPanes.values()
){
pane.api?.chart?.setAxisLabelPx?.(
px
);
pane.api?.getRsiChart?.()?.setAxisLabelPx?.(
px
);

for(
const lowerChart of
pane.api?.getLowerPaneCharts?.() ||
[]
){
lowerChart.setAxisLabelPx?.(
px
);
}
}

const count =
terminalLayoutCellCount();

document.body.dataset.gridCount =
String(
count
);
document.body.dataset.gridRows =
String(
layoutSpec().rows
);
document.body.style.setProperty(
"--coins-time-h",
`${timeScalePx(count)}px`
);

}

function armedDrawTool(){

const tools =
activeSlot >
0
? extraPanes.get(
activeSlot
)?.drawingTools
: deps?.getDrawingTools?.();

return tools?.getTool?.() ||
"cursor";

}

function adoptDrawTool(
prev,
slot
){

const from =
prev >
0
? extraPanes.get(
prev
)?.drawingTools
: deps?.getDrawingTools?.();
const tool =
from?.getTool?.() ||
"cursor";

if(
tool !==
"cursor"
){

if(
prev >
0
){
from?.setTool?.(
"cursor"
);
}else{
deps?.getDrawingTools?.()?.setTool?.(
"cursor"
);
}

if(
slot >
0
){
extraPanes.get(
slot
)?.drawingTools?.setTool?.(
tool
);
}else{
deps?.getDrawingTools?.()?.setTool?.(
tool
);
}

}

deps?.getDrawingTools?.()?.syncStyleBar?.();

}

function setActive(
slot
){

const count =
terminalLayoutCellCount();

if(
slot <
0 ||
slot >=
count
){
return;
}

const prevSlot =
activeSlot;

activeSlot =
slot;

gridEl?.querySelectorAll(
".coins-chart-slot"
).forEach(
el=>{
el.classList.toggle(
"is-active",
Number(
el.dataset.slot
) ===
slot
);
}
);

const sym =
symbolOfSlot(
slot
);
const tf =
tfOfSlot(
slot
);

if(
sym
){
deps?.setHeaderSymbol?.(
sym
);
switchTradeVolumeSymbol(
sym
);
}

syncTfButtons(
tf
);

if(
prevSlot !==
slot
){
adoptDrawTool(
prevSlot,
slot
);
}

}

function placeCellMarket(
slot,
side,
btn
){

const sym =
symbolOfSlot(
slot
);

if(
!sym
){
return;
}

const volumeUsdt =
getActiveTradeVolumeUsdt(
sym
);

void openWidgetMarketPosition(
{
symbol:
sym,
side,
volumeUsdt,
btn
}
);

}

async function focusSlotFull(
slot
){

if(
terminalLayoutCellCount() <=
1
){
return;
}

const sym =
symbolOfSlot(
slot
);
const tf =
tfOfSlot(
slot
);

/*
 * Верхняя левая ячейка — это основной график. Остальные монеты
 * сетки остаются: прежняя основная встаёт на место выбранной.
 */
if(
slot >
0
){
const row =
ensureCell(
slot
);
row.symbol =
symbolOfSlot(
0
);
row.tf =
tfOfSlot(
0
);
saveCells();
}

applyLayout(
"1x1"
);
await deps?.openChartFull?.(
{
symbol:
sym,
tf
}
);

}

function bindSlotChrome(
slotEl,
slot,
onTf
){

slotEl.addEventListener(
"pointerdown",
e=>{

const changing =
activeSlot !==
slot;
const armed =
changing &&
armedDrawTool() !==
"cursor";

setActive(
slot
);

if(
armed
){
e.stopPropagation();
}

},
true
);

slotEl.querySelectorAll(
".coins-cell-buy, .coins-cell-sell"
).forEach(
btn=>{
btn.addEventListener(
"click",
e=>{
e.stopPropagation();
setActive(
slot
);
placeCellMarket(
slot,
btn.dataset.side,
btn
);
}
);
}
);

slotEl.querySelector(
".coins-chart-slot-tf"
)?.addEventListener(
"change",
e=>{
onTf(
e.target.value
);
}
);

slotEl.querySelector(
".coins-chart-slot-expand"
)?.addEventListener(
"click",
e=>{
e.stopPropagation();
e.preventDefault();
void focusSlotFull(
slot
);
}
);

}

function ensureGridDom(){

if(
gridEl
){
return;
}

const stack =
document.getElementById(
"charts-stack-panes"
);
const chartWrap =
document.getElementById(
"chart-wrap"
);

if(
!stack ||
!chartWrap
){
return;
}

gridEl =
document.createElement(
"div"
);
gridEl.id =
"coins-multi-chart-grid";
gridEl.className =
"coins-multi-chart-grid coins-multi-chart-grid--1";

const slot0 =
document.createElement(
"div"
);
slot0.className =
"coins-chart-slot coins-chart-slot--0 is-active";
slot0.dataset.slot =
"0";

const bar0 =
document.createElement(
"div"
);
bar0.className =
"coins-chart-slot-bar";
bar0.innerHTML =
slotBarHtml(
0,
tfOfSlot(
0
)
);

stack.insertBefore(
gridEl,
chartWrap
);
gridEl.appendChild(
slot0
);
slot0.appendChild(
bar0
);
slot0.appendChild(
chartWrap
);

bindSlotChrome(
slot0,
0,
tf=>{

if(
!tf ||
tf ===
tfOfSlot(
0
)
){
return;
}

deps?.setPrimaryTf?.(
tf
);

}
);

setSlotLabel(
0
);

}

function destroyExtraPane(
slot
){

const pane =
extraPanes.get(
slot
);

if(
!pane
){
return;
}

if(
pane.slotEl
){
visibilityObserver?.unobserve?.(
pane.slotEl
);
}

pane.disposeLines?.();
pane.disposePlus?.();
pane.disposeResize?.();
pane.drawingTools?.destroy?.();
pane.api?.destroy?.();
pane.slotEl?.remove();
extraPanes.delete(
slot
);

}

function armToolbarOnce(){

if(
toolbarArmed
){
return;
}

toolbarArmed =
true;

const armActiveCellTool =
e=>{

const btn =
e.target?.closest?.(
"[data-draw-tool]"
);

if(
!btn?.closest?.(
"#draw-toolbar"
) ||
activeSlot <=
0 ||
btn.classList.contains(
"draw-tool-hide-drawings"
) ||
btn.classList.contains(
"draw-tool-magnet"
) ||
btn.classList.contains(
"draw-tool-clear-all"
)
){
return;
}

e.preventDefault();
e.stopPropagation();
extraPanes.get(
activeSlot
)?.drawingTools?.pickDrawTool?.(
btn.dataset.drawTool,
e.pointerType
);
deps?.getDrawingTools?.()?.syncStyleBar?.();

};

document.addEventListener(
"draw-pick-tool",
e=>{

if(
activeSlot <=
0
){
return;
}

const next =
e.detail?.tool;

if(
!next ||
!e.target?.closest?.(
"#draw-toolbar, .draw-tools, [data-draw-toolbar]"
)
){
return;
}

e.stopPropagation();
extraPanes.get(
activeSlot
)?.drawingTools?.pickDrawTool?.(
next,
e.detail?.pointerType
);
deps?.getDrawingTools?.()?.syncStyleBar?.();

},
true
);

document.addEventListener(
"pointerdown",
armActiveCellTool,
true
);

document.addEventListener(
"click",
armActiveCellTool,
true
);

document.addEventListener(
"click",
e=>{

const clear =
e.target?.closest?.(
".draw-tool-clear-all"
);

if(
!clear?.closest?.(
"#draw-toolbar"
) ||
activeSlot <=
0
){
return;
}

e.preventDefault();
e.stopPropagation();

},
true
);

document.addEventListener(
"pointerdown",
e=>{

const clear =
e.target?.closest?.(
".draw-tool-clear-all"
);

if(
!clear?.closest?.(
"#draw-toolbar"
) ||
activeSlot <=
0
){
return;
}

e.preventDefault();
e.stopPropagation();
const pane =
extraPanes.get(
activeSlot
);
pane?.drawingTools?.clearAllDrawings?.();
const sym =
normalizeSymbol(
pane?.symbol
);

for(
const other of
extraPanes.values()
){

if(
other !==
pane &&
normalizeSymbol(
other.symbol
) ===
sym
){
other.drawingTools?.onSymbolChange?.();
}

}

},
true
);

document.addEventListener(
"click",
e=>{

const hide =
e.target?.closest?.(
".draw-tool-hide-drawings"
);
const magnet =
e.target?.closest?.(
".draw-tool-magnet"
);

if(
(
!hide &&
!magnet
) ||
!e.target?.closest?.(
"#draw-toolbar"
) ||
terminalLayoutCellCount() <=
1
){
return;
}

e.preventDefault();
e.stopPropagation();

const primary =
deps?.getDrawingTools?.();
const activeTools =
activeSlot >
0
? extraPanes.get(
activeSlot
)?.drawingTools
: primary;

if(
hide
){

const next =
!activeTools?.getDrawingsHidden?.();
primary?.setDrawingsHidden?.(
next
);

for(
const pane of
extraPanes.values()
){
pane.drawingTools?.setDrawingsHidden?.(
next
);
}

}

if(
magnet
){

const next =
!activeTools?.getDrawMagnetSticky?.();
primary?.setDrawMagnetSticky?.(
next
);

for(
const pane of
extraPanes.values()
){
pane.drawingTools?.setDrawMagnetSticky?.(
next
);
}

}

},
true
);

window.addEventListener(
"pointerup",
()=>{

if(
activeSlot <=
0
){
return;
}

deps?.getDrawingTools?.()?.syncStyleBar?.();

}
);

}

function wireExtraPane(
pane
){

const api =
pane.api;
const chart =
api?.chart;
const series =
api?.series;

if(
!chart ||
!series
){
return;
}

const chartEl =
api.getChartEl();

pane.drawingTools =
initWidgetDrawings(
{
chart,
series,
wrapEl:
chartEl,
uiRoot:
chartEl,
toolsRoot:
document.getElementById(
"draw-toolbar"
),
getSymbol:()=>
pane.symbol,
getTf:()=>
pane.tf,
getCandles:()=>
api.getCandles(),
isActive:()=>
activeSlot ===
pane.slot,
bindToolbar:
false,
mountStyleBar:
false,
barPosKey:
`draw_bar_cell_${pane.slot}`,
drawPriceAlerts:
true
}
);

pane.disposePlus =
mountPriceAlertUi(
{
chart,
series,
wrapEl:
chartEl ||
pane.body,
getSymbol:()=>
pane.symbol,
getTf:()=>
pane.tf,
getDrawingTools:()=>
pane.drawingTools,
scheduleRedraw:()=>{
pane.drawingTools?.scheduleRedraw?.();
},
onCrosshairSuppress:()=>{},
onCrosshairRelease:()=>{},
onPlusActivate:
createTradePlusMenuHandler(
{
getSymbol:()=>
pane.symbol,
getTf:()=>
pane.tf,
scheduleRedraw:()=>{
pane.drawingTools?.scheduleRedraw?.();
},
getMarkPrice:()=>{

const rows =
api.getCandles();
const last =
rows[
rows.length -
1
];

return Number(
last?.close
) ||
0;

}
}
)
}
);

pane.disposeLines =
mountCellTradeLines(
{
chartEl:
chartEl ||
api.getChartEl(),
series,
chart,
getSymbol:()=>
pane.symbol,
getMarkPrice:()=>{

const rows =
api.getCandles();
const last =
rows[
rows.length -
1
];

return Number(
last?.close
) ||
0;

}
}
);

const resizeObserver =
new ResizeObserver(
()=>{
pane.api?.syncChartSize?.();
pane.drawingTools?.resize?.();
}
);

if(
chartEl
){
resizeObserver.observe(
chartEl
);
}

pane.disposeResize =
()=>
resizeObserver.disconnect();

applyAxisFonts();

}

function createExtraPane(
slot
){

destroyExtraPane(
slot
);

const row =
ensureCell(
slot
);
const slotEl =
document.createElement(
"div"
);
slotEl.className =
`coins-chart-slot coins-chart-slot--${slot}`;
slotEl.dataset.slot =
String(
slot
);

const bar =
document.createElement(
"div"
);
bar.className =
"coins-chart-slot-bar";
bar.innerHTML =
slotBarHtml(
slot,
row.tf
);

const body =
document.createElement(
"div"
);
body.className =
"coins-chart-slot-body";

slotEl.appendChild(
bar
);
slotEl.appendChild(
body
);
gridEl.appendChild(
slotEl
);

const api =
createTerminalScreenerChartPane(
{
mountEl:
body,
showRsi:
true,
lowerPanes:
true,
onLowerChartCreated:()=>{
applyAxisFonts();
scheduleAxisSync();
}
}
);

const pane =
{
slot,
slotEl,
body,
symbol:
row.symbol,
tf:
row.tf,
api
};

bindSlotChrome(
slotEl,
slot,
tf=>{

if(
!tf ||
tf ===
pane.tf
){
return;
}

pane.tf =
tf;
ensureCell(
slot
).tf =
tf;
saveCells();
setActive(
slot
);
void loadExtraPane(
pane
);

}
);

extraPanes.set(
slot,
pane
);
syncIndicatorPanes();
setSlotLabel(
slot
);
observeExtraPaneVisibility(
pane
);
void loadExtraPane(
pane
);

}

function ensureVisibilityObserver(){

if(
visibilityObserver
){
return;
}

visibilityObserver =
new IntersectionObserver(
entries=>{

for(
const entry of
entries
){

const slot =
Number(
entry.target?.dataset?.slot
);
const pane =
extraPanes.get(
slot
);

if(
!pane
){
continue;
}

pane.api?.setStreamPaused?.(
!entry.isIntersecting
);

}

},
{
root:
null,
threshold:
0.08
}
);

}

function observeExtraPaneVisibility(
pane
){

ensureVisibilityObserver();

if(
pane?.slotEl
){
visibilityObserver.observe(
pane.slotEl
);
}

}

async function loadExtraPane(
pane
){

if(
!pane?.symbol ||
!pane.api
){
return;
}

const applied =
await pane.api.load(
pane.symbol,
pane.tf
);

if(
!pane.drawingTools
){
wireExtraPane(
pane
);
applyAxisFonts();
}

if(
applied
){
pane.disposeLines?.arm?.(
pane.symbol
);
}

pane.drawingTools?.onSymbolChange?.();
pane.drawingTools?.scheduleRedraw?.();
scheduleAxisSync();
paintExtraRsiColors();

}

let primaryTimeHome =
null;
let primaryAoHome =
null;
let primaryMacdHome =
null;

function rememberHome(
el,
slot
){

if(
!el ||
slot
){
return slot;
}

return {
parent:
el.parentElement,
next:
el.nextElementSibling
};

}

function parkInSlot(
el,
slot0
){

if(
el &&
slot0 &&
el.parentElement !==
slot0
){
slot0.appendChild(
el
);
}

}

function restoreHome(
el,
home
){

if(
!el ||
!home?.parent ||
el.parentElement ===
home.parent
){
return;
}

if(
home.next &&
home.next.parentElement ===
home.parent
){
home.parent.insertBefore(
el,
home.next
);
}else{
home.parent.appendChild(
el
);
}

}

function syncPrimaryRsiDom(){

const rsiWrap =
document.getElementById(
"rsi-wrap"
);
const aoWrap =
document.getElementById(
"ao-wrap"
);
const macdWrap =
document.getElementById(
"macd-wrap"
);
const timeScale =
document.getElementById(
"chart-time-scale"
);
const stack =
document.getElementById(
"charts-stack-panes"
);
const slot0 =
gridEl?.querySelector(
".coins-chart-slot--0"
);
const count =
terminalLayoutCellCount();

if(
!rsiWrap ||
!stack
){
return;
}

primaryRsiHome =
rememberHome(
rsiWrap,
primaryRsiHome
);
primaryAoHome =
rememberHome(
aoWrap,
primaryAoHome
);
primaryMacdHome =
rememberHome(
macdWrap,
primaryMacdHome
);
primaryTimeHome =
rememberHome(
timeScale,
primaryTimeHome
);

if(
count >
1 &&
slot0
){
/* Порядок как в одиночном режиме: AO, MACD, RSI, шкала времени. */
parkInSlot(
aoWrap,
slot0
);
parkInSlot(
macdWrap,
slot0
);
parkInSlot(
rsiWrap,
slot0
);
parkInSlot(
timeScale,
slot0
);
}else if(
count <=
1
){
restoreHome(
timeScale,
primaryTimeHome
);
restoreHome(
rsiWrap,
primaryRsiHome
);
restoreHome(
macdWrap,
primaryMacdHome
);
restoreHome(
aoWrap,
primaryAoHome
);
}

/* RSI выключен в меню — панель скрыта и в сетке, не только линия. */
const showRsi =
!rsiWrap.classList.contains(
"indicator-pane-hidden"
);

deps?.setRsiPaneActive?.(
showRsi
);

}

function applyLayoutClass(){

if(
!gridEl
){
return;
}

const spec =
layoutSpec();
const count =
spec.count;

gridEl.className =
"coins-multi-chart-grid";
gridEl.style.gridTemplateColumns =
`repeat(${spec.cols}, minmax(0, 1fr))`;
gridEl.style.gridTemplateRows =
`repeat(${spec.rows}, minmax(0, 1fr))`;
document.body.classList.toggle(
"coins-multi-chart-on",
count >
1
);
document.body.classList.remove(
"coins-drawings-ui-off"
);

if(
count >
1
){
deps?.onMultiChartLayout?.();
}else{
deps?.onSingleChartLayout?.();
}

syncPrimaryRsiDom();
applyAxisFonts();
setSlotLabel(
0
);
window.dispatchEvent(
new Event(
"resize"
)
);

}

function chartList(){

const list =
[];
const push =
chart=>{

if(
chart &&
!list.includes(
chart
)
){
list.push(
chart
);
}

};

push(
deps?.getPrimaryChart?.()
);
push(
deps?.getPrimaryRsiChart?.()
);

for(
const pane of
extraPanes.values()
){
push(
pane.api?.chart
);
push(
pane.api?.getRsiChart?.()
);
}

return list;

}

/** Панели AO/MACD: главной ячейки (в сетке) и доп. ячеек — только режим сетки. */
function gridPaneCharts(){

const list =
[];

for(
const id of [
"ao-chart",
"macd-chart"
]
){

const chart =
document.getElementById(
id
)?.__canvasLwChart;

if(
chart
){
list.push(
chart
);
}

}

for(
const pane of
extraPanes.values()
){
list.push(
...(
pane.api?.getLowerPaneCharts?.() ||
[]
)
);
}

return list;

}

/** Ширина шкалы цены в сетке из нескольких ячеек (1 = без изменения). */
const GRID_AXIS_WIDTH_SCALE =
0.81;

function stableMultiAxisWidth(
labelPx
){

const canvas =
stableMultiAxisWidth.canvas ||
(
stableMultiAxisWidth.canvas =
document.createElement(
"canvas"
)
);
const ctx =
canvas.getContext(
"2d"
);

ctx.font =
`${labelPx}px -apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif`;

let labelW =
0;

for(
const sample of [
"100,000.00",
"1,234.5678",
"0.00001234"
]
){
labelW =
Math.max(
labelW,
ctx.measureText(
sample
).width
);
}

return Math.max(
56,
Math.min(
120,
Math.ceil(
labelW
) +
18
)
);

}

function syncAxisWidths(){

const charts =
chartList();
const count =
terminalLayoutCellCount();

/*
 * В сетке ширина шкалы одна на все ячейки и зависит только
 * от размера шрифта. Иначе смена тикера в первой ячейке
 * перемеряет подписи и двигает шкалу сразу у всех графиков.
 */
if(
count <=
1
){

for(
const chart of
[
...charts,
...gridPaneCharts()
]
){
chart.setAxisWidth?.(
null
);
chart.setAxisFitText?.(
false
);
}

return;

}

/* Ценовая шкала в сетке на ~19% у́же (0.9 × 0.9); откат — GRID_AXIS_WIDTH_SCALE. */
const width =
Math.round(
stableMultiAxisWidth(
axisPx(
count
)
) *
GRID_AXIS_WIDTH_SCALE
);

for(
const chart of
[
...charts,
...gridPaneCharts()
]
){
chart.setAxisWidth?.(
width
);
/* Длинные цены уменьшают шрифт шкалы, а не обрезаются справа. */
chart.setAxisFitText?.(
true
);
}

}

function applyLook(){

const look =
readLook();

for(
const chart of
chartList()
){
chart.setChartLook?.(
look
);
}

}

let axisSyncTimer =
0;

function scheduleAxisSync(){

if(
axisSyncTimer
){
return;
}

axisSyncTimer =
window.setTimeout(
()=>{
axisSyncTimer =
0;
syncAxisWidths();
},
80
);

}

function applyLayout(
nextId
){

layoutId =
layoutSpec(
nextId
).id;
saveLayoutId();
ensureGridDom();
applyLayoutClass();

const count =
terminalLayoutCellCount();

for(
const slot of [
...extraPanes.keys()
]
){

if(
slot >=
count
){
destroyExtraPane(
slot
);
}

}

for(
let slot =
1;
slot <
count;
slot++
){

if(
!extraPanes.has(
slot
)
){
createExtraPane(
slot
);
}

}

if(
activeSlot >=
count
){
setActive(
0
);
}else{
setActive(
activeSlot
);
}

pickerUi?.syncIcon?.();

requestAnimationFrame(
()=>{
deps?.scheduleResizeCharts?.();

for(
const pane of
extraPanes.values()
){
pane.api?.syncChartSize?.();
pane.drawingTools?.resize?.();
}

applyAxisFonts();
syncAxisWidths();
applyLook();

requestAnimationFrame(
()=>{

for(
const pane of
extraPanes.values()
){
pane.api?.syncChartSize?.();
pane.drawingTools?.resize?.();
}

}
);
}
);

}

export function getStoredTerminalLayoutCount(){

return terminalLayoutCellCount(
readLayoutId()
);

}

export function isTerminalMultiChartLayout(){

return getStoredTerminalLayoutCount() >
1;

}

export function getTerminalLayoutCount(){

return terminalLayoutCellCount();

}

export function consumeTerminalGridCoin(
symbol
){

const sym =
normalizeSymbol(
symbol
);
const count =
terminalLayoutCellCount();

if(
!sym ||
count <=
1 ||
activeSlot <=
0
){
return false;
}

const row =
ensureCell(
activeSlot
);
row.symbol =
sym;
saveCells();

const pane =
extraPanes.get(
activeSlot
);

if(
pane
){
pane.symbol =
sym;
setSlotLabel(
activeSlot
);
void loadExtraPane(
pane
);
}

deps?.setHeaderSymbol?.(
sym
);
return true;

}

export function consumeTerminalGridTimeframe(
tf
){

const count =
terminalLayoutCellCount();

if(
!tf ||
count <=
1 ||
activeSlot <=
0
){
return false;
}

const pane =
extraPanes.get(
activeSlot
);

if(
!pane ||
pane.tf ===
tf
){
syncTfButtons(
tf
);
return true;
}

pane.tf =
tf;
ensureCell(
activeSlot
).tf =
tf;
saveCells();

const select =
pane.slotEl?.querySelector(
".coins-chart-slot-tf"
);

if(
select
){
select.value =
tf;
}

syncTfButtons(
tf
);
void loadExtraPane(
pane
);
return true;

}

export async function reloadSecondaryPanes(){

await Promise.all(
[
...extraPanes.values()
].map(
pane=>
loadExtraPane(
pane
)
)
);

}

export function pickToolOnActiveCell(
tool
){

if(
activeSlot <=
0 ||
!tool
){
return false;
}

extraPanes.get(
activeSlot
)?.drawingTools?.pickDrawTool?.(
tool
);
deps?.getDrawingTools?.()?.syncStyleBar?.();
return true;

}

export function isTerminalPrimaryCellActive(){

return activeSlot <=
0;

}

export function activeGridStyleDelegate(){

if(
activeSlot <=
0
){
return null;
}

return extraPanes.get(
activeSlot
)?.drawingTools?.getStyleBarDelegate?.() ||
null;

}

export function syncPrimaryTfToLayout(
tf
){

if(
!tf
){
return;
}

const select =
gridEl?.querySelector(
'.coins-chart-slot-tf[data-slot="0"]'
);

if(
select
){
select.value =
tf;
}

if(
activeSlot ===
0
){
syncTfButtons(
tf
);
}

}

export function initTerminalMultiChart(
options
){

deps =
options;
window.addEventListener(
"terminal-rsi-line-color",
paintExtraRsiColors
);
/* Меню индикаторов (RSI / Volume / AO / MACD) — глобально для всей сетки. */
window.addEventListener(
"terminal-indicator-toggle",
syncIndicatorPanes
);
layoutId =
readLayoutId();

/*
 * Переход со скринера или из дневника (?symbol=) открывает
 * график на весь экран и сбрасывает сохранённую сетку.
 */
if(
options.forceSingleChart &&
layoutId !==
"1x1"
){
layoutId =
"1x1";
saveLayoutId();
}

cells =
readCells();
activeSlot =
0;
ensureGridDom();
applyLayoutClass();
armToolbarOnce();

const count =
terminalLayoutCellCount();

for(
let slot =
1;
slot <
count;
slot++
){
createExtraPane(
slot
);
}

pickerUi =
options.mountPicker?.(
{
getLayout:()=>
layoutId,
onSelect:
applyLayout,
getLook:
readLook,
onLook(
look
){
saveLook(
look
);
applyLook();
}
}
);

pickerUi?.syncIcon?.();
syncIndicatorPanes();
setActive(
0
);

if(
count >
1
){
requestAnimationFrame(
()=>{
options.scheduleResizeCharts?.();
applyAxisFonts();
syncAxisWidths();
applyLook();
}
);
}

async function collapseForReplay(){

const count =
terminalLayoutCellCount();

if(
count <=
1
){
return;
}

const sym =
symbolOfSlot(
activeSlot
);
const tf =
tfOfSlot(
activeSlot
);

applyLayout(
"1x1"
);

await deps?.openChartFull?.(
{
symbol:
sym,
tf
}
);

}

return {
reloadSecondaryPanes,
collapseForReplay,
scheduleSecondaryReload(){
setSlotLabel(
0
);
},
applyLayout,
consumeTimeframe:
consumeTerminalGridTimeframe,
getLayoutCount:()=>
terminalLayoutCellCount()
};

}
