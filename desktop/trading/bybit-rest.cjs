/**
 * Bybit REST v5 — signed requests from main process only.
 */
const {
qtyFromVolumeUsdt
} =
require(
"./bybit-qty.cjs"
);
const {
EXEC_HISTORY_MAX_LOOKBACK_MS,
matchTradeExecutions
} =
require(
"./bybit-diary-match.cjs"
);
const {
getCredentials
} =
require(
"./credentials.cjs"
);
const {
privateGet,
privatePost,
publicMarketGet,
apiBases,
fetchWithTimeout,
parseBybitBody
} =
require(
"./bybit-rest-http.cjs"
);

const {
stripSymbolSuffix,
displayTicker
} =
require(
"./bybit-rest-symbol.cjs"
);
const {
getClosedPnlHistory,
getTradeDiaryDetail,
getSymbolExecutionHistory,
inferOpenTimeMs,
mapClosedPnlRow
} =
require(
"./bybit-rest-history.cjs"
);

function pickUsdtBalance(
payload
){

const list =
payload?.result?.list;

if(
!Array.isArray(
list
) ||
!list.length
){
return null;
}

const coins =
list[
0
]?.coin;

if(
!Array.isArray(
coins
)
){
return null;
}

const usdt =
coins.find(
row=>
row.coin ===
"USDT"
);

if(
!usdt
){
return null;
}

const value =
usdt.equity ??
usdt.walletBalance ??
usdt.availableToWithdraw ??
"0";

return String(
value
);

}

async function getWalletBalance(){

const result =
await privateGet(
"/v5/account/wallet-balance",
{
accountType:
"UNIFIED"
}
);

if(
!result.ok
){
return result;
}

const usdt =
pickUsdtBalance(
result.data
);

return {
ok:
true,
usdt:
usdt ??
"0"
};

}

function mapPositionRow(
row
){

const size =
Number(
row?.size
);

if(
!Number.isFinite(
size
) ||
size ===
0
){
return null;
}

const pnl =
Number(
row?.unrealisedPnl
);
const volume =
Number(
row?.positionValue
);

const volumeUsdt =
Number.isFinite(
volume
) &&
volume >
0
? volume
: Math.abs(
size *
Number(
row?.markPrice ||
row?.avgPrice ||
0
)
);

return {
symbol:
row.symbol,
ticker:
displayTicker(
row.symbol
),
pnl:
Number.isFinite(
pnl
)
? pnl
: 0,
volumeUsdt:
Number.isFinite(
volumeUsdt
)
? volumeUsdt
: 0,
side:
row.side ||
"",
size:
String(
row.size
),
avgPrice:
Number(
row?.avgPrice ||
row?.entryPrice
) ||
0,
markPrice:
Number(
row?.markPrice
) ||
0,
liqPrice:
Number(
row?.liqPrice
) ||
0,
leverage:
String(
row?.leverage ||
""
).trim(),
tradeMode:
Number(
row?.tradeMode ??
0
),
marginMode:
Number(
row?.tradeMode ??
0
) ===
1
? "isolated"
: "cross",
stopLoss:
Number(
row?.stopLoss
) ||
0,
takeProfit:
Number(
row?.takeProfit
) ||
0,
positionIdx:
row.positionIdx ??
0
};

}

async function fetchPositionListRaw(){

const result =
await privateGet(
"/v5/position/list",
{
category:
"linear",
settleCoin:
"USDT",
limit:
"200"
}
);

if(
!result.ok
){
return result;
}

const list =
result.data?.result?.list;

return {
ok:
true,
list:
Array.isArray(
list
)
? list
: []
};

}

async function getPositions(){

const result =
await fetchPositionListRaw();

if(
!result.ok
){
return result;
}

const list =
result.list;

const positions =
Array.isArray(
list
)
? list.map(
mapPositionRow
).filter(
Boolean
)
: [];

return {
ok:
true,
positions
};

}

function isPositionTpslOrderRow(
row
){

const orderFilter =
String(
row?.orderFilter ||
""
).trim();
const stopOrderType =
String(
row?.stopOrderType ||
""
).trim();

return orderFilter ===
"tpslOrder" ||
stopOrderType ===
"TakeProfit" ||
stopOrderType ===
"StopLoss" ||
stopOrderType ===
"TrailingStop";

}

function mapOrderRow(
row
){

const status =
String(
row?.orderStatus ||
""
);

if(
![
"New",
"PartiallyFilled",
"Untriggered",
"Triggered"
].includes(
status
)
){
return null;
}

const side =
String(
row?.side ||
""
);

if(
side !==
"Buy" &&
side !==
"Sell"
){
return null;
}

const orderType =
String(
row?.orderType ||
""
);

const triggerRaw =
row?.triggerPrice;
const triggerPrice =
Number(
triggerRaw
);
const hasTrigger =
Number.isFinite(
triggerPrice
) &&
triggerPrice >
0;

const limitPrice =
Number(
row?.price
);

const isReduceOnly =
row?.reduceOnly ===
true ||
row?.reduceOnly ===
"true";

const orderFilter =
String(
row?.orderFilter ||
""
).trim();
const stopOrderType =
String(
row?.stopOrderType ||
""
).trim();

if(
isReduceOnly &&
(
orderFilter ===
"tpslOrder" ||
stopOrderType ===
"TakeProfit" ||
stopOrderType ===
"StopLoss" ||
stopOrderType ===
"TrailingStop"
)
){
return null;
}

let label =
"";
let orderKind =
"";

if(
hasTrigger &&
orderType ===
"Market"
){
label =
side ===
"Buy"
? "Buy Stop"
: "Sell Stop";
orderKind =
"stop";
}else if(
orderType ===
"Limit" &&
Number.isFinite(
limitPrice
) &&
limitPrice >
0
){
label =
side ===
"Buy"
? "Buy Limit"
: "Sell Limit";
orderKind =
"limit";
}else{
return null;
}

const shortLabel =
orderKind ===
"stop"
? (
side ===
"Buy"
? "BST"
: "SST"
)
: (
side ===
"Buy"
? "BLT"
: "SLT"
);

const displayPrice =
orderKind ===
"stop"
? triggerPrice
: limitPrice;

const qty =
Number(
row?.qty
);
const created =
Number(
row?.createdTime
);

const volumeUsdt =
Number.isFinite(
qty
) &&
Number.isFinite(
displayPrice
)
? qty *
displayPrice
: 0;

return {
orderId:
row.orderId,
symbol:
row.symbol,
ticker:
displayTicker(
row.symbol
),
price:
displayPrice,
side,
label,
shortLabel,
orderKind,
badgeSide:
side ===
"Buy"
? "long"
: "short",
reduceOnly:
isReduceOnly,
qty:
Number.isFinite(
qty
)
? qty
: 0,
volumeUsdt,
orderType,
createdAt:
Number.isFinite(
created
)
? created
: null
};

}

