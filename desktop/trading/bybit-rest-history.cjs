/**
 * Bybit execution / closed-PnL history for diary and terminal.
 */
const {
EXEC_HISTORY_MAX_LOOKBACK_MS,
executionKey,
sumExecQty,
weightedAvgPrice,
pickOpenFillsByQtyAndEntry,
matchTradeExecutions
} =
require(
"./bybit-diary-match.cjs"
);
const {
privateGet
} =
require(
"./bybit-rest-http.cjs"
);
const {
stripSymbolSuffix
} =
require(
"./bybit-rest-symbol.cjs"
);

function parseBybitTimeMs(
raw
){

const n =
Number(
raw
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

if(
n <
1e12
){
return Math.round(
n *
1000
);
}

return Math.round(
n
);

}

function closedPnlPositionSide(
closeSide
){

return String(
closeSide ||
""
).toLowerCase() ===
"sell"
? "long"
: "short";

}

function mapExecutionRow(
row
){

if(
!row
){
return null;
}

const execTimeMs =
parseBybitTimeMs(
row.execTime
);

if(
!execTimeMs
){
return null;
}

return {
symbol:
stripSymbolSuffix(
row.symbol
).toUpperCase(),
execTimeMs,
side:
String(
row.side ||
""
),
execQty:
Number(
row.execQty
) ||
0,
execPrice:
Number(
row.execPrice
) ||
0,
execFee:
Number(
row.execFee
) ||
0,
execValue:
Number(
row.execValue
) ||
0,
orderId:
String(
row.orderId ||
""
),
feeRate:
Number(
row.feeRate
) ||
0,
execId:
String(
row.execId ||
""
)
};

}

async function getExecutionHistory(
options =
{}
){

const startTime =
options.startTime;
const endTime =
options.endTime;
const executions =
[];
let cursor =
"";

for(
let page =
0;
page <
40;
page++
){

const query =
{
category:
"linear",
limit:
"100"
};

if(
startTime !=
null
){
query.startTime =
String(
startTime
);
}

if(
endTime !=
null
){
query.endTime =
String(
endTime
);
}

const symbol =
stripSymbolSuffix(
options.symbol
);

if(
symbol
){
query.symbol =
symbol;
}

if(
cursor
){
query.cursor =
cursor;
}

const result =
await privateGet(
"/v5/execution/list",
query
);

if(
!result.ok
){

if(
executions.length
){
return {
ok:
true,
executions
};
}

return result;

}

const list =
result.data?.result?.list;

if(
Array.isArray(
list
)
){

for(
const row of
list
){

const mapped =
mapExecutionRow(
row
);

if(
mapped
){
executions.push(
mapped
);
}

}

}

const next =
result.data?.result?.nextPageCursor;

if(
!next ||
next ===
cursor
){
break;
}

cursor =
next;

}

return {
ok:
true,
executions
};

}

function inferOpenTimeMs(
closedRow,
executions
){

const closeMs =
parseBybitTimeMs(
closedRow.updatedTime
);

const symbol =
stripSymbolSuffix(
closedRow.symbol
).toUpperCase();

const qty =
Number(
closedRow.closedSize
) ||
Number(
closedRow.qty
) ||
0;

const avgEntryPrice =
Number(
closedRow.avgEntryPrice
) ||
0;

if(
!closeMs ||
!symbol ||
qty <=
0
){
return null;
}

const closeSide =
String(
closedRow.side ||
""
);
const openSide =
closeSide ===
"Buy"
? "Sell"
: "Buy";

const candidates =
executions
.filter(
ex=>
ex.symbol ===
symbol &&
ex.side ===
openSide &&
ex.execQty >
0 &&
ex.execTimeMs <=
closeMs &&
ex.execTimeMs >=
closeMs -
EXEC_HISTORY_MAX_LOOKBACK_MS
)
.sort(
(
a,
b
)=>
b.execTimeMs -
a.execTimeMs
);

const picked =
pickOpenFillsByQtyAndEntry(
candidates,
qty,
avgEntryPrice
);

if(
!picked.length
){
return null;
}

return picked[
0
].execTimeMs;

}

async function getTradeDiaryDetail(
options =
{}
){

const symbol =
String(
options.symbol ||
""
).toUpperCase();
const openTimeMs =
Number(
options.openTimeMs
);
const closeTimeMs =
Number(
options.closeTimeMs
);

if(
!symbol ||
!Number.isFinite(
openTimeMs
) ||
!Number.isFinite(
closeTimeMs
)
){
return {
ok:
false,
message:
"Некорректные параметры сделки"
};
}

const execResult =
await fetchExecutionHistoryRange(
Math.max(
0,
closeTimeMs -
EXEC_HISTORY_MAX_LOOKBACK_MS
),
closeTimeMs +
60 *
1000,
symbol
);

if(
!execResult.ok
){
return execResult;
}

const trade =
{
symbol,
openTimeMs,
closeTimeMs,
side:
options.side,
qty:
options.qty,
orderId:
options.orderId,
avgEntryPrice:
options.avgEntryPrice,
avgExitPrice:
options.avgExitPrice
};

const matched =
matchTradeExecutions(
trade,
execResult.executions ||
[]
);

const entryOpenMs =
matched.entries?.length
? Number(
matched.entries[
0
].execTimeMs
)
: openTimeMs;
const resolvedOpenMs =
Number.isFinite(
entryOpenMs
) &&
entryOpenMs >
0 &&
entryOpenMs <
closeTimeMs
? entryOpenMs
: openTimeMs;

return {
ok:
true,
...matched,
openTimeMs:
resolvedOpenMs,
closeTimeMs,
durationMs:
Math.max(
0,
closeTimeMs -
resolvedOpenMs
),
side:
options.side
};

}

function mapClosedPnlRow(
row,
executions =
[]
){

if(
!row
){
return null;
}

const closedPnl =
Number(
row.closedPnl
);

if(
!Number.isFinite(
closedPnl
)
){
return null;
}

const cumEntryValue =
Number(
row.cumEntryValue
) ||
0;
const openFee =
Number(
row.openFee
) ||
0;
const closeFee =
Number(
row.closeFee
) ||
0;
const closeTimeMs =
parseBybitTimeMs(
row.updatedTime
);

if(
!closeTimeMs
){
return null;
}

const inferredOpen =
inferOpenTimeMs(
row,
executions
);
const recordCreated =
parseBybitTimeMs(
row.createdTime
);

let openTimeMs =
inferredOpen ||
(
recordCreated &&
recordCreated <
closeTimeMs
? recordCreated
: null
);

if(
!openTimeMs
){
openTimeMs =
closeTimeMs;
}

let durationMs =
Math.max(
0,
closeTimeMs -
openTimeMs
);

if(
durationMs <
1000 &&
openTimeMs <
closeTimeMs
){
durationMs =
closeTimeMs -
openTimeMs;
}

return {
symbol:
stripSymbolSuffix(
row.symbol
),
closeTimeMs,
openTimeMs,
durationMs,
pnlUsd:
closedPnl,
pnlPct:
cumEntryValue >
0
? (
closedPnl /
cumEntryValue
) *
100
: 0,
commissionUsd:
openFee +
closeFee,
side:
closedPnlPositionSide(
row.side
),
qty:
Number(
row.closedSize
) ||
Number(
row.qty
) ||
(
Number(
row.avgEntryPrice
) >
0 &&
Number(
row.cumEntryValue
) >
0
? Number(
row.cumEntryValue
) /
Number(
row.avgEntryPrice
)
: 0
),
avgEntryPrice:
Number(
row.avgEntryPrice
) ||
0,
avgExitPrice:
Number(
row.avgExitPrice
) ||
0,
leverage:
Math.max(
1,
Math.min(
200,
Math.round(
Number(
row.leverage
) ||
0
)
) ||
1
),
orderId:
String(
row.orderId ||
""
)
};

}

const BYBIT_QUERY_MAX_MS =
7 *
24 *
60 *
60 *
1000;

function closedPnlRequestLimit(
options
){

const raw =
Number(
options?.limit
);

if(
!Number.isFinite(
raw
) ||
raw <=
0
){
return 0;
}

return Math.min(
100,
Math.floor(
raw
)
);

}

function chunkTimeRange(
startMs,
endMs,
maxWindowMs =
BYBIT_QUERY_MAX_MS
){

const chunks =
[];

if(
!Number.isFinite(
startMs
) ||
!Number.isFinite(
endMs
) ||
endMs <
startMs
){
return chunks;
}

let cursor =
startMs;

while(
cursor <=
endMs
){

const chunkEnd =
Math.min(
cursor +
maxWindowMs -
1,
endMs
);
chunks.push({
startMs:
cursor,
endMs:
chunkEnd
});
cursor =
chunkEnd +
1;

}

return chunks;

}

function tradeHistoryKey(
trade
){

return `${trade.symbol}-${trade.closeTimeMs}-${trade.orderId ||
""}`;

}

async function fetchExecutionHistoryRange(
startMs,
endMs,
symbol =
null
){

if(
startMs ==
null ||
endMs ==
null
){
return getExecutionHistory({
startTime:
startMs,
endTime:
endMs,
symbol
});
}

const merged =
[];
const seen =
new Set();

for(
const chunk of
chunkTimeRange(
startMs,
endMs
)
){

const result =
await getExecutionHistory({
startTime:
chunk.startMs,
endTime:
chunk.endMs,
symbol
});

if(
!result.ok
){

if(
merged.length
){
break;
}

return result;

}

for(
const ex of
result.executions ||
[]
){

const key =
executionKey(
ex
);

if(
seen.has(
key
)
){
continue;
}

seen.add(
key
);
merged.push(
ex
);

}

}

return {
ok:
true,
executions:
merged
};

}

async function getSymbolExecutionHistory(
options =
{}
){

const symbol =
stripSymbolSuffix(
options.symbol
);

if(
!symbol
){
return {
ok:
false,
message:
"symbol required"
};
}

const startTime =
options.startTime !=
null
? Number(
options.startTime
)
: null;
const endTime =
options.endTime !=
null
? Number(
options.endTime
)
: Date.now();

if(
startTime !=
null &&
Number.isFinite(
startTime
)
){

const effectiveStart =
Math.max(
startTime,
endTime -
EXEC_HISTORY_MAX_LOOKBACK_MS
);

const result =
await fetchExecutionHistoryRange(
effectiveStart,
endTime,
null
);

if(
!result.ok
){
return result;
}

return {
ok:
true,
executions:
filterExecutionsBySymbol(
result.executions,
symbol
)
};

}

const lookbackStart =
endTime -
EXEC_HISTORY_MAX_LOOKBACK_MS;
const result =
await getExecutionHistory({
startTime:
lookbackStart,
endTime
});

if(
!result.ok
){
return result;
}

return {
ok:
true,
executions:
filterExecutionsBySymbol(
result.executions,
symbol
)
};

}

function filterExecutionsBySymbol(
executions,
symbol
){

const want =
stripSymbolSuffix(
symbol
).toUpperCase();

if(
!want ||
!Array.isArray(
executions
)
){
return [];
}

return executions.filter(
ex=>
stripSymbolSuffix(
ex?.symbol
).toUpperCase() ===
want
);

}

async function fetchClosedPnlPaged(
startTime,
endTime,
executions,
pagedOptions =
{}
){

const trades =
[];
let cursor =
"";

const symbolFilter =
stripSymbolSuffix(
pagedOptions.symbol
);
const requestLimit =
closedPnlRequestLimit(
pagedOptions
);
const pageLimit =
requestLimit ||
100;

for(
let page =
0;
page <
40;
page++
){

const query =
{
category:
"linear",
limit:
String(
pageLimit
)
};

if(
startTime !=
null
){
query.startTime =
String(
startTime
);
}

if(
endTime !=
null
){
query.endTime =
String(
endTime
);
}

if(
cursor
){
query.cursor =
cursor;
}

if(
symbolFilter
){
query.symbol =
symbolFilter;
}

const result =
await privateGet(
"/v5/position/closed-pnl",
query
);

if(
!result.ok
){

if(
trades.length
){
return {
ok:
true,
trades
};
}

return result;

}

const list =
result.data?.result?.list;

if(
Array.isArray(
list
)
){

for(
const row of
list
){

const mapped =
mapClosedPnlRow(
row,
executions
);

if(
mapped
){
trades.push(
mapped
);
}

}

}

if(
requestLimit &&
trades.length >=
requestLimit
){
break;
}

const next =
result.data?.result?.nextPageCursor;

if(
!next ||
next ===
cursor
){
break;
}

cursor =
next;

}

return {
ok:
true,
trades:
requestLimit
? trades.slice(
0,
requestLimit
)
: trades
};

}

async function fetchRecentClosedPnl(
limit,
endTime,
executions,
pagedOpts
){

const endMs =
endTime !=
null
? Number(
endTime
)
: Date.now();
const lookbackMs =
90 *
24 *
60 *
60 *
1000;
const oldest =
Math.max(
0,
endMs -
lookbackMs
);
const merged =
[];
const seen =
new Set();
let cursorEnd =
endMs;

while(
merged.length <
limit &&
cursorEnd >
oldest
){

const cursorStart =
Math.max(
oldest,
cursorEnd -
BYBIT_QUERY_MAX_MS
);
const result =
await fetchClosedPnlPaged(
cursorStart,
cursorEnd,
executions,
{
...pagedOpts,
limit
}
);

if(
!result.ok
){

if(
merged.length
){
break;
}

return result;

}

for(
const trade of
result.trades ||
[]
){

const key =
tradeHistoryKey(
trade
);

if(
seen.has(
key
)
){
continue;
}

seen.add(
key
);
merged.push(
trade
);

}

cursorEnd =
cursorStart;

}

merged.sort(
(
a,
b
)=>
b.closeTimeMs -
a.closeTimeMs
);

return {
ok:
true,
trades:
merged.slice(
0,
limit
)
};

}

async function fetchClosedPnlChunkedParallel(
startTime,
endTime,
executions,
pagedOpts,
concurrency =
8
){

const chunks =
chunkTimeRange(
startTime,
endTime
);

if(
!chunks.length
){
return {
ok:
true,
trades:
[]
};
}

const merged =
[];
const seen =
new Set();
let hardError =
null;

for(
let i =
0;
i <
chunks.length;
i +=
concurrency
){

const slice =
chunks.slice(
i,
i +
concurrency
);
const results =
await Promise.all(
slice.map(
chunk=>
fetchClosedPnlPaged(
chunk.startMs,
chunk.endMs,
executions,
pagedOpts
)
)
);

for(
const result of
results
){

if(
!result.ok
){

if(
merged.length
){
continue;
}

hardError =
result;
continue;
}

for(
const trade of
result.trades ||
[]
){

const key =
tradeHistoryKey(
trade
);

if(
seen.has(
key
)
){
continue;
}

seen.add(
key
);
merged.push(
trade
);

}

}

}

if(
hardError &&
!merged.length
){
return hardError;
}

merged.sort(
(
a,
b
)=>
b.closeTimeMs -
a.closeTimeMs
);

return {
ok:
true,
trades:
merged
};

}

async function getClosedPnlHistory(
options =
{}
){

const startTime =
options.startTime;
const endTime =
options.endTime;
const skipExecutions =
options.skipExecutions ===
true;
const parallelChunks =
options.parallelChunks ===
true;
const symbolFilter =
stripSymbolSuffix(
options.symbol
);
const requestLimit =
closedPnlRequestLimit(
options
);
const pagedOpts =
{
...(
symbolFilter
? {
symbol:
symbolFilter
}
: {}
),
...(
requestLimit
? {
limit:
requestLimit
}
: {}
)
};

const execLookbackMs =
EXEC_HISTORY_MAX_LOOKBACK_MS;
let execResult;

if(
startTime !=
null &&
!skipExecutions
){

execResult =
await fetchExecutionHistoryRange(
Math.max(
0,
startTime -
execLookbackMs
),
endTime !=
null
? endTime
: Date.now(),
symbolFilter ||
null
);

}else{

execResult =
{
ok:
true,
executions:
[]
};

}

const executions =
execResult.ok &&
Array.isArray(
execResult.executions
)
? execResult.executions
: [];

if(
requestLimit &&
startTime ==
null
){
return fetchRecentClosedPnl(
requestLimit,
endTime,
executions,
pagedOpts
);
}

if(
startTime ==
null ||
endTime ==
null ||
endTime -
startTime <=
BYBIT_QUERY_MAX_MS
){
const page =
await fetchClosedPnlPaged(
startTime,
endTime,
executions,
pagedOpts
);

if(
!page.ok ||
!requestLimit
){
return page;
}

return {
...page,
trades:
(
page.trades ||
[]
).slice(
0,
requestLimit
)
};

}

const merged =
[];
const seen =
new Set();

if(
parallelChunks
){

return fetchClosedPnlChunkedParallel(
startTime,
endTime,
executions,
pagedOpts
);

}

for(
const chunk of
chunkTimeRange(
startTime,
endTime
)
){

const result =
await fetchClosedPnlPaged(
chunk.startMs,
chunk.endMs,
executions,
pagedOpts
);

if(
!result.ok
){

if(
merged.length
){
return {
ok:
true,
trades:
merged.sort(
(
a,
b
)=>
b.closeTimeMs -
a.closeTimeMs
)
};
}

return result;

}

for(
const trade of
result.trades ||
[]
){

const key =
tradeHistoryKey(
trade
);

if(
seen.has(
key
)
){
continue;
}

seen.add(
key
);
merged.push(
trade
);

}

}

merged.sort(
(
a,
b
)=>
b.closeTimeMs -
a.closeTimeMs
);

return {
ok:
true,
trades:
merged
};

}


module.exports = {
getClosedPnlHistory,
getTradeDiaryDetail,
getSymbolExecutionHistory,
inferOpenTimeMs,
matchTradeExecutions,
mapClosedPnlRow,
EXEC_HISTORY_MAX_LOOKBACK_MS
};
