/**
 * BingX private trading stream — REST seed + WS position/order, push to renderer.
 * This module is BingX-only (no exchange forks).
 */
const log =
require(
"electron-log"
);

const {
getActiveExchange
} =
require(
"./trading-router.cjs"
);
const {
getStatus
} =
require(
"./exchange-credentials.cjs"
);
const bingxRest =
require(
"./bingx-rest.cjs"
);
const {
connectBingxPrivateWs
} =
require(
"./bingx-private-ws.cjs"
);

const {
mergePositionStopsWithRevisions,
rebuildPositionsKeepingStops,
applyStopAmendOverlay,
isStopAmendConfirmedByPosition,
shouldAcceptIncomingStop
} =
require(
"./bingx-position-stops.cjs"
);

const {
getStopAmendsForPosition,
updateStopAmend,
clearStopAmend,
clearAllStopAmends
} =
require(
"./bingx-stop-amend-state.cjs"
);

const streamModules =
{
getStatus:()=>
getStatus(
"bingx"
),
mapPositionRow:
bingxRest.mapPositionRow,
mapOrderRow:
bingxRest.mapOrderRow,
fetchPositionListRaw:
bingxRest.fetchPositionListRaw,
getOpenOrders:
bingxRest.getOpenOrders,
getRateLimitBackoffMs:
bingxRest.getRateLimitBackoffMs,
fetchOpenOrderRowsCached:
bingxRest.fetchOpenOrderRowsCached,
getCachedOpenOrderRows:
bingxRest.getCachedOpenOrderRows,
invalidateOpenOrderRowsCache:
bingxRest.invalidateOpenOrderRowsCache,
invalidatePositionListCache:
bingxRest.invalidatePositionListCache,
enrichPositionsWithStopOrders:
bingxRest.enrichPositionsWithStopOrders,
connectPrivateWs:
connectBingxPrivateWs
};

function getStreamStatus(){

return streamModules.getStatus();

}

function mapPositionRow(
row
){

return streamModules.mapPositionRow(
row
);

}

function mapOrderRow(
row
){

return streamModules.mapOrderRow(
row
);

}

async function fetchPositionListRaw(
options
){

return streamModules.fetchPositionListRaw(
options
);

}

async function getOpenOrders(
options
){

return streamModules.getOpenOrders(
options
);

}

/** @type {import('electron').WebContents | null} */
let targetWebContents =
null;

let socketCtl =
null;
let reconnectTimer =
null;
let streamActiveExchangeId =
null;
let streamGeneration =
0;
let seedInflight =
null;
let seedRetryTimer =
null;
let seedFollowUpNeeded =
false;
let bingxRestSeedDone =
false;
let emptySeedSoftSkipCount =
0;

/* Match renderer optimistic keep (~8s). Too short → empty REST clears the
 * open, chart flickers off, then the next seed brings it back. */
const OPTIMISTIC_PROTECT_MS =
8000;

function hasFreshOptimisticPositions(){

const now =
Date.now();

for(
const row of positionsBySymbol.values()
){

if(
!row?._optimistic
){
continue;
}

if(
now -
Number(
row._optimisticAt ||
0
) <
OPTIMISTIC_PROTECT_MS
){
return true;
}

}

return false;

}

function resetBingxRestSeedState(){

bingxRestSeedDone =
false;
emptySeedSoftSkipCount =
0;

}

let wsConnected =
false;
let lastWsEventAt =
0;
let streamHealth =
"idle";

function markWsEvent(){

lastWsEventAt =
Date.now();
wsConnected =
true;
streamHealth =
"live";

}

let reconnectDelayMs =
1000;

/** Map key: SYMBOL:LONG|SHORT|BOTH — values are normal position objects. */
const positionsBySymbol =
new Map();

const rawPositionBySymbol =
new Map();

const ordersById =
new Map();

const rawOpenOrderRowsById =
new Map();

let suppressAccountSeedOnce =
false;

let reconcileTimer =
null;

let delayedReconcileTimer =
null;

/** Coalesce REST reconcile after WS events — keep UI instant via WS first. */
const RECONCILE_DEBOUNCE_MS =
350;

/* BingX often omits a.P on Cross ACCOUNT_UPDATE and no longer sends 5s snapshots.
 * Poll positions while the stream is live so exchange-side opens appear quickly. */
const EXTERNAL_SYNC_POLL_MS =
2500;

let externalSyncTimer =
null;

/** After WS close, ignore stale REST rows that still show an open position. */
const RECENTLY_CLOSED_MS =
3500;

const recentlyClosedUntilByKey =
new Map();

function markRecentlyClosedKey(
key
){

const k =
String(
key ||
""
).trim();

if(
!k
){
return;
}

recentlyClosedUntilByKey.set(
k,
Date.now() +
RECENTLY_CLOSED_MS
);

}

function markRecentlyClosedSymbol(
sym
){

const n =
normalizeSymbol(
sym
);

if(
!n
){
return;
}

markRecentlyClosedKey(
n
);

for(
const key of recentlyClosedUntilByKey.keys()
){
if(
key ===
n ||
key.startsWith(
`${n}:`
)
){
markRecentlyClosedKey(
key
);
}

}

for(
const key of positionsBySymbol.keys()
){

if(
key ===
n ||
key.startsWith(
`${n}:`
)
){
markRecentlyClosedKey(
key
);
}

}

}

function isRecentlyClosedKey(
key
){

const k =
String(
key ||
""
).trim();

if(
!k
){
return false;
}

const until =
recentlyClosedUntilByKey.get(
k
);

if(
!until
){
return false;
}

if(
Date.now() >
until
){
recentlyClosedUntilByKey.delete(
k
);
return false;
}

return true;

}

function isClosedPositionRow(
row
){

if(
!row ||
typeof row !==
"object"
){
return false;
}

if(
"size" in
row
){

const size =
Number(
row.size
);

if(
Number.isFinite(
size
) &&
size ===
0
){
return true;
}

}

if(
"positionAmt" in
row
){

const amt =
Number(
row.positionAmt
);

if(
Number.isFinite(
amt
) &&
amt ===
0
){
return true;
}

}

if(
"pa" in
row
){

const amt =
Number(
row.pa
);

if(
Number.isFinite(
amt
) &&
amt ===
0
){
return true;
}

}

if(
"side" in
row &&
String(
row.side
).trim() ===
""
){
return true;
}

return false;

}