const instrumentRulesCache =
new Map();

const INSTRUMENT_CACHE_MS =
3600000;

function decimalsFromStep(
stepStr
){

const s =
String(
stepStr ||
""
);

const dot =
s.indexOf(
"."
);

return dot ===
-1
? 0
: s.length -
dot -
1;

}

function formatQtyValue(
qty,
decimals
){

return Number(
qty
).toFixed(
Math.max(
0,
decimals
)
);

}

function minimumOrderUsdt(
price,
rules
){

const p =
Number(
price
);
const step =
Number(
rules?.qtyStep
);
const minQty =
Number(
rules?.minOrderQty
);
let qty =
Number.isFinite(
minQty
) &&
minQty >
0
? minQty
: step;
const minNotional =
Number(
rules?.minNotionalValue
);

if(
!(
p >
0
) ||
!(
qty >
0
)
){
return 0;
}

if(
Number.isFinite(
minNotional
) &&
minNotional >
0 &&
qty *
p <
minNotional &&
step >
0
){
qty =
Math.ceil(
(
minNotional /
p
) /
step -
1e-12
) *
step;
}

return qty *
p;

}

function volumeTooSmallMessage(
symbol,
price,
rules
){

const minUsdt =
minimumOrderUsdt(
price,
rules
);

if(
minUsdt >
0
){
return `Минимальный объём для ${symbol} сейчас ${minUsdt.toFixed(2)} USDT`;
}

return "Объём меньше минимального для этой монеты";

}


async function getInstrumentRules(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);
const cached =
instrumentRulesCache.get(
sym
);

if(
cached &&
Date.now() -
cached.at <
INSTRUMENT_CACHE_MS
){
return cached.rules;
}

const result =
await publicMarketGet(
"/v5/market/instruments-info",
{
category:
"linear",
symbol:
sym
}
);

let rules =
{
qtyStep:
"0.001",
minOrderQty:
"0.001",
maxLeverage:
"100",
minLeverage:
"1",
tickSize:
null
};

if(
result.ok
){
const row =
result.data?.result?.list?.[
0
];
const lot =
row?.lotSizeFilter;
const priceFilter =
row?.priceFilter;

if(
lot
){
rules =
{
qtyStep:
lot.qtyStep ||
"0.001",
minOrderQty:
lot.minOrderQty ||
lot.qtyStep ||
"0.001",
minNotionalValue:
lot.minNotionalValue ||
null,
maxOrderQty:
lot.maxOrderQty,
maxLeverage:
rules.maxLeverage,
minLeverage:
rules.minLeverage,
tickSize:
priceFilter?.tickSize ||
null
};
}

if(
priceFilter?.tickSize
){
rules.tickSize =
priceFilter.tickSize;
}

const lev =
row?.leverageFilter;

if(
lev
){
rules.maxLeverage =
lev.maxLeverage ||
rules.maxLeverage;
rules.minLeverage =
lev.minLeverage ||
rules.minLeverage;
}
}

instrumentRulesCache.set(
sym,
{
rules,
at:
Date.now()
}
);

return rules;

}

/*
 * Bybit проверяет triggerDirection по MarkPrice.
 * Пустой клиентский mark нельзя подменять ценой триггера:
 * сравнение «триггер > сам триггер» всегда ложно, и стоп
 * уходит как Falling.
 */
function referenceStopMark(
value,
triggerPrice
){

const mark =
Number(
value
);
const trigger =
Number(
triggerPrice
);

if(
!Number.isFinite(
mark
) ||
!(
mark >
0
) ||
mark ===
trigger
){
return null;
}

return mark;

}

async function readBybitMarkPrice(
symbol
){

try{

const ticker =
await getTickerPrices(
symbol
);
const mark =
Number(
ticker?.mark
);

if(
Number.isFinite(
mark
) &&
mark >
0
){
return mark;
}

}catch{

/* тикер необязателен: ниже есть запасной mark */

}

return null;

}

async function resolveStopTrigger(
symbol,
price,
clientMark,
tickSize
){

const exchangeMark =
await readBybitMarkPrice(
symbol
);
const client =
referenceStopMark(
clientMark,
price
);
const mark =
exchangeMark !=
null
? exchangeMark
: client;

if(
mark ==
null
){
return {
ok:
false,
message:
"Не удалось определить направление стопа"
};
}

const priceStr =
formatPriceToTick(
price,
tickSize,
mark
);
const trigger =
Number(
priceStr
);

if(
!Number.isFinite(
trigger
) ||
!(
trigger >
0
)
){
return {
ok:
false,
message:
"Invalid price"
};
}

const tick =
Number(
tickSize
);
const slop =
Number.isFinite(
tick
) &&
tick >
0
? tick /
2
: 0;

if(
Math.abs(
trigger -
mark
) <=
slop
){
return {
ok:
false,
message:
"Цена стопа совпадает с марк-ценой"
};
}

return {
ok:
true,
priceStr,
triggerDirection:
trigger >
mark
? 1
: 2
};

}

