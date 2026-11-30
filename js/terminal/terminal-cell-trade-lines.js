/**
 * Линии позиции и отложенных заявок на дополнительной ячейке.
 * Читает общий кэш счёта, свой поток не открывает.
 */
import {
listCachedPositionsForSymbol
} from "../trade-positions-cache.js?v=839e6232";

import {
listCachedOpenOrders
} from "../trade-chart-orders.js?v=17be2775";

import {
formatTradePnl,
formatTradeUsdt
} from "../trade-format.js?v=9ffb302f";

import {
maskTradeDisplay
} from "../trade-pnl-privacy.js?v=abe7bf95";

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
getSymbol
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

function renderBadges(
symbol
){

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
!(
Number(
price
) >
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
badge.style.left =
"8px";
badge.style.top =
`${y}px`;
badge.innerHTML =
`<span class="seg seg-tag">${tag}</span><span class="seg seg-amt">${pnlText(stopPnl(pos?.side, entry, price, pos?.size))}</span><button type="button" class="seg seg-close" title="Убрать" aria-label="Убрать ${tag}">×</button>`;
badge.querySelector(
"button"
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
badges.appendChild(
badge
);
}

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
color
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
pos?.stopLoss,
"rgba(239,83,80,0.55)"
);
line(
pos?.takeProfit,
"rgba(38,166,154,0.55)"
);

}

for(
const order of
listCachedOpenOrders(
sym
)
){

line(
order?.price,
"rgba(250,204,21,0.85)"
);

}

renderBadges(
sym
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