function normalizeSymbol(
symbol
){

return String(
symbol ||
""
).replace(
/\.P$/i,
""
).trim().toUpperCase();

}

function normalizePositionSide(
row
){

const raw =
String(
row?.positionSide ||
""
).trim().toUpperCase();

if(
raw ===
"LONG" ||
raw ===
"SHORT" ||
raw ===
"BOTH"
){
return raw;
}

const side =
String(
row?.side ||
""
).trim();
const sideU =
side.toUpperCase();

if(
sideU ===
"BUY" ||
side ===
"Buy"
){
return "LONG";
}

if(
sideU ===
"SELL" ||
side ===
"Sell"
){
return "SHORT";
}

return "BOTH";

}

function positionMapKey(
symbol,
positionSide
){

return normalizeSymbol(
symbol
) +
":" +
positionSide;

}

function positionKeyFromRow(
row
){

const sym =
normalizeSymbol(
row?.symbol
);

if(
!sym
){
return "";
}

return positionMapKey(
sym,
normalizePositionSide(
row
)
);

}

function removePositionByKey(
key
){

if(
!key
){
return false;
}

const had =
positionsBySymbol.has(
key
) ||
rawPositionBySymbol.has(
key
);

positionsBySymbol.delete(
key
);
rawPositionBySymbol.delete(
key
);

return had;

}

function removePositionsForSymbol(
sym
){

const normalized =
normalizeSymbol(
sym
);

if(
!normalized
){
return false;
}

const prefix =
normalized +
":";
let had =
false;

for(
const key of [
...positionsBySymbol.keys()
]
){

if(
key.startsWith(
prefix
)
){
positionsBySymbol.delete(
key
);
had =
true;
}

}

for(
const key of [
...rawPositionBySymbol.keys()
]
){

if(
key.startsWith(
prefix
)
){
rawPositionBySymbol.delete(
key
);
had =
true;
}

}

return had;

}

function isTerminalOrderStatus(
status
){

const s =
String(
status ||
""
).trim().toUpperCase();

return [
"FILLED",
"CANCELLED",
"CANCELED",
"DEACTIVATED",
"REJECTED",
"EXPIRED",
"SUCCESS",
"COMPLETED",
"EXECUTED"
].includes(
s
);

}

function isFullyFilledOrderStatus(
status
){

const s =
String(
status ||
""
).trim().toUpperCase();

return (
s ===
"FILLED" ||
s ===
"SUCCESS" ||
s ===
"COMPLETED" ||
s ===
"EXECUTED"
);

}

function isFilledOrderStatus(
status
){

const s =
String(
status ||
""
).trim().toUpperCase();

return (
isFullyFilledOrderStatus(
s
) ||
s ===
"PARTIALLY_FILLED" ||
s ===
"TRADE"
);

}

function isTradeExecType(
row
){

const x =
String(
row?.execType ||
row?.x ||
""
).trim().toUpperCase();

return (
x ===
"TRADE" ||
x ===
"CALCULATED"
);

}

function isReduceOnlyOrder(
row
){

return (
row?.reduceOnly ===
true ||
row?.reduceOnly ===
"true" ||
row?.reduceOnly ===
"TRUE" ||
row?.R ===
true ||
row?.R ===
"true" ||
row?.cp ===
true ||
row?.cp ===
"true" ||
row?.closePosition ===
true ||
row?.closePosition ===
"true"
);

}

/**
 * Hedge: SELL+LONG / BUY+SHORT reduce; opposite opens.
 * One-way BOTH: compare order side vs open position side.
 */
function isClosingFillOrder(
row
){

if(
isReduceOnlyOrder(
row
)
){
return true;
}

if(
!isEntryFillOrderType(
row
)
){
return true;
}

const ps =
normalizePositionSide(
row
);
const sideU =
String(
row?.side ||
""
).trim().toUpperCase();
const isBuy =
sideU ===
"BUY";

if(
ps ===
"LONG"
){
return !isBuy;
}

if(
ps ===
"SHORT"
){
return isBuy;
}

if(
ps ===
"BOTH"
){
const sym =
normalizeSymbol(
row?.symbol
);

if(
!sym
){
return false;
}

const prefix =
sym +
":";

for(
const [
key,
pos
] of positionsBySymbol
){

if(
key !==
sym &&
!key.startsWith(
prefix
)
){
continue;
}

const pSide =
String(
pos?.side ||
""
).trim().toUpperCase();

if(
pSide ===
"BUY" &&
sideU ===
"SELL"
){
return true;
}

if(
pSide ===
"SELL" &&
sideU ===
"BUY"
){
return true;
}

}

}

return false;

}

function hasOrderTradeActivity(
row,
status
){

return (
isTradeExecType(
row
) ||
isFilledOrderStatus(
status
) ||
Number(
row?.lastFilledQty ??
row?.l ??
row?.executedQty ??
row?.z ??
0
) >
0
);

}

/**
 * Instant UI from ORDER_TRADE_UPDATE — do not wait for REST RTT (1–3s).
 * BingX: `z` = cumulative filled, `l` = last fill qty.
 */