async function placeTradeOrder(
payload
){

const sym =
stripSymbolSuffix(
payload?.symbol
);
const kind =
String(
payload?.kind ||
""
).toLowerCase();
const price =
Number(
payload?.price
);
const volumeUsdt =
Number(
payload?.volumeUsdt
);
const markPrice =
Number(
payload?.markPrice
);

if(
!sym
){
return {
ok:
false,
message:
"Symbol required"
};
}

if(
!Number.isFinite(
price
) ||
price <=
0
){
return {
ok:
false,
message:
"Invalid price"
};
}

if(
!Number.isFinite(
volumeUsdt
) ||
volumeUsdt <=
0
){
return {
ok:
false,
message:
"Invalid volume"
};
}

const rules =
await getInstrumentRules(
sym
);
const qtyStr =
qtyFromVolumeUsdt(
volumeUsdt,
price,
rules
);

if(
!qtyStr ||
Number(
qtyStr
) <=
0
){
return {
ok:
false,
message:
volumeTooSmallMessage(
sym,
price,
rules
)
};
}

const stopKind =
kind ===
"buy-stop" ||
kind ===
"sell-stop";
let priceStr;
let triggerDirection;

if(
stopKind
){

const resolved =
await resolveStopTrigger(
sym,
price,
markPrice,
rules?.tickSize
);

if(
resolved.ok ===
false
){
return resolved;
}

priceStr =
resolved.priceStr;
triggerDirection =
resolved.triggerDirection;

}else{

priceStr =
formatPriceToTick(
price,
rules?.tickSize,
markPrice ||
price
);

}

const body =
{
category:
"linear",
symbol:
sym,
qty:
qtyStr,
timeInForce:
"GTC"
};

switch(
kind
){

case "sell-limit":
body.side =
"Sell";
body.orderType =
"Limit";
body.price =
priceStr;
break;

case "buy-limit":
body.side =
"Buy";
body.orderType =
"Limit";
body.price =
priceStr;
break;

case "buy-stop":
body.side =
"Buy";
body.orderType =
"Market";
body.triggerPrice =
priceStr;
body.triggerDirection =
triggerDirection;
body.triggerBy =
"MarkPrice";
break;

case "sell-stop":
body.side =
"Sell";
body.orderType =
"Market";
body.triggerPrice =
priceStr;
body.triggerDirection =
triggerDirection;
body.triggerBy =
"MarkPrice";
break;

default:
return {
ok:
false,
message:
"Unknown order kind"
};

}

const posResult =
await getPosition(
sym
);
const openPos =
posResult?.ok
? posResult.position
: null;
const openSize =
Number(
openPos?.size
);
const posSide =
String(
openPos?.side ||
""
);

if(
Number.isFinite(
openSize
) &&
openSize >
0 &&
posSide
){
const orderSide =
kind.startsWith(
"sell"
)
? "Sell"
: "Buy";
const closesPosition =
(
posSide ===
"Buy" &&
orderSide ===
"Sell"
) ||
(
posSide ===
"Sell" &&
orderSide ===
"Buy"
);

if(
closesPosition
){
body.reduceOnly =
true;
}
}

if(
payload?.forceReduceOnly ===
true
){
body.reduceOnly =
true;
}

if(
body.reduceOnly ===
true &&
body.triggerPrice
){
body.closeOnTrigger =
true;
}

return privatePost(
"/v5/order/create",
body
);

}

async function cancelTradeOrder(
symbol,
orderId
){

const sym =
stripSymbolSuffix(
symbol
);
const id =
String(
orderId ||
""
).trim();

if(
!sym ||
!id
){
return {
ok:
false,
message:
"Symbol and orderId required"
};
}

return privatePost(
"/v5/order/cancel",
{
category:
"linear",
symbol:
sym,
orderId:
id
}
);

}

async function amendTradeOrder(
payload
){

const sym =
stripSymbolSuffix(
payload?.symbol
);
const orderId =
String(
payload?.orderId ||
""
).trim();
const price =
Number(
payload?.price
);
const orderKind =
String(
payload?.orderKind ||
""
);
const markPrice =
Number(
payload?.markPrice
);

if(
!sym ||
!orderId
){
return {
ok:
false,
message:
"Symbol and orderId required"
};
}

if(
!Number.isFinite(
price
) ||
price <=
0
){
return {
ok:
false,
message:
"Invalid price"
};
}

const rules =
await getInstrumentRules(
sym
);
const priceStr =
formatPriceToTick(
price,
rules?.tickSize,
markPrice ||
price
);

const body =
{
category:
"linear",
symbol:
sym,
orderId
};

if(
orderKind ===
"stop"
){

const resolved =
await resolveStopTrigger(
sym,
price,
markPrice,
rules?.tickSize
);

if(
resolved.ok ===
false
){
return {
ok:
false,
message:
resolved.message
};
}

body.triggerPrice =
resolved.priceStr;
body.triggerDirection =
resolved.triggerDirection;

}else{
body.price =
priceStr;
}

return privatePost(
"/v5/order/amend",
body
);

}

function orderKindFromMappedRow(
mapped
){

const side =
String(
mapped?.side ||
""
);
const orderKind =
String(
mapped?.orderKind ||
""
);

if(
orderKind ===
"stop"
){
return side ===
"Buy"
? "buy-stop"
: "sell-stop";
}

if(
orderKind ===
"limit"
){
return side ===
"Buy"
? "buy-limit"
: "sell-limit";
}

return "";

}

