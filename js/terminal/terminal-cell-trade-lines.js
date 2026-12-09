/**
 * Линии позиции и отложенных заявок на дополнительной ячейке.
 * Читает общий кэш счёта, свой поток не открывает.
 */
import {
listCachedPositionsForSymbol
} from "../trade-positions-cache.js?v=fd637f1c";

import {
listCachedOpenOrders
} from "../trade-chart-orders.js?v=55542a1f";

import {
formatTradePnl,
formatTradeUsdt
} from "../trade-format.js?v=9ffb302f";

import {
maskTradeDisplay
} from "../trade-pnl-privacy.js?v=abe7bf95";

import {
getActiveExchangeId
} from "../exchanges/context.js?v=16fdeacc";

import {
isStopFlipArmed,
isStopFlipAvailable,
toggleStopFlip
} from "../trade/bybit/stop-flip.js?v=6229c4aa";

function isBuySide(
side
){

return /buy|long/i.test(
String(
side ||
""
)
);

}

function normSymbol(
symbol
){

return String(
symbol ||
""
).trim().toUpperCase();

}

export function mountCellTradeLines({
chartEl,
series,
chart,
getSymbol,
getMarkPrice
}){

if(
!chartEl ||
!series
){
return ()=>{};
}

const canvas =
document.createElement(
"canvas"
);
canvas.className =
"coins-cell-trade-lines";
const badges =
document.createElement(
"div"
);
badges.className =
"coins-cell-trade-badges";
chartEl.append(
canvas,
badges
);

const ctx =
canvas.getContext(
"2d"
);
const viewChart =
chart ||
series?.chart ||
null;
let raf =
0;
let shownSymbol =
"";
let pendingSymbol =
"";
let drag =
null;
const badgePos =
new WeakMap();

function money(
value
){

return maskTradeDisplay(
formatTradeUsdt(
value
)
);

}

function pnlText(
value
){

const num =
Number(
value
);
const body =
formatTradePnl(
value
);

if(
!Number.isFinite(
num
)
){
return maskTradeDisplay(
body
);
}

return maskTradeDisplay(
`${body} USDT`
);

}

function stopPnl(
side,
entry,
price,
size
){

const e =
Number(
entry
);
const p =
Number(
price
);
const s =
Number(
size
);

if(
!Number.isFinite(
e
) ||
!Number.isFinite(
p
) ||
!Number.isFinite(
s
)
){
return 0;
}

return side ===
"Buy"
? (
p -
e
) *
s
: (
e -
p
) *
s;

}

function tradingApi(){

return window.cryptoTerminalDesktop?.trading;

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

function orderLabel(
order
){

const base =
String(
order?.label ||
""
).trim();

if(
!base
){
return "";
}

return order?.reduceOnly
? `${base} (RO)`
: base;

}

function stopPriceOf(
pos,
kind
){

if(
drag?.kind ===
kind &&
drag.pos ===
pos &&
drag.previewPrice >
0
){
return drag.previewPrice;
}

return Number(
kind ===
"sl"
? pos?.stopLoss
: pos?.takeProfit
);

}

function orderPriceOf(
order
){

if(
drag?.orderId &&
drag.orderId ===
order?.orderId &&
drag.previewPrice >
0
){
return drag.previewPrice;
}

return Number(
order?.price
);

}

function clientYToPrice(
clientY
){

const rect =
chartEl.getBoundingClientRect();
const price =
series.coordinateToPrice?.(
clientY -
rect.top
);

if(
!Number.isFinite(
price
) ||
price <=
0
){
return null;
}

return price;

}

function validateStopPrice(
kind,
side,
stopPrice,
markPrice
){

const price =
Number(
stopPrice
);
const mark =
Number(
markPrice
);

if(
!Number.isFinite(
price
) ||
price <=
0 ||
!Number.isFinite(
mark
) ||
mark <=
0
){
return null;
}

const isLong =
isBuySide(
side
);

if(
kind ===
"tp"
){

if(
isLong &&
price <=
mark
){
return "Триггерный тейк-профит должен быть выше текущей цены";
}

if(
!isLong &&
price >=
mark
){
return "Триггерный тейк-профит должен быть ниже текущей цены";
}

return null;

}

if(
isLong &&
price >=
mark
){
return "Триггерный стоп-лосс должен быть ниже текущей цены";
}

if(
!isLong &&
price <=
mark
){
return "Триггерный стоп-лосс должен быть выше текущей цены";
}

return null;

}

function renderBadges(
symbol
){

if(
drag?.badge?.isConnected
){
const y =
series.priceToCoordinate(
drag.previewPrice
);

if(
Number.isFinite(
y
)
){
drag.badge.style.top =
`${y}px`;
}

return;
}

badges.replaceChildren();

const positions =
listCachedPositionsForSymbol(
symbol
);

for(
const pos of
positions
){
const buy =
isBuySide(
pos?.side
);
const entry =
Number(
pos?.avgPrice
);
const entryY =
series.priceToCoordinate(
entry
);

if(
Number.isFinite(
entryY
)
){
const pnl =
Number(
pos?.pnl
);
const badge =
document.createElement(
"div"
);
badge.className =
`trade-pos-badge ${buy ? "trade-pos-badge--long" : "trade-pos-badge--short"}`;
badge.style.left =
"8px";
badge.style.top =
`${entryY}px`;
badge.innerHTML =
`<span class="seg seg-vol">${money(pos?.volumeUsdt ?? Number(pos?.size) * entry)}</span><span class="seg seg-lev">${maskTradeDisplay(pos?.leverage ? `${pos.leverage}x` : "—")}</span><span class="seg seg-pnl ${pnl >= 0 ? "is-pos" : "is-neg"}">${pnlText(pnl)}</span><button type="button" class="seg seg-close" data-action="close" title="Закрыть по рынку" aria-label="Закрыть позицию">×</button>`;
badge.querySelector(
"[data-action='close']"
)?.addEventListener(
"click",
e=>{
e.stopPropagation();

if(
!confirm(
"Закрыть позицию по рынку?"
)
){
return;
}

void tradingApi()?.closePosition?.(
pos.symbol ||
symbol,
{
side:
pos.side,
positionSide:
pos.positionSide,
position:
pos
}
);
}
);
badges.appendChild(
badge
);
}

const stops =
[
[
"sl",
pos?.stopLoss,
"trade-pos-badge--sl",
"SL"
],
[
"tp",
pos?.takeProfit,
"trade-pos-badge--tp",
"TP"
]
];

for(
const [
kind,
price,
className,
tag
] of
stops
){
const livePrice =
stopPriceOf(
pos,
kind
);
const y =
series.priceToCoordinate(
livePrice
);

if(
!Number.isFinite(
y
) ||
!(
livePrice >
0
)
){
continue;
}

const badge =
document.createElement(
"div"
);
badge.className =
`trade-pos-badge ${className}`;
badge.dataset.kind =
kind;
badgePos.set(
badge,
pos
);
badge.style.left =
"8px";
badge.style.top =
`${y}px`;
const flipOn =
kind ===
"sl" &&
getActiveExchangeId() ===
"bybit" &&
isStopFlipAvailable() &&
isStopFlipArmed(
pos.symbol ||
symbol
);
const flipBtn =
kind ===
"sl" &&
getActiveExchangeId() ===
"bybit" &&
isStopFlipAvailable()
? `<button type="button" class="seg seg-flip${flipOn ? " is-on" : ""}" data-action="stop-flip" title="Разворот по стопу" aria-label="Разворот по стопу">R</button>`
: "";
badge.innerHTML =
`${flipBtn}<span class="seg seg-tag">${tag}</span><span class="seg seg-amt">${pnlText(stopPnl(pos?.side, entry, livePrice, pos?.size))}</span><button type="button" class="seg seg-close" title="Убрать" aria-label="Убрать ${tag}">×</button>`;
badge.querySelector(
".seg-close"
)?.addEventListener(
"click",
e=>{
e.stopPropagation();
void tradingApi()?.cancelPositionStop?.(
pos.symbol ||
symbol,
kind,
{
side:
pos.side,
positionSide:
pos.positionSide,
position:
pos
}
);
}
);
badge.querySelector(
"[data-action='stop-flip']"
)?.addEventListener(
"click",
e=>{
e.stopPropagation();
toggleStopFlip(
pos.symbol ||
symbol
);
renderBadges(
symbol
);
}
);
badges.appendChild(
badge
);
}

}

for(
const order of
listCachedOpenOrders(
symbol
)
){
const price =
orderPriceOf(
order
);
const y =
series.priceToCoordinate(
price
);

if(
!Number.isFinite(
y
) ||
!(
price >
0
)
){
continue;
}

const long =
order?.badgeSide ===
"long" ||
isBuySide(
order?.side
);
const badge =
document.createElement(
"div"
);
badge.className =
`trade-order-badge ${long ? "trade-order-badge--long" : "trade-order-badge--short"}`;
badge.dataset.orderId =
String(
order?.orderId ||
""
);
badge.style.left =
"8px";
badge.style.top =
`${y}px`;
badge.innerHTML =
`<span class="seg seg-vol">${money(order?.volumeUsdt)}</span><span class="seg seg-type">${escapeHtml(orderLabel(order))}</span><button type="button" class="seg seg-close" data-action="cancel-order" title="Отменить ордер" aria-label="Отменить ордер">×</button>`;
badge.querySelector(
"button"
)?.addEventListener(
"click",
e=>{
e.stopPropagation();
void tradingApi()?.cancelOrder?.(
order.symbol ||
symbol,
order.orderId
).then(
result=>{

if(
result?.ok ===
false
){
window.alert(
result.message ||
"Не удалось отменить ордер"
);
return;
}

window.dispatchEvent(
new CustomEvent(
"trade-book-refresh"
)
);

}
);
}
);
badges.appendChild(
badge
);
}

}

function paint(){

raf =
0;

if(
chartEl.lastElementChild !==
badges
){
chartEl.append(
canvas,
badges
);
}

const w =
chartEl.clientWidth;
const h =
chartEl.clientHeight;
const dpr =
window.devicePixelRatio ||
1;
const bw =
Math.max(
1,
Math.round(
w *
dpr
)
);
const bh =
Math.max(
1,
Math.round(
h *
dpr
)
);

if(
canvas.width !==
bw ||
canvas.height !==
bh
){
canvas.width =
bw;
canvas.height =
bh;
}
canvas.style.width =
"100%";
canvas.style.height =
"100%";
ctx.setTransform(
dpr,
0,
0,
dpr,
0,
0
);
ctx.clearRect(
0,
0,
w,
h
);

const sym =
shownSymbol;

if(
!sym ||
w <
2
){
badges.replaceChildren();
return;
}

ctx.lineWidth =
1;

const line =
(
price,
color,
dash
)=>{

const y =
series.priceToCoordinate(
Number(
price
)
);

if(
!Number.isFinite(
y
) ||
y <
0 ||
y >
h
){
return;
}

ctx.strokeStyle =
color;
ctx.setLineDash(
dash ||
[]
);
ctx.beginPath();
ctx.moveTo(
0,
Math.round(
y
) +
0.5
);
ctx.lineTo(
w,
Math.round(
y
) +
0.5
);
ctx.stroke();
ctx.setLineDash(
[]
);

};

for(
const pos of
listCachedPositionsForSymbol(
sym
)
){

const buy =
isBuySide(
pos?.side
);

line(
pos?.avgPrice,
buy
? "rgba(38,166,154,0.95)"
: "rgba(239,83,80,0.95)"
);
line(
stopPriceOf(
pos,
"sl"
),
"rgba(239,83,80,0.55)"
);
line(
stopPriceOf(
pos,
"tp"
),
"rgba(38,166,154,0.55)"
);

}

for(
const order of
listCachedOpenOrders(
sym
)
){

const long =
order?.badgeSide ===
"long" ||
isBuySide(
order?.side
);

line(
orderPriceOf(
order
),
long
? "#22c55e"
: "#ef4444",
order?.orderKind ===
"stop"
? [
4,
4
]
: null
);

}

renderBadges(
sym
);

}

function stopDragListeners(){

document.removeEventListener(
"pointermove",
onDragMove
);
document.removeEventListener(
"pointerup",
onDragUp
);
document.removeEventListener(
"pointercancel",
onDragUp
);

}

function onDragMove(
e
){

if(
!drag ||
e.pointerId !==
drag.pointerId
){
return;
}

const price =
clientYToPrice(
e.clientY
);

if(
price ==
null
){
return;
}

drag.previewPrice =
price;
drag.moved =
true;

if(
drag.kind
){
const err =
validateStopPrice(
drag.kind,
drag.pos?.side,
price,
Number(
getMarkPrice?.()
) ||
0
);
drag.badge?.classList.toggle(
"is-invalid",
!!err
);
}

schedule();

}

async function onDragUp(
e
){

if(
!drag ||
e.pointerId !==
drag.pointerId
){
return;
}

const saved =
drag;
drag =
null;
stopDragListeners();
saved.badge?.classList.remove(
"is-dragging",
"is-invalid"
);

if(
!saved.moved
){
schedule();
return;
}

const api =
tradingApi();

if(
saved.order
){
saved.order.price =
saved.previewPrice;
schedule();
const result =
await api?.amendOrder?.(
{
symbol:
saved.order.symbol ||
shownSymbol,
orderId:
saved.order.orderId,
price:
saved.previewPrice,
orderKind:
saved.order.orderKind,
qty:
saved.order.qty,
quantity:
saved.order.qty
}
);

if(
result?.ok ===
false
){
saved.order.price =
saved.startPrice;
schedule();
window.alert(
result.message ||
"Не удалось изменить цену"
);
}

window.dispatchEvent(
new CustomEvent(
"trade-book-refresh"
)
);
return;
}

const err =
validateStopPrice(
saved.kind,
saved.pos?.side,
saved.previewPrice,
Number(
getMarkPrice?.()
) ||
0
);

if(
err
){
window.alert(
err
);
schedule();
return;
}

if(
saved.kind ===
"sl"
){
saved.pos.stopLoss =
saved.previewPrice;
}else{
saved.pos.takeProfit =
saved.previewPrice;
}

schedule();

const result =
await api?.setPositionStop?.(
saved.pos?.symbol ||
shownSymbol,
saved.kind,
saved.previewPrice,
{
side:
saved.pos?.side,
positionSide:
saved.pos?.positionSide,
position:
saved.pos
}
);

if(
result?.ok ===
false
){

if(
saved.kind ===
"sl"
){
saved.pos.stopLoss =
saved.startPrice;
}else{
saved.pos.takeProfit =
saved.startPrice;
}

window.alert(
result.message ||
"Не удалось обновить"
);
schedule();
return;
}

window.dispatchEvent(
new CustomEvent(
"trade-open-positions-changed"
)
);

}

function onBadgePointerDown(
e
){

if(
e.button !==
0 ||
drag
){
return;
}

const stopBadge =
e.target?.closest?.(
".trade-pos-badge--sl, .trade-pos-badge--tp"
);
const orderBadge =
stopBadge
? null
: e.target?.closest?.(
".trade-order-badge"
);

if(
!stopBadge &&
!orderBadge
){
return;
}

if(
e.target.closest(
"button"
)
){
e.stopPropagation();
return;
}

e.preventDefault();
e.stopPropagation();

const price =
clientYToPrice(
e.clientY
);

if(
stopBadge
){
const pos =
badgePos.get(
stopBadge
);
const kind =
stopBadge.dataset.kind;

if(
!pos ||
(
kind !==
"sl" &&
kind !==
"tp"
)
){
return;
}

const startPrice =
stopPriceOf(
pos,
kind
);

drag =
{
kind,
pos,
pointerId:
e.pointerId,
startPrice,
previewPrice:
price ||
startPrice,
moved:
false,
badge:
stopBadge
};
}else{
const order =
listCachedOpenOrders(
shownSymbol
).find(
row=>
String(
row?.orderId ||
""
) ===
orderBadge.dataset.orderId
);

if(
!order
){
return;
}

const startPrice =
orderPriceOf(
order
);

drag =
{
order,
orderId:
order.orderId,
pointerId:
e.pointerId,
startPrice,
previewPrice:
price ||
startPrice,
moved:
false,
badge:
orderBadge
};
}

drag.badge.classList.add(
"is-dragging"
);

try{
drag.badge.setPointerCapture(
e.pointerId
);
}catch{
/* ignore */
}

document.addEventListener(
"pointermove",
onDragMove
);
document.addEventListener(
"pointerup",
onDragUp
);
document.addEventListener(
"pointercancel",
onDragUp
);

}

function arm(
symbol
){

pendingSymbol =
normSymbol(
symbol
);

}

function onAfterDraw(){

if(
pendingSymbol
){
shownSymbol =
pendingSymbol;
pendingSymbol =
"";
}

paint();

}

function schedule(){

if(
raf
){
return;
}

raf =
requestAnimationFrame(
paint
);

}

window.addEventListener(
"trade-open-positions-changed",
schedule
);
window.addEventListener(
"trade-orders-refresh",
schedule
);
window.addEventListener(
"trade-book-refresh",
schedule
);
window.addEventListener(
"trade-cached-orders",
schedule
);
badges.addEventListener(
"pointerdown",
onBadgePointerDown
);

try{
viewChart?.subscribeAfterDraw?.(
onAfterDraw
);
}catch{
/* ignore */
}

try{
viewChart?.timeScale?.()?.subscribeVisibleLogicalRangeChange?.(
schedule
);
}catch{
/* ignore */
}

try{
viewChart?.priceScale?.(
"right"
)?.subscribeVisibleLogicalRangeChange?.(
schedule
);
}catch{
/* ignore */
}

const resizeObserver =
new ResizeObserver(
schedule
);
resizeObserver.observe(
chartEl
);
chartEl.addEventListener(
"wheel",
schedule,
{
passive:
true
}
);
chartEl.addEventListener(
"pointermove",
schedule
);
chartEl.addEventListener(
"pointerup",
schedule
);

schedule();

function dispose(){

if(
raf
){
cancelAnimationFrame(
raf
);
}

window.removeEventListener(
"trade-open-positions-changed",
schedule
);
window.removeEventListener(
"trade-orders-refresh",
schedule
);
window.removeEventListener(
"trade-book-refresh",
schedule
);
window.removeEventListener(
"trade-cached-orders",
schedule
);
badges.removeEventListener(
"pointerdown",
onBadgePointerDown
);
stopDragListeners();
drag =
null;
resizeObserver.disconnect();
try{
viewChart?.unsubscribeAfterDraw?.(
onAfterDraw
);
}catch{
/* ignore */
}
chartEl.removeEventListener(
"wheel",
schedule
);
chartEl.removeEventListener(
"pointermove",
schedule
);
chartEl.removeEventListener(
"pointerup",
schedule
);
canvas.remove();
badges.remove();

}

dispose.arm =
arm;

return dispose;

}