function applyOptimisticFillFromOrder(
row
){

const status =
row?.orderStatus ||
row?.status;
const filled =
isFilledOrderStatus(
status
) ||
(
isTradeExecType(
row
) &&
Number(
row.executedQty ??
row.z ??
row.lastFilledQty ??
row.l ??
0
) >
0
);

if(
!filled
){
return false;
}

const sym =
normalizeSymbol(
row?.symbol
);

if(
!sym
){
return false;
}

const positionSide =
normalizePositionSide(
row
);
const key =
positionMapKey(
sym,
positionSide
);
const cumQty =
Math.abs(
Number(
row.executedQty ??
row.z ??
0
)
);
const lastQty =
Math.abs(
Number(
row.lastFilledQty ??
row.l ??
0
)
);
const origQty =
Math.abs(
Number(
row.quantity ??
row.qty ??
row.origQty ??
0
)
);
const avg =
Number(
row.avgPrice ??
row.ap ??
row.price ??
0
);
const orderId =
String(
row.orderId ??
row.i ??
""
).trim();

const prev =
positionsBySymbol.get(
key
);
const prevSize =
Number(
prev?.size
) ||
0;
const prevCum =
Number(
prev?._fillCum
) ||
0;
const sameOrder =
orderId &&
String(
prev?._optimisticOrderId ||
""
) ===
orderId;

let fillDelta =
0;

if(
lastQty >
0
){
fillDelta =
lastQty;
}else if(
cumQty >
0
){
fillDelta =
sameOrder
? Math.max(
0,
cumQty -
prevCum
)
: cumQty;
}else{
fillDelta =
origQty;
}

if(
!(
fillDelta >
0 ||
cumQty >
0
)
){
return false;
}

const side =
positionSide ===
"SHORT"
? "Sell"
: positionSide ===
"LONG"
? "Buy"
: String(
row.side ||
""
).toLowerCase() ===
"sell"
? "Sell"
: "Buy";

function writeOptimistic(
nextSize,
fillCum
){

if(
!(
nextSize >
0
)
){

if(
removePositionByKey(
key
)
){
markRecentlyClosedKey(
key
);
return true;
}

/* Hedge: a zero-size fill for this side must not erase the other leg. */
return false;

}

const signedAmt =
side ===
"Sell"
? -nextSize
: nextSize;
const entry =
avg >
0
? avg
: Number(
prev?.avgPrice
) ||
0;

const mapped =
mapPositionRow(
{
symbol:
sym,
positionSide,
positionAmt:
signedAmt,
avgPrice:
entry,
markPrice:
entry,
leverage:
prev?.leverage ||
0,
unrealizedProfit:
prev?.unrealisedPnl ||
0
}
) ||
{
symbol:
sym,
side,
positionSide,
size:
nextSize,
availableSize:
nextSize,
avgPrice:
entry,
markPrice:
entry,
unrealisedPnl:
Number(
prev?.unrealisedPnl
) ||
0,
volumeUsdt:
nextSize *
(
entry ||
0
),
liqPrice:
prev?.liqPrice ||
0,
leverage:
prev?.leverage ||
0,
stopLoss:
prev?.stopLoss ||
0,
takeProfit:
prev?.takeProfit ||
0,
exchangeId:
"bingx"
};

if(
!mapped
){
return false;
}

mapped._optimistic =
true;
mapped._optimisticAt =
Date.now();
mapped._fillCum =
fillCum;
mapped._optimisticOrderId =
orderId ||
prev?._optimisticOrderId ||
"";

positionsBySymbol.set(
key,
mapped
);
rawPositionBySymbol.set(
key,
{
symbol:
sym,
positionSide,
positionAmt:
signedAmt,
avgPrice:
entry,
...mapped
}
);

return true;

}

if(
isClosingFillOrder(
row
)
){
const reduceBy =
fillDelta >
0
? fillDelta
: cumQty >
0
? cumQty
: origQty;
let nextSize =
Math.max(
0,
prevSize -
reduceBy
);

if(
isFullyFilledOrderStatus(
status
) &&
(
!prev ||
reduceBy >=
prevSize -
1e-12 ||
(
origQty >
0 &&
origQty >=
prevSize -
1e-12
)
)
){
nextSize =
0;
}

return writeOptimistic(
nextSize,
cumQty >
0
? cumQty
: (
Number(
prev?._fillCum
) ||
0
) +
reduceBy
);
}

let nextSize;

if(
sameOrder &&
cumQty >
0
){
/* Absolute cumulative fill for this order on an optimistic row. */
nextSize =
prev &&
!prev._optimistic
? prevSize -
prevCum +
cumQty
: cumQty;
}else if(
prevSize >
0
){
nextSize =
prevSize +
(
fillDelta ||
cumQty ||
origQty
);
}else{
nextSize =
cumQty >
0
? cumQty
: (
fillDelta ||
origQty
);
}

return writeOptimistic(
nextSize,
cumQty >
0
? cumQty
: (
Number(
prev?._fillCum
) ||
0
) +
(
fillDelta ||
0
)
);

}

function tryInstantCloseFromOrder(
row
){

const status =
String(
row?.orderStatus ||
row?.status ||
""
);

if(
!isClosingFillOrder(
row
) ||
!hasOrderTradeActivity(
row,
status
)
){
return false;
}

if(
applyOptimisticFillFromOrder(
row
)
){
/* Partial fill keeps the leg open. A full close already tombstoned that key. */
return true;
}

const key =
positionKeyFromRow(
row
);

if(
key &&
removePositionByKey(
key
)
){
markRecentlyClosedKey(
key
);
return true;
}

return false;

}

function isEntryFillOrderType(
row
){

const typeRaw =
String(
row?.type ||
row?.orderType ||
""
).toUpperCase();
const stopOrderType =
String(
row?.stopOrderType ||
""
).trim();

if(
stopOrderType ===
"StopLoss" ||
stopOrderType ===
"TakeProfit" ||
stopOrderType ===
"TrailingStop"
){
return false;
}

if(
typeRaw ===
"STOP_MARKET" ||
typeRaw ===
"STOP" ||
typeRaw ===
"TAKE_PROFIT_MARKET" ||
typeRaw ===
"TAKE_PROFIT" ||
typeRaw ===
"TRAILING_STOP_MARKET" ||
typeRaw ===
"TRAILING_TP_SL"
){
return false;
}

return (
typeRaw.includes(
"TRIGGER"
) ||
typeRaw ===
"LIMIT" ||
typeRaw ===
"MARKET" ||
typeRaw ===
""
);

}