async function reconcileOrdersOnPositionOpen(
symbol,
positionSide
){

const sym =
stripSymbolSuffix(
symbol
);
const posSide =
String(
positionSide ||
""
).trim();

if(
!sym ||
(
posSide !==
"Buy" &&
posSide !==
"Sell"
)
){
return {
ok:
false,
message:
"Symbol and position side required"
};
}

const openingSide =
posSide;
const closingSide =
posSide ===
"Buy"
? "Sell"
: "Buy";

const ordersResult =
await privateGet(
"/v5/order/realtime",
{
category:
"linear",
symbol:
sym,
openOnly:
"0",
limit:
"50"
}
);

if(
!ordersResult.ok
){
return ordersResult;
}

const list =
ordersResult.data?.result?.list;
const rows =
Array.isArray(
list
)
? list
: [];

const posResult =
await getPosition(
sym
);
const markPrice =
Number(
posResult?.position?.markPrice
) ||
0;

const canceledOrderIds =
[];
const stats =
{
canceled:
0,
converted:
0,
skipped:
0,
errors:
[]
};

for(
const row of rows
){

if(
isPositionTpslOrderRow(
row
)
){
stats.skipped++;
continue;
}

const mapped =
mapOrderRow(
row
);

if(
!mapped
){
stats.skipped++;
continue;
}

const side =
String(
row?.side ||
""
);
const isReduceOnly =
row?.reduceOnly ===
true ||
row?.reduceOnly ===
"true";
const orderId =
String(
row?.orderId ||
""
).trim();

if(
!orderId
){
stats.skipped++;
continue;
}

/* Same-side triggers stay on the chart — only opposite side → RO. */
if(
side ===
openingSide
){
stats.skipped++;
continue;
}

if(
side !==
closingSide
){
stats.skipped++;
continue;
}

if(
isReduceOnly
){
stats.skipped++;
continue;
}

const cancelResult =
await cancelTradeOrder(
sym,
orderId
);

if(
cancelResult?.ok ===
false
){
stats.errors.push(
{
orderId,
action:
"cancel-for-ro",
message:
cancelResult.message ||
"cancel failed"
}
);
continue;
}

canceledOrderIds.push(
orderId
);

const kind =
orderKindFromMappedRow(
mapped
);

if(
!kind
){
stats.errors.push(
{
orderId,
action:
"replace-ro",
message:
"Unknown order kind"
}
);
continue;
}

const refMark =
markPrice >
0
? markPrice
: mapped.price;
const volumeUsdt =
Number(
mapped.volumeUsdt
) ||
(
Number(
mapped.qty
) *
Number(
mapped.price
)
);

if(
!Number.isFinite(
volumeUsdt
) ||
volumeUsdt <=
0
){
stats.errors.push(
{
orderId,
action:
"replace-ro",
message:
"Invalid order volume"
}
);
continue;
}

const placeResult =
await placeTradeOrder(
{
symbol:
sym,
kind,
price:
mapped.price,
volumeUsdt,
markPrice:
refMark,
forceReduceOnly:
true
}
);

if(
placeResult?.ok ===
false
){
stats.errors.push(
{
orderId,
action:
"replace-ro",
message:
placeResult.message ||
"replace failed"
}
);
continue;
}

stats.converted++;

}

return {
ok:
true,
symbol:
sym,
positionSide:
posSide,
canceledOrderIds,
...stats
};

}

async function reconcileOrdersOnPositionClose(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);

if(
!sym
){
return {
ok:
false,
message:
"Symbol required"
};
}

const ordersResult =
await privateGet(
"/v5/order/realtime",
{
category:
"linear",
symbol:
sym,
openOnly:
"0",
limit:
"50"
}
);

if(
!ordersResult.ok
){
return ordersResult;
}

const list =
ordersResult.data?.result?.list;
const rows =
Array.isArray(
list
)
? list
: [];

const canceledOrderIds =
[];
const stats =
{
canceled:
0,
skipped:
0,
errors:
[]
};

for(
const row of rows
){

if(
isPositionTpslOrderRow(
row
)
){
stats.skipped++;
continue;
}

const isReduceOnly =
row?.reduceOnly ===
true ||
row?.reduceOnly ===
"true";

if(
!isReduceOnly
){
stats.skipped++;
continue;
}

const orderId =
String(
row?.orderId ||
""
).trim();

if(
!orderId
){
stats.skipped++;
continue;
}

const cancelResult =
await cancelTradeOrder(
sym,
orderId
);

if(
cancelResult?.ok ===
false
){
stats.errors.push(
{
orderId,
action:
"cancel-ro",
message:
cancelResult.message ||
"cancel failed"
}
);
continue;
}

canceledOrderIds.push(
orderId
);
stats.canceled++;

}

return {
ok:
true,
symbol:
sym,
canceledOrderIds,
...stats
};

}

async function getOpenOrders(){

const result =
await privateGet(
"/v5/order/realtime",
{
category:
"linear",
settleCoin:
"USDT",
openOnly:
"0",
limit:
"50"
}
);

if(
!result.ok
){
return result;
}

const list =
result.data?.result?.list;

const orders =
Array.isArray(
list
)
? list.map(
mapOrderRow
).filter(
Boolean
)
: [];

orders.sort(
(
a,
b
)=>
(
b.createdAt ||
0
) -
(
a.createdAt ||
0
)
);

return {
ok:
true,
orders
};

}


async function closePositionAtMarket(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);

const posResult =
await privateGet(
"/v5/position/list",
{
category:
"linear",
symbol:
sym
}
);

if(
!posResult.ok
){
return posResult;
}

const list =
posResult.data?.result?.list;
const pos =
Array.isArray(
list
)
? list.find(
row=>
Number(
row?.size
) >
0
)
: null;

if(
!pos
){
return {
ok:
false,
message:
"Нет открытой позиции"
};
}

const side =
pos.side ===
"Buy"
? "Sell"
: "Buy";

return privatePost(
"/v5/order/create",
{
category:
"linear",
symbol:
sym,
side,
orderType:
"Market",
qty:
String(
pos.size
),
reduceOnly:
true,
positionIdx:
pos.positionIdx ??
0
}
);

}

async function getPosition(
symbol,
options =
{}
){

const sym =
stripSymbolSuffix(
symbol
);
const sideHint =
String(
options.side ||
options.positionSide ||
""
).trim();
const wantBuy =
sideHint ===
"Buy" ||
sideHint.toUpperCase() ===
"LONG";
const wantSell =
sideHint ===
"Sell" ||
sideHint.toUpperCase() ===
"SHORT";

const result =
await privateGet(
"/v5/position/list",
{
category:
"linear",
symbol:
sym
}
);

if(
!result.ok
){
return result;
}

const list =
result.data?.result?.list;
const row =
Array.isArray(
list
)
? list.find(
item=>{

if(
!(
Number(
item?.size
) >
0
)
){
return false;
}

if(
!wantBuy &&
!wantSell
){
return true;
}

const itemSide =
String(
item?.side ||
""
).trim();

if(
wantBuy
){
return itemSide ===
"Buy";
}

return itemSide ===
"Sell";

}
)
: null;

return {
ok:
true,
position:
row
? mapPositionRow(
row
)
: null
};

}

async function cancelPositionStop(
symbol,
target
){

const sym =
stripSymbolSuffix(
symbol
);
const posResult =
await getPosition(
sym
);

if(
!posResult.ok
){
return posResult;
}

if(
!posResult.position
){
return {
ok:
false,
message:
"Нет открытой позиции"
};
}

const body =
{
category:
"linear",
symbol:
sym,
positionIdx:
posResult.position.positionIdx ??
0,
tpslMode:
"Full"
};

if(
target ===
"sl" ||
target ===
"both"
){
body.stopLoss =
"0";
}

if(
target ===
"tp" ||
target ===
"both"
){
body.takeProfit =
"0";
}

return privatePost(
"/v5/position/trading-stop",
body
);

}

function formatTradingStopPrice(
price,
refPrice
){

const n =
Number(
price
);

if(
!Number.isFinite(
n
) ||
n <=
0
){
return null;
}

const ref =
Number(
refPrice
);
let decimals =
4;

if(
Number.isFinite(
ref
)
){
const parts =
String(
ref
).split(
"."
);

if(
parts[1]
){
decimals =
Math.min(
Math.max(
parts[1].length,
2
),
8
);
}
}

return n.toFixed(
decimals
);

}

function formatPriceToTick(
price,
tickSize,
refPrice
){

const n =
Number(
price
);

if(
!Number.isFinite(
n
) ||
n <=
0
){
return null;
}

const tick =
Number(
tickSize
);

if(
!Number.isFinite(
tick
) ||
tick <=
0
){
return formatTradingStopPrice(
n,
refPrice ||
n
);
}

const snapped =
Math.round(
n /
tick
) *
tick;

if(
!(
snapped >
0
)
){
return null;
}

return snapped.toFixed(
decimalsFromStep(
String(
tickSize
)
)
);

}

async function setPositionStop(
symbol,
target,
price
){

const sym =
stripSymbolSuffix(
symbol
);
const posResult =
await getPosition(
sym
);

if(
!posResult.ok
){
return posResult;
}

if(
!posResult.position
){
return {
ok:
false,
message:
"Нет открытой позиции"
};
}

const pos =
posResult.position;
const rules =
await getInstrumentRules(
sym
);
const priceStr =
formatPriceToTick(
price,
rules?.tickSize,
pos.avgPrice
);

if(
!priceStr
){
return {
ok:
false,
message:
"Некорректная цена"
};
}

const body =
{
category:
"linear",
symbol:
sym,
positionIdx:
pos.positionIdx ??
0,
tpslMode:
"Full"
};

const existingSl =
Number(
pos.stopLoss
) ||
0;
const existingTp =
Number(
pos.takeProfit
) ||
0;

if(
target ===
"sl"
){
body.stopLoss =
priceStr;

if(
existingTp >
0
){
body.takeProfit =
formatPriceToTick(
existingTp,
rules?.tickSize,
pos.avgPrice
);
}
}else if(
target ===
"tp"
){
body.takeProfit =
priceStr;

if(
existingSl >
0
){
body.stopLoss =
formatPriceToTick(
existingSl,
rules?.tickSize,
pos.avgPrice
);
}
}else{
return {
ok:
false,
message:
"Unknown stop target"
};
}

return privatePost(
"/v5/position/trading-stop",
body
);

}

function sleep(
ms
){

return new Promise(
resolve=>{
setTimeout(
resolve,
ms
);
}
);

}

async function measurePublicPing(
testnet
){

const start =
Date.now();

for(
const base of apiBases(
testnet
)
){

try{
const response =
await fetchWithTimeout(
`${base}/v5/market/time`,
{
method:
"GET"
}
);
const data =
parseBybitBody(
await response.text()
);

if(
data?.retCode ===
0
){
return {
ok:
true,
ms:
Date.now() -
start
};
}

}catch{
/* try next base */
}

}

return {
ok:
false,
message:
"Public API недоступен"
};

}

async function measureTradingPing(){

const start =
Date.now();
const result =
await privateGet(
"/v5/account/wallet-balance",
{
accountType:
"UNIFIED",
coin:
"USDT"
}
);

if(
!result.ok
){
return {
ok:
false,
message:
result.message ||
"Signed API недоступен"
};
}

return {
ok:
true,
ms:
Date.now() -
start
};

}