function scheduleAccountReconcile(
delayMs
){

const waitMs =
Number.isFinite(
Number(
delayMs
)
)
? Math.max(
0,
Number(
delayMs
)
)
: RECONCILE_DEBOUNCE_MS;

if(
reconcileTimer
){
clearTimeout(
reconcileTimer
);
}

reconcileTimer =
setTimeout(
()=>{
reconcileTimer =
null;
void seedFromRest();
},
waitMs
);

}

function stopExternalSyncPoll(){

if(
externalSyncTimer
){
clearInterval(
externalSyncTimer
);
externalSyncTimer =
null;
}

}

function startExternalSyncPoll(){

stopExternalSyncPoll();
externalSyncTimer =
setInterval(
()=>{
/* Skip if a seed is already running — follow-up flag covers mid-seed events. */
if(
seedInflight
){
seedFollowUpNeeded =
true;
return;
}

void seedFromRest();
},
EXTERNAL_SYNC_POLL_MS
);

}

function patchStreamPositionStops(
options =
{}
){

const allowClearStops =
options.allowClearStops ===
true;

if(
typeof streamModules.enrichPositionsWithStopOrders !==
"function"
){
return false;
}

const positions =
[
...positionsBySymbol.values()
];
const rawRows =
[
...rawOpenOrderRowsById.values()
];

/* Empty openOrders book is often a raced/failed read — never treat it as
 * "all stops cancelled". Real last-stop cancel goes through WS terminal
 * (clearStreamStopByOrderId) or an explicit cancel IPC. */
const authoritativeClear =
allowClearStops &&
(
rawRows.length >
0 ||
options.allowEmptyBookClear ===
true
);

const enriched =
streamModules.enrichPositionsWithStopOrders(
positions,
rawRows
);
let changed =
false;

for(
const pos of enriched ||
[]
){

const key =
positionKeyFromRow(
pos
);

if(
!key
){
continue;
}

const prev =
positionsBySymbol.get(
key
);
let next =
{
...pos
};

if(
!authoritativeClear &&
prev
){
/* WS/position deltas often run without a fresh openOrders pull —
 * never blank SL/TP lines just because this enrich pass saw none. */
const nextSl =
Number(
next.stopLoss
) ||
0;
const nextTp =
Number(
next.takeProfit
) ||
0;
const prevSl =
Number(
prev.stopLoss
) ||
0;
const prevTp =
Number(
prev.takeProfit
) ||
0;

if(
nextSl <=
0 &&
prevSl >
0
){
next.stopLoss =
prevSl;

if(
prev.slOrderId
){
next.slOrderId =
prev.slOrderId;
}

}

if(
nextTp <=
0 &&
prevTp >
0
){
next.takeProfit =
prevTp;

if(
prev.tpOrderId
){
next.tpOrderId =
prev.tpOrderId;
}

}

}

next =
gateStreamStopsWithAmends(
prev,
next
);

positionsBySymbol.set(
key,
next
);

if(
authoritativeClear
){
/* Renderer must trust explicit 0 after a fresh non-empty openOrders pull. */
const marked =
{
...next,
_stopsAuthoritative:
true
};
positionsBySymbol.set(
key,
marked
);
next =
marked;
}else if(
next &&
next._stopsAuthoritative
){
/* Stale authoritative flag from a prior clear must not stick forever. */
const cleaned =
{
...next
};
delete cleaned._stopsAuthoritative;
positionsBySymbol.set(
key,
cleaned
);
next =
cleaned;
}

if(
!prev ||
JSON.stringify(
prev
) !==
JSON.stringify(
next
)
){
changed =
true;
}

}

return changed;

}

/**
 * REST position rows omit SL/TP — keep last known stops until openOrders enrich.
 * Active amend revisions block stale non-zero OLD prices from overwriting.
 * @param {string} key
 * @param {object} mapped
 * @param {object} [prevOverride] snapshot row (required after map.clear())
 */
function preserveStopsFromPrev(
key,
mapped,
prevOverride
){

const prev =
prevOverride !==
undefined
? prevOverride
: positionsBySymbol.get(
key
);

const revisions =
getStopAmendsForPosition(
mapped ||
prev ||
{}
);

return mergePositionStopsWithRevisions(
prev,
mapped,
revisions
);

}

/**
 * While an SL/TP amend is in flight, reject conflicting stream prices and
 * overlay the requested price. Confirm + clear when the new order is visible.
 * @param {object|null|undefined} prev
 * @param {object|null|undefined} next
 * @returns {object|null|undefined}
 */
function gateStreamStopsWithAmends(
prev,
next
){

if(
!next
){
return next;
}

const revisions =
getStopAmendsForPosition(
next
);
let out =
{
...next
};

for(
const target of [
"sl",
"tp"
]
){

const rev =
revisions[target];

if(
!rev
){
continue;
}

const decision =
shouldAcceptIncomingStop(
target,
prev,
out,
rev
);

if(
!decision.accept
){
out =
applyStopAmendOverlay(
{
...out,
...(
target ===
"sl"
? {
stopLoss:
Number(
prev?.stopLoss
) ||
Number(
rev.price
) ||
0,
slOrderId:
prev?.slOrderId ||
out.slOrderId ||
null
}
: {
takeProfit:
Number(
prev?.takeProfit
) ||
Number(
rev.price
) ||
0,
tpOrderId:
prev?.tpOrderId ||
out.tpOrderId ||
null
}
)
},
rev
);
continue;
}

out =
applyStopAmendOverlay(
out,
rev
);

if(
decision.confirmed ||
isStopAmendConfirmedByPosition(
rev,
out
)
){
updateStopAmend(
rev.key,
{
phase:
"confirmed"
}
);
clearStopAmend(
rev.key
);
}

}

return out;

}

function clearStreamStopByOrderId(
orderId
){

const id =
String(
orderId ||
""
).trim();

if(
!id
){
return false;
}

let changed =
false;

for(
const [
key,
pos
] of [
...positionsBySymbol.entries()
]
){

if(
!pos
){
continue;
}

let next =
null;

if(
String(
pos.slOrderId ||
""
) ===
id
){
next =
{
...pos,
stopLoss:
0,
slOrderId:
null,
_stopsAuthoritative:
true
};
}

if(
String(
pos.tpOrderId ||
""
) ===
id
){
next =
{
...(
next ||
pos
),
takeProfit:
0,
tpOrderId:
null,
_stopsAuthoritative:
true
};
}

if(
next
){
positionsBySymbol.set(
key,
next
);
changed =
true;
}

}

return changed;

}