async function pingBybit(
options =
{}
){

const creds =
getCredentials();
const testnet =
options.testnet ??
creds?.testnet ??
false;
const publicPing =
await measurePublicPing(
testnet
);
const out =
{
ok:
publicPing.ok,
testnet,
publicMs:
publicPing.ok
? publicPing.ms
: null,
tradingMs:
null,
configured:
!!creds
};

if(
!publicPing.ok
){
out.message =
publicPing.message;
return out;
}

if(
creds?.apiKey &&
creds?.apiSecret
){
const tradingPing =
await measureTradingPing();

if(
tradingPing.ok
){
out.tradingMs =
tradingPing.ms;
}else{
out.tradingWarning =
tradingPing.message;
}

}

return out;

}

async function pingExchange(
options =
{}
){

return pingBybit(
options
);

}

async function getTickerPrices(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);

const result =
await publicMarketGet(
"/v5/market/tickers",
{
category:
"linear",
symbol:
sym
}
);

if(
!result.ok
){
return null;
}

const row =
result.data?.result?.list?.[
0
];

if(
!row
){
return null;
}

return {
bid:
Number(
row.bid1Price ||
row.lastPrice
),
ask:
Number(
row.ask1Price ||
row.lastPrice
),
last:
Number(
row.lastPrice
),
mark:
Number(
row.markPrice
)
};

}

function refPriceFromOpenOptions(
options,
sideNorm
){

const ask =
Number(
options?.ask
);
const bid =
Number(
options?.bid
);
const last =
Number(
options?.last ||
options?.refPrice ||
options?.price
);

if(
sideNorm ===
"Buy" &&
Number.isFinite(
ask
) &&
ask >
0
){
return ask;
}

if(
sideNorm ===
"Sell" &&
Number.isFinite(
bid
) &&
bid >
0
){
return bid;
}

if(
Number.isFinite(
last
) &&
last >
0
){
return last;
}

return NaN;

}

function oppositePositionFromOpenOptions(
options,
oppositeSide
){

if(
options?.noOppositePosition ===
true
){
return {
skip:
true,
position:
null
};
}

const row =
options?.oppositePosition;

if(
!row ||
typeof row !==
"object"
){
return {
skip:
false,
position:
null
};
}

const size =
Math.abs(
Number(
row.size
) ||
0
);

if(
!(
size >
0
)
){
return {
skip:
true,
position:
null
};
}

const side =
String(
row.side ||
oppositeSide
).trim();

if(
side &&
side !==
oppositeSide
){
return {
skip:
false,
position:
null
};
}

return {
skip:
true,
position:{
side:
oppositeSide,
size:
String(
row.size
),
positionIdx:
row.positionIdx ??
0
}
};

}

async function openPositionAtMarket(
symbol,
side,
volumeUsdt,
options =
{}
){

const sym =
stripSymbolSuffix(
symbol
);
const sideNorm =
String(
side ||
""
).trim() ===
"Sell"
? "Sell"
: "Buy";
const vol =
Number(
volumeUsdt
);

if(
!sym
){
return {
ok:
false,
message:
"Symbol required"
};
}

if(
!Number.isFinite(
vol
) ||
vol <=
0
){
return {
ok:
false,
message:
"Invalid volume"
};
}

const hintedPrice =
refPriceFromOpenOptions(
options,
sideNorm
);
const oppositeSide =
sideNorm ===
"Sell"
? "Buy"
: "Sell";
const oppositeHint =
oppositePositionFromOpenOptions(
options,
oppositeSide
);
const tickerPromise =
Number.isFinite(
hintedPrice
) &&
hintedPrice >
0
? Promise.resolve(
null
)
: getTickerPrices(
sym
);
const positionPromise =
oppositeHint.skip
? Promise.resolve(
{
ok:
true,
position:
oppositeHint.position
}
)
: getPosition(
sym,
{
side:
oppositeSide
}
);
const [
ticker,
rules,
livePosResult
] =
await Promise.all(
[
tickerPromise,
getInstrumentRules(
sym
),
positionPromise
]
);
const refPrice =
Number.isFinite(
hintedPrice
) &&
hintedPrice >
0
? hintedPrice
: sideNorm ===
"Buy"
? (
ticker?.ask ||
ticker?.last
)
: (
ticker?.bid ||
ticker?.last
);

if(
!Number.isFinite(
refPrice
) ||
refPrice <=
0
){
return {
ok:
false,
message:
"Price unavailable"
};
}

let qtyStr =
qtyFromVolumeUsdt(
vol,
refPrice,
rules
);

if(
!qtyStr ||
Number(
qtyStr
) <=
0
){
return {
ok:
false,
message:
volumeTooSmallMessage(
sym,
refPrice,
rules
)
};
}

/* Opposite open position → reduce only (cap qty; never flip). */
let reduceOnly =
false;
let positionIdx =
0;
let closedPosition =
null;

if(
livePosResult?.ok ===
false
){
return livePosResult;
}

const livePos =
livePosResult?.position ||
null;
const liveSide =
String(
livePos?.side ||
""
).trim();
const liveSize =
Math.abs(
Number(
livePos?.size
) ||
0
);
const isOpposite =
liveSize >
0 &&
liveSide ===
oppositeSide;

if(
isOpposite
){
closedPosition =
livePos;
const requested =
Number(
qtyStr
);
const decimals =
decimalsFromStep(
rules?.qtyStep
);
const step =
Number(
rules?.qtyStep
);
let capped =
Math.min(
requested,
liveSize
);

if(
Number.isFinite(
step
) &&
step >
0
){
capped =
Math.floor(
(
capped +
1e-12
) /
step
) *
step;
}

if(
!(
capped >
0
)
){
return {
ok:
false,
message:
"Volume too small"
};
}

/* Full close: use exchange size string (same as closePositionAtMarket). */
qtyStr =
capped >=
liveSize -
1e-12
? String(
livePos.size
)
: formatQtyValue(
capped,
decimals
);
reduceOnly =
true;
positionIdx =
livePos.positionIdx ??
0;
}

const orderBody =
{
category:
"linear",
symbol:
sym,
side:
sideNorm,
orderType:
"Market",
qty:
qtyStr,
positionIdx
};

if(
reduceOnly
){
orderBody.reduceOnly =
true;
}

const orderResult =
await privatePost(
"/v5/order/create",
orderBody
);

if(
orderResult?.ok ===
false
){
return orderResult;
}

let position =
null;

for(
let attempt =
0;
attempt <
6;
attempt++
){

if(
attempt >
0
){
await sleep(
attempt ===
1
? 50
: 100
);
}

const posResult =
await getPosition(
sym
);

if(
posResult?.ok &&
posResult.position
){
position =
posResult.position;
break;
}

}

return {
...orderResult,
position,
reduced:
reduceOnly,
closedPosition:
reduceOnly &&
!position
? closedPosition
: undefined
};

}

async function getSymbolPositionSettings(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);

if(
!sym
){
return {
ok:
false,
message:
"Symbol required"
};
}

const [
posResult,
rules
] =
await Promise.all(
[
privateGet(
"/v5/position/list",
{
category:
"linear",
symbol:
sym
}
),
getInstrumentRules(
sym
)
]
);

if(
!posResult.ok
){
return posResult;
}

const row =
posResult.data?.result?.list?.[
0
];
const leverage =
Math.max(
1,
Math.round(
Number(
row?.leverage
) ||
10
)
);
const marginMode =
Number(
row?.tradeMode ??
0
) ===
1
? "isolated"
: "cross";
const maxLeverage =
Math.max(
1,
Math.round(
Number(
rules?.maxLeverage
) ||
100
)
);

return {
ok:
true,
symbol:
sym,
leverage:
Math.min(
leverage,
maxLeverage
),
marginMode,
maxLeverage,
minLeverage:
Math.max(
1,
Math.round(
Number(
rules?.minLeverage
) ||
1
)
)
};

}

async function applySymbolPositionSettings(
symbol,
settings
){

const sym =
stripSymbolSuffix(
symbol
);

if(
!sym
){
return {
ok:
false,
message:
"Symbol required"
};
}

const marginMode =
String(
settings?.marginMode ||
""
).toLowerCase() ===
"isolated"
? "isolated"
: "cross";
const leverage =
Math.max(
1,
Math.round(
Number(
settings?.leverage
)
)
);

if(
!Number.isFinite(
leverage
)
){
return {
ok:
false,
message:
"Invalid leverage"
};
}

const current =
await getSymbolPositionSettings(
sym
);

if(
!current.ok
){
return current;
}

const levStr =
String(
Math.min(
leverage,
current.maxLeverage
)
);
const marginChanged =
current.marginMode !==
marginMode;
const leverageChanged =
String(
current.leverage
) !==
levStr;

if(
!marginChanged &&
!leverageChanged
){
return {
ok:
true
};
}

if(
marginChanged
){

const switchResult =
await privatePost(
"/v5/position/switch-isolated",
{
category:
"linear",
symbol:
sym,
tradeMode:
marginMode ===
"isolated"
? 1
: 0,
buyLeverage:
levStr,
sellLeverage:
levStr
}
);

if(
switchResult.ok
){
return switchResult;
}

if(
!leverageChanged
){
return switchResult;
}

}

return privatePost(
"/v5/position/set-leverage",
{
category:
"linear",
symbol:
sym,
buyLeverage:
levStr,
sellLeverage:
levStr
}
);

}

const spotRulesCache =
new Map();

function spotBaseCoin(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);

if(
!sym.endsWith(
"USDT"
)
){
return "";
}

return sym.slice(
0,
-4
);

}

function floorToStep(
value,
step
){

const amount =
Number(
value
);
const stepSize =
Number(
step
);

if(
!(
amount >
0
)
){
return "";
}

if(
!(
stepSize >
0
)
){
return String(
amount
);
}

const decimals =
(
String(
step
).split(
"."
)[
1
] ||
""
).length;
const floored =
Math.floor(
amount /
stepSize +
1e-8
) *
stepSize;

if(
!(
floored >
0
)
){
return "";
}

return floored.toFixed(
decimals
).replace(
/\.?0+$/,
""
);

}

async function getSpotRules(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);
const cached =
spotRulesCache.get(
sym
);

if(
cached &&
Date.now() -
cached.at <
INSTRUMENT_CACHE_MS
){
return cached.rules;
}

const result =
await publicMarketGet(
"/v5/market/instruments-info",
{
category:
"spot",
symbol:
sym
}
);
const row =
result.ok
? result.data?.result?.list?.[
0
]
: null;
const lot =
row?.lotSizeFilter;
const rules =
row &&
row.status !==
"Closed" &&
lot
? {
basePrecision:
lot.basePrecision ||
"0.000001",
quotePrecision:
lot.quotePrecision ||
"0.01",
minOrderQty:
lot.minOrderQty ||
"0",
minOrderAmt:
lot.minOrderAmt ||
"0"
}
: null;

spotRulesCache.set(
sym,
{
at:
Date.now(),
rules
}
);

return rules;

}

function spotTextQty(
value
){

if(
value ==
null
){
return "";
}

const text =
String(
value
).trim();

if(
!text ||
!Number.isFinite(
Number(
text
)
)
){
return "";
}

return text;

}