function trackRawOpenOrderRow(
row
){

const orderId =
String(
row?.orderId ??
row?.orderID ??
""
);

if(
!orderId
){
return {
tracked:
false,
removed:
false
};
}

const status =
String(
row?.status ??
row?.orderStatus ??
""
);

if(
isTerminalOrderStatus(
status
)
){
const had =
rawOpenOrderRowsById.delete(
orderId
);
return {
tracked:
false,
removed:
had ||
true,
orderId
};
}

const prev =
rawOpenOrderRowsById.get(
orderId
);

/* WS ORDER_TRADE_UPDATE sometimes omits type/stopPrice; keep prior REST
 * fields so enrich still classifies SL/TP and lines do not blink. */
let next =
row;

if(
prev
){

const nextType =
String(
row?.type ??
row?.orderType ??
""
).trim();
const prevType =
String(
prev?.type ??
prev?.orderType ??
""
).trim();
const nextStop =
Number(
row?.stopPrice ??
row?.triggerPrice ??
0
);
const prevStop =
Number(
prev?.stopPrice ??
prev?.triggerPrice ??
0
);
const nextOt =
String(
row?.stopOrderType ??
""
).trim();
const prevOt =
String(
prev?.stopOrderType ??
""
).trim();

if(
(
!nextType &&
prevType
) ||
(
!(
nextStop >
0
) &&
prevStop >
0
) ||
(
!nextOt &&
prevOt
)
){
next =
{
...prev,
...row,
type:
nextType ||
prevType ||
row?.type,
orderType:
nextType ||
prevType ||
row?.orderType,
stopPrice:
nextStop >
0
? nextStop
: prev.stopPrice ??
prev.triggerPrice,
triggerPrice:
nextStop >
0
? nextStop
: prev.triggerPrice ??
prev.stopPrice,
stopOrderType:
nextOt ||
prevOt ||
row?.stopOrderType
};
}

}

rawOpenOrderRowsById.set(
orderId,
next
);

return {
tracked:
true,
removed:
false,
orderId
};

}

function resetRawOpenOrderRows(
rows
){

const preserved =
new Map();

/* Keep synthetic / prior STOP rows tied to open positions — BingX openOrders
 * sometimes omits or mis-types them for a poll, which used to wipe SL/TP. */
for(
const pos of positionsBySymbol.values()
){

for(
const id of [
pos?.slOrderId,
pos?.tpOrderId
]
){

const key =
String(
id ||
""
).trim();

if(
!key
){
continue;
}

const prev =
rawOpenOrderRowsById.get(
key
);

if(
prev
){
preserved.set(
key,
prev
);
}

}

}

rawOpenOrderRowsById.clear();

for(
const row of rows ||
[]
){
trackRawOpenOrderRow(
row
);
}

for(
const [
id,
row
] of preserved
){

if(
!rawOpenOrderRowsById.has(
id
)
){
rawOpenOrderRowsById.set(
id,
row
);
}

}

}

function schedulePositionReconcileDelayed(){

scheduleAccountReconcile(
RECONCILE_DEBOUNCE_MS
);

}

function schedulePositionReconcile(){

scheduleAccountReconcile(
RECONCILE_DEBOUNCE_MS
);

}

function isBingxStreamLive(
gen
){

if(
streamActiveExchangeId !==
"bingx" ||
getActiveExchange() !==
"bingx"
){
return false;
}

if(
gen !=
null &&
gen !==
streamGeneration
){
return false;
}

return true;

}

function broadcast(
payload
){

if(
!isBingxStreamLive()
){
return;
}

if(
!targetWebContents ||
targetWebContents.isDestroyed()
){
return;
}

try{
targetWebContents.send(
"trading:stream",
{
...payload,
exchangeId:
"bingx"
}
);
}catch(
err
){
log.warn(
"trading stream broadcast:",
err.message
);
}

}

function emitPositions(){

broadcast({
type:
"positions",
positions:[
...positionsBySymbol.values()
]
});

}