function subtractSpotQty(
walletText,
reserved
){

const decimals =
(
walletText.split(
"."
)[
1
] ||
""
).length;
const scale =
10 **
Math.min(
decimals,
12
);
const freeUnits =
Math.round(
Number(
walletText
) *
scale
) -
Math.round(
reserved *
scale
);

if(
!(
freeUnits >
0
)
){
return "0";
}

if(
!decimals
){
return String(
freeUnits
);
}

const whole =
Math.trunc(
freeUnits /
scale
);
const frac =
String(
Math.abs(
freeUnits %
scale
)
).padStart(
decimals,
"0"
).replace(
/0+$/,
""
);

return frac
? `${whole}.${frac}`
: String(
whole
);

}

function spotHoldingFromCoin(
coin
){

const withdraw =
spotTextQty(
coin?.availableToWithdraw
);
let qty =
"0";

if(
withdraw
){
qty =
Number(
withdraw
) >
0
? withdraw
: "0";
}else{
const wallet =
spotTextQty(
coin?.walletBalance
) ||
spotTextQty(
coin?.equity
);
const walletQty =
Number(
wallet
);

if(
walletQty >
0
){
const locked =
Number(
coin?.locked ||
0
);
const bonus =
Number(
coin?.bonus ||
0
);
const reserved =
(
Number.isFinite(
locked
) &&
locked >
0
? locked
: 0
) +
(
Number.isFinite(
bonus
) &&
bonus >
0
? bonus
: 0
);

qty =
reserved >
0
? subtractSpotQty(
wallet,
reserved
)
: wallet;
}

}

const walletQty =
Number(
spotTextQty(
coin?.walletBalance
) ||
spotTextQty(
coin?.equity
) ||
0
);
const freeQty =
Number(
qty
);
const usdAll =
Number(
coin?.usdValue ||
0
);
const usd =
walletQty >
0 &&
Number.isFinite(
freeQty
)
? (
freeQty ===
walletQty
? usdAll
: usdAll *
freeQty /
walletQty
)
: (
freeQty >
0
? usdAll
: 0
);

return {
qty,
usd:
Number.isFinite(
usd
)
? String(
usd
)
: "0"
};

}

async function getSpotHolding(
symbol
){

const sym =
stripSymbolSuffix(
symbol
);
const base =
spotBaseCoin(
sym
);

if(
!base
){
return {
ok:
false,
message:
"Нужна пара к USDT"
};
}

const rules =
await getSpotRules(
sym
);

if(
!rules
){
return {
ok:
true,
available:
false,
symbol:
sym,
base,
qty:
"0",
usd:
"0"
};
}

const wallet =
await privateGet(
"/v5/account/wallet-balance",
{
accountType:
"UNIFIED",
coin:
base
}
);

if(
!wallet.ok
){
return wallet;
}

const accounts =
wallet.data?.result?.list ||
[];
let coin =
null;

for(
const account of accounts
){
coin =
(
account.coin ||
[]
).find(
(
row
)=>
String(
row.coin ||
""
).toUpperCase() ===
base
);

if(
coin
){
break;
}

}

const holding =
spotHoldingFromCoin(
coin
);

return {
ok:
true,
available:
true,
symbol:
sym,
base,
qty:
holding.qty,
usd:
holding.usd
};

}

async function placeSpotMarketOrder(
payload
){

const sym =
stripSymbolSuffix(
payload?.symbol
);
const side =
payload?.side ===
"Sell"
? "Sell"
: "Buy";
const rules =
await getSpotRules(
sym
);

if(
!rules
){
return {
ok:
false,
message:
"На споте Bybit нет этой пары"
};
}

const body =
{
category:
"spot",
symbol:
sym,
side,
orderType:
"Market",
timeInForce:
"IOC",
isLeverage:
0
};

if(
side ===
"Buy"
){
const quote =
floorToStep(
payload?.quoteUsdt,
rules.quotePrecision
);

if(
!quote
){
return {
ok:
false,
message:
"Укажите сумму в USDT"
};
}

if(
Number(
quote
) <
Number(
rules.minOrderAmt ||
0
)
){
return {
ok:
false,
message:
"Сумма меньше минимальной для спота"
};
}

body.qty =
quote;
body.marketUnit =
"quoteCoin";
}else{
const holding =
await getSpotHolding(
sym
);

if(
!holding.ok
){
return holding;
}

const qty =
floorToStep(
payload?.baseQty,
rules.basePrecision
);

if(
!qty
){
return {
ok:
false,
message:
"Укажите количество монет"
};
}

if(
Number(
qty
) >
Number(
holding.qty ||
0
) +
1e-12
){
return {
ok:
false,
message:
"Не хватает монет на споте"
};
}

if(
Number(
qty
) <
Number(
rules.minOrderQty ||
0
)
){
return {
ok:
false,
message:
"Количество меньше минимального для спота"
};
}

body.qty =
qty;
body.marketUnit =
"baseCoin";
}

const result =
await privatePost(
"/v5/order/create",
body
);

if(
!result.ok
){
return result;
}

return {
ok:
true,
orderId:
result.data?.result?.orderId ||
""
};

}

module.exports =
{
getWalletBalance,
fetchPositionListRaw,
getPositions,
getOpenOrders,
getPosition,
closePositionAtMarket,
openPositionAtMarket,
cancelPositionStop,
setPositionStop,
formatPriceToTick,
placeTradeOrder,
cancelTradeOrder,
amendTradeOrder,
reconcileOrdersOnPositionOpen,
reconcileOrdersOnPositionClose,
pingBybit,
pingExchange,
getClosedPnlHistory,
getTradeDiaryDetail,
getSymbolExecutionHistory,
inferOpenTimeMs,
matchTradeExecutions,
mapClosedPnlRow,
EXEC_HISTORY_MAX_LOOKBACK_MS,
mapPositionRow,
mapOrderRow,
getSymbolPositionSettings,
applySymbolPositionSettings,
getSpotHolding,
placeSpotMarketOrder,
spotHoldingFromCoin,
qtyFromVolumeUsdt
};