function emitOrders(){

const orders =
[
...ordersById.values()
].sort(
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

broadcast({
type:
"orders",
orders
});

}

function removeStreamOrder(
orderId
){

const id =
String(
orderId ||
""
).trim();

if(
!id
){
return;
}

if(
ordersById.delete(
id
)
){
emitOrders();
}

}

function removeStreamPosition(
symbol,
options =
{}
){

const sym =
normalizeSymbol(
typeof symbol ===
"object"
? symbol?.symbol
: symbol
);
const opts =
typeof symbol ===
"object" &&
symbol &&
!(
options &&
(
options.positionSide ||
options.side ||
options.position
)
)
? symbol
: options ||
{};

if(
!sym
){
return;
}

const key =
positionKeyFromRow({
symbol:
sym,
positionSide:
opts.positionSide ||
opts.position?.positionSide,
side:
opts.side ||
opts.position?.side
});

let removed =
false;

if(
opts.positionSide ||
opts.side ||
opts.position
){
removed =
removePositionByKey(
key
);
}else{
removed =
removePositionsForSymbol(
sym
);
}

if(
removed
){
if(
opts.positionSide ||
opts.side ||
opts.position
){
markRecentlyClosedKey(
key
);
}else{
markRecentlyClosedSymbol(
sym
);
}
streamModules.invalidatePositionListCache?.();
streamModules.invalidateOpenOrderRowsCache?.();
emitPositions();
}

}

function upsertStreamPosition(
position
){

if(
!position?.symbol
){
return;
}

const key =
positionKeyFromRow(
position
);

if(
!key
){
return;
}

const prev =
positionsBySymbol.get(
key
);
let merged =
preserveStopsFromPrev(
key,
{
...(
prev ||
{}
),
...position
}
);

if(
position?._stopAmendConfirmed ===
true &&
position?._stopAmendKey
){
clearStopAmend(
position._stopAmendKey
);
}

merged =
gateStreamStopsWithAmends(
prev,
merged
);

/* Drop cancelled stop ids from the raw open-order map. */
if(
position?._stopsAuthoritative ===
true
){
const slId =
String(
prev?.slOrderId ||
""
).trim();
const tpId =
String(
prev?.tpOrderId ||
""
).trim();

if(
Number(
position.stopLoss
) <=
0 &&
slId
){
rawOpenOrderRowsById.delete(
slId
);
}

if(
Number(
position.takeProfit
) <=
0 &&
tpId
){
rawOpenOrderRowsById.delete(
tpId
);
}

}

positionsBySymbol.set(
key,
merged
);
rawPositionBySymbol.set(
key,
merged
);

/* Keep stop rows in the open-order map so seed enrich does not drop them
 * before BingX openOrders catches up. */
const sym =
normalizeSymbol(
merged.symbol
);
const slId =
String(
merged.slOrderId ||
""
).trim();
const tpId =
String(
merged.tpOrderId ||
""
).trim();
const sl =
Number(
merged.stopLoss
) ||
0;
const tp =
Number(
merged.takeProfit
) ||
0;

if(
slId &&
sl >
0
){
trackRawOpenOrderRow({
orderId:
slId,
symbol:
sym,
type:
"STOP_MARKET",
orderType:
"STOP_MARKET",
stopPrice:
sl,
triggerPrice:
sl,
positionSide:
merged.positionSide,
side:
merged.side ===
"Sell"
? "Buy"
: "Sell",
status:
"NEW",
orderStatus:
"NEW"
});
}

if(
tpId &&
tp >
0
){
trackRawOpenOrderRow({
orderId:
tpId,
symbol:
sym,
type:
"TAKE_PROFIT_MARKET",
orderType:
"TAKE_PROFIT_MARKET",
stopPrice:
tp,
triggerPrice:
tp,
positionSide:
merged.positionSide,
side:
merged.side ===
"Sell"
? "Buy"
: "Sell",
status:
"NEW",
orderStatus:
"NEW"
});
}

emitPositions();

}

function resetPositions(
list
){

positionsBySymbol.clear();
rawPositionBySymbol.clear();

for(
const row of list ||
[]
){

const key =
positionKeyFromRow(
row
);

if(
key
){
positionsBySymbol.set(
key,
row
);
}

}

emitPositions();

}

function resetOrders(
list
){

ordersById.clear();

for(
const row of list ||
[]
){

if(
row?.orderId
){
ordersById.set(
String(
row.orderId
),
row
);
}

}

emitOrders();

}

function applyPositionRows(
rows
){

/* Accept WS deltas even before first REST seed — reconnect otherwise
 * drops ACCOUNT_UPDATE opens until a laggy seed completes. */
let changed =
false;

for(
const row of rows ||
[]
){

const sym =
normalizeSymbol(
row?.symbol ||
row?.s
);

if(
!sym
){
continue;
}

const rawSide =
String(
row?.positionSide ||
row?.ps ||
""
).trim().toUpperCase();
const sideKnown =
rawSide ===
"LONG" ||
rawSide ===
"SHORT" ||
rawSide ===
"BOTH" ||
String(
row?.side ||
""
).trim() !==
"";

if(
isClosedPositionRow(
row
)
){

const removed =
sideKnown
? removePositionByKey(
positionKeyFromRow(
row
)
)
: removePositionsForSymbol(
sym
);

if(
removed
){
if(
sideKnown
){
markRecentlyClosedKey(
positionKeyFromRow(
row
)
);
}else{
markRecentlyClosedSymbol(
sym
);
}
changed =
true;
}

continue;

}

const key =
positionKeyFromRow(
row
);

if(
isRecentlyClosedKey(
key
)
){
continue;
}

const merged =
{
...(
rawPositionBySymbol.get(
key
) ||
{}
),
...row
};

if(
isClosedPositionRow(
merged
)
){

if(
removePositionByKey(
key
)
){
markRecentlyClosedKey(
key
);
changed =
true;
}

continue;

}

const size =
Number(
merged?.size ??
merged?.positionAmt ??
merged?.availableAmt ??
merged?.pa
);

if(
!Number.isFinite(
size
) ||
size ===
0 ||
String(
merged?.side ||
""
).trim() ===
""
){

if(
removePositionByKey(
key
)
){
changed =
true;
}

continue;

}

rawPositionBySymbol.set(
key,
merged
);

const mapped =
mapPositionRow(
merged
);

if(
!mapped
){

if(
removePositionByKey(
key
)
){
changed =
true;
}

continue;

}

const prev =
positionsBySymbol.get(
key
);

positionsBySymbol.set(
key,
preserveStopsFromPrev(
key,
mapped
)
);

if(
!prev ||
JSON.stringify(
prev
) !==
JSON.stringify(
positionsBySymbol.get(
key
)
)
){
changed =
true;
}

}

if(
changed
){
streamModules.invalidatePositionListCache?.();
/* Position delta only — do not clear SL/TP unless openOrders say so. */
patchStreamPositionStops({
allowClearStops:
false
});
emitPositions();
}

}

function applyOrderRows(
rows
){

let changed =
false;
let reconcile =
false;
let closedFromWs =
false;

for(
const row of rows ||
[]
){

const track =
trackRawOpenOrderRow(
row
);

if(
track?.removed &&
track.orderId &&
clearStreamStopByOrderId(
track.orderId
)
){
changed =
true;
}

const status =
String(
row?.orderStatus ||
row?.status ||
""
);
const sym =
normalizeSymbol(
row?.symbol
);

if(
tryInstantCloseFromOrder(
row
)
){
changed =
true;
closedFromWs =
true;
suppressAccountSeedOnce =
true;
streamModules.invalidatePositionListCache?.();
emitPositions();
}else if(
isFilledOrderStatus(
status
)
){

if(
applyOptimisticFillFromOrder(
row
)
){
changed =
true;
streamModules.invalidatePositionListCache?.();
emitPositions();
}

}

if(
isTerminalOrderStatus(
status
)
){

if(
!closedFromWs
){
reconcile =
true;

if(
isFullyFilledOrderStatus(
status
)
){
scheduleImmediatePositionRefresh();
}

}

}

const orderId =
String(
row?.orderId ||
""
);

if(
!orderId
){
continue;
}

const mapped =
mapOrderRow(
row
);

if(
!mapped
){

if(
ordersById.delete(
orderId
)
){
changed =
true;
}

}else{

const prev =
ordersById.get(
orderId
);

ordersById.set(
orderId,
mapped
);

if(
!prev ||
JSON.stringify(
prev
) !==
JSON.stringify(
mapped
)
){
changed =
true;
}

}

}

if(
changed
){
emitOrders();
}

/* Order book changed — cancelled SL/TP can clear; new stops can attach.
 * Empty raw map after a partial WS delta is not a full openOrders snapshot —
 * never authoritatively clear SL/TP here (seedFromRest does that). */
if(
patchStreamPositionStops({
allowClearStops:
false
})
){
emitPositions();
}

if(
reconcile &&
!closedFromWs
){
scheduleAccountReconcile(
RECONCILE_DEBOUNCE_MS
);
}

}

/** BingX private WS does not emit execution; stub for host compatibility. */
function applyExecutionRows(){

}

async function seedFromRest(){

if(
seedInflight
){
/* Another WS account/order event arrived mid-seed — run one more after. */
seedFollowUpNeeded =
true;
return seedInflight;
}

const seedGen =
streamGeneration;

const seedPromise =
(async()=>{

if(
!isBingxStreamLive(
seedGen
)
){
return;
}

if(
!getStreamStatus().configured
){
resetPositions(
[]
);
resetOrders(
[]
);
return;
}

try{
let softSkippedEmpty =
false;

const posResult =
await fetchPositionListRaw({
/* Stream seed must see exchange-side opens/closes — never the 2s list cache. */
forceRefresh:
true
});

if(
!isBingxStreamLive(
seedGen
)
){
return;
}

if(
posResult?.rateLimited
){
const backoffMs =
Math.max(
1500,
Math.min(
8000,
streamModules.getRateLimitBackoffMs?.() ||
2000
)
);
scheduleSeedRetry(
backoffMs
);
return;
}

if(
posResult?.ok
){

const nextPositions =
new Map();
const nextRaw =
new Map();

for(
const row of posResult.list ||
[]
){

const key =
positionKeyFromRow(
row
);

if(
!key
){
continue;
}

if(
isRecentlyClosedKey(
key
)
){
continue;
}

if(
isClosedPositionRow(
row
)
){
continue;
}

const mapped =
mapPositionRow(
row
);

if(
!mapped
){
continue;
}

nextRaw.set(
key,
row
);
nextPositions.set(
key,
mapped
);

}

/* Empty REST: soft-skip ONLY fresh optimistic opens (BingX lag after our
 * fill). Confirmed locals + empty = real close → clear immediately.
 * Never schedule retry mid-seed (seedInflight would swallow it). */
softSkippedEmpty =
false;

if(
nextPositions.size ===
0 &&
positionsBySymbol.size >
0
){

const now =
Date.now();
let keptOptimistic =
0;
let clearedConfirmed =
false;

for(
const [
key,
row
] of [
...positionsBySymbol.entries()
]
){

const freshOptimistic =
row?._optimistic &&
now -
Number(
row._optimisticAt ||
0
) <
OPTIMISTIC_PROTECT_MS;

if(
freshOptimistic
){
keptOptimistic +=
1;
continue;
}

positionsBySymbol.delete(
key
);
rawPositionBySymbol.delete(
key
);
clearedConfirmed =
true;

}

if(
keptOptimistic >
0
){
/* Always soft-skip while a fresh open exists. Protect window alone
 * ends the skip; do not force-clear via soft-skip cap (that caused
 * ~1–2s chart flicker after market entry). */
emptySeedSoftSkipCount +=
1;
softSkippedEmpty =
true;
bingxRestSeedDone =
true;

if(
clearedConfirmed
){
emitPositions();
}

}else{
softSkippedEmpty =
false;
}

}

if(
!softSkippedEmpty
){
emptySeedSoftSkipCount =
0;

/* Snapshot BEFORE clear — preserveStopsFromPrev reads the live map, so
 * clear-then-preserve was a no-op and wiped SL/TP on every seed (flicker
 * when allowClearStops re-enriched, permanent loss when it did not). */
const prevByKey =
new Map(
positionsBySymbol
);

const kept =
rebuildPositionsKeepingStops(
prevByKey,
nextPositions,
(
_key,
mapped
)=>
getStopAmendsForPosition(
mapped ||
{}
)
);

positionsBySymbol.clear();
rawPositionBySymbol.clear();

for(
const [
key,
row
] of nextRaw
){
rawPositionBySymbol.set(
key,
row
);
}

for(
const [
key,
merged
] of kept
){
positionsBySymbol.set(
key,
gateStreamStopsWithAmends(
prevByKey.get(
key
),
merged
)
);
}

/* Do not emit bare REST rows (stops=0) — wait for openOrders enrich below. */
bingxRestSeedDone =
true;
}

}

const ordResult =
await getOpenOrders({
forceRefresh:
true
});

if(
!isBingxStreamLive(
seedGen
)
){
return;
}

if(
ordResult?.rateLimited
){
const backoffMs =
Math.max(
1500,
Math.min(
8000,
streamModules.getRateLimitBackoffMs?.() ||
2000
)
);
/* Still push positions we have (with preserved stops) before retrying. */
if(
!softSkippedEmpty
){
emitPositions();
}

scheduleSeedRetry(
backoffMs
);
return;
}

if(
ordResult?.ok
){
resetOrders(
ordResult.orders
);

/* Use the fetch result, not getCachedOpenOrderRows — ACCOUNT/ORDER WS
 * invalidateOpenOrderRowsCache() can empty the shared cache between a
 * successful openOrders response and this read, which briefly cleared
 * SL/TP (allowClearStops) until the next seed. */
const rawRows =
Array.isArray(
ordResult.rows
)
? ordResult.rows
: streamModules.getCachedOpenOrderRows?.() ||
[];

resetRawOpenOrderRows(
rawRows
);

/* INVARIANT: seed never authoritatively clears SL/TP.
 * BingX position REST has no stops; openOrders is flaky. Clearing here
 * caused flicker; clear-then-preserve without snapshot wiped stops after
 * open. Cancels go through WS clearStreamStopByOrderId / cancel IPC. */
patchStreamPositionStops({
allowClearStops:
false
});

emitOrders();

}

/* One emit after positions + stops are consistent — avoids SL/TP blink. */
if(
!softSkippedEmpty
){
emitPositions();
}

if(
softSkippedEmpty
){
scheduleSeedRetry(
1200
);
}
}catch(
err
){
log.warn(
"trading stream seed:",
err.message
);
}

})();

seedInflight =
seedPromise;

try{
return await seedPromise;
}finally{
if(
seedInflight ===
seedPromise
){
seedInflight =
null;
}

if(
seedFollowUpNeeded &&
isBingxStreamLive(
seedGen
)
){
seedFollowUpNeeded =
false;
scheduleAccountReconcile(
50
);
}else{
seedFollowUpNeeded =
false;
}
}

}

function scheduleSeedRetry(
delayMs
){

if(
seedRetryTimer
){
clearTimeout(
seedRetryTimer
);
}

const waitMs =
Math.max(
0,
Number(
delayMs
) ||
0
);

seedRetryTimer =
setTimeout(
()=>{
seedRetryTimer =
null;
if(
!isBingxStreamLive()
){
return;
}
void seedFromRest();
},
waitMs
);

}

function clearReconnectTimer(){

if(
reconnectTimer
){
clearTimeout(
reconnectTimer
);
reconnectTimer =
null;
}

}

function scheduleReconnect(){

if(
reconnectTimer
){
return;
}

reconnectTimer =
setTimeout(
()=>{
reconnectTimer =
null;
reconnectDelayMs =
Math.min(
reconnectDelayMs *
2,
30000
);
startTradingStream();
},
reconnectDelayMs
);

}

function stopSocket(){

clearReconnectTimer();
stopExternalSyncPoll();

if(
socketCtl
){
socketCtl.close();
socketCtl =
null;
}

resetBingxRestSeedState();

}

function setTradingStreamTarget(
webContents
){

targetWebContents =
webContents ||
null;

}

function stopTradingStream(){

streamGeneration +=
1;
seedFollowUpNeeded =
false;
stopExternalSyncPoll();
stopSocket();
clearAllStopAmends();

if(
reconcileTimer
){
clearTimeout(
reconcileTimer
);
reconcileTimer =
null;
}

if(
delayedReconcileTimer
){
clearTimeout(
delayedReconcileTimer
);
delayedReconcileTimer =
null;
}

if(
seedRetryTimer
){
clearTimeout(
seedRetryTimer
);
seedRetryTimer =
null;
}

streamActiveExchangeId =
null;
seedInflight =
null;

positionsBySymbol.clear();
rawPositionBySymbol.clear();
ordersById.clear();
rawOpenOrderRowsById.clear();
reconnectDelayMs =
1000;

}

function replayTradingStream(){

emitPositions();
emitOrders();

}

function getTradingSnapshot(){

const orders =
[
...ordersById.values()
].sort(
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
exchangeId:
"bingx",
seedDone:
bingxRestSeedDone,
wsConnected,
streamHealth,
lastWsEventAt,
updatedAt:
Date.now(),
positions:[
...positionsBySymbol.values()
],
orders
};

}

function requestStreamSeed(){

scheduleAccountReconcile(
0
);
return {
ok:
true
};

}

function startTradingStream(){

if(
!getStreamStatus().configured
){
stopSocket();
streamActiveExchangeId =
null;
streamHealth =
"idle";
return;
}

const exchangeId =
"bingx";

if(
socketCtl &&
streamActiveExchangeId ===
exchangeId
){
return;
}

stopSocket();
streamActiveExchangeId =
exchangeId;
streamHealth =
"connecting";
wsConnected =
false;

socketCtl =
streamModules.connectPrivateWs({

onReady(){

reconnectDelayMs =
1000;
wsConnected =
true;
streamHealth =
"live";
markWsEvent();
log.info(
"trading stream: subscribed position+order"
);
/* One coalesced seed after WS is up — not before. */
void seedFromRest();
startExternalSyncPoll();

},

onTopic(
topic,
rows
){

markWsEvent();

if(
topic ===
"position"
){
applyPositionRows(
rows
);
}else if(
topic ===
"order"
){
applyOrderRows(
rows
);
}else if(
topic ===
"account"
){

if(
suppressAccountSeedOnce
){
suppressAccountSeedOnce =
false;
return;
}

/* External open/close often arrives as balance-only ACCOUNT_UPDATE (no a.P).
 * Invalidate caches and REST-confirm quickly — do not wait on stale 2s list. */
streamModules.invalidatePositionListCache?.();
streamModules.invalidateOpenOrderRowsCache?.();
scheduleAccountReconcile(
rows?.hasPositions
? RECONCILE_DEBOUNCE_MS
: 100
);

}else if(
topic ===
"execution"
){
applyExecutionRows();
}

},

onDisconnect(){

log.warn(
"trading stream: disconnected, reconnecting…"
);
wsConnected =
false;
streamHealth =
"reconnecting";
stopSocket();
scheduleReconnect();

}

});

/* Fallback seed if WS never becomes ready quickly. */
setTimeout(
()=>{
if(
!bingxRestSeedDone
){
void seedFromRest();
}

if(
!externalSyncTimer &&
streamActiveExchangeId
){
startExternalSyncPoll();
}
},
2500
);

}

module.exports =
{
setTradingStreamTarget,
startTradingStream,
stopTradingStream,
seedFromRest,
replayTradingStream,
getTradingSnapshot,
requestStreamSeed,
removeStreamOrder,
removeStreamPosition,
upsertStreamPosition
};
