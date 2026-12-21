"use strict";

/** Max age of open fills relative to close for diary open/duration matching. */
const EXEC_HISTORY_MAX_LOOKBACK_MS =
180 *
24 *
60 *
60 *
1000;

function executionKey(
ex
){

return ex.execId ||
[
ex.execTimeMs,
ex.side,
ex.execQty,
ex.execPrice,
ex.orderId
].join(
"|"
);

}

function sumExecQty(
fills
){

return fills.reduce(
(
sum,
fill
)=>
sum +
(
Number(
fill.execQty
) ||
0
),
0
);

}

function entryPriceMatchesAvg(
vwap,
avgEntry
){

if(
!(
avgEntry >
0
) ||
!(
vwap >
0
)
){
return true;
}

return Math.abs(
vwap -
avgEntry
) /
avgEntry <=
0.002;

}

function pickOpenFillsByQtyAndEntry(
candidatesNewestFirst,
targetQty,
avgEntryPrice
){

let fallback =
null;

for(
let i =
0;
i <
candidatesNewestFirst.length;
i++
){

const first =
candidatesNewestFirst[
i
];

if(
!(
first.execQty >
0
)
){
continue;
}

let need =
targetQty;
const selected =
[];

for(
let j =
i;
j <
candidatesNewestFirst.length;
j++
){

const ex =
candidatesNewestFirst[
j
];

if(
!(
ex.execQty >
0
)
){
continue;
}

selected.push(
ex
);
need -=
ex.execQty;

if(
need <=
1e-8
){

const vwap =
weightedAvgPrice(
selected
);
const oldestFirst =
[
...selected
].reverse();

if(
!fallback
){
fallback =
oldestFirst;
}

if(
entryPriceMatchesAvg(
vwap,
avgEntryPrice
)
){
return oldestFirst;
}

break;

}

}

}

return fallback ||
[];

}

function collectOpenFills(
trade,
pool,
exits,
targetQty,
{
wide = false
} = {}
){

const openSide =
trade.side ===
"long"
? "Buy"
: "Sell";
const closeMs =
Number(
trade.closeTimeMs
);
const openMs =
Number(
trade.openTimeMs
);
const avgEntryPrice =
Number(
trade.avgEntryPrice
) ||
0;
const exitKeys =
new Set(
exits.map(
executionKey
)
);
const durationLookback =
Math.max(
closeMs -
openMs +
60000,
5 *
60 *
1000
);
const lookbackMs =
Math.max(
wide
? EXEC_HISTORY_MAX_LOOKBACK_MS
: durationLookback,
avgEntryPrice >
0
? EXEC_HISTORY_MAX_LOOKBACK_MS
: durationLookback
);
const minTime =
closeMs -
lookbackMs;

const candidates =
pool
.filter(
ex=>
ex.side ===
openSide &&
!exitKeys.has(
executionKey(
ex
)
) &&
ex.execTimeMs <=
closeMs +
2000 &&
ex.execTimeMs >=
minTime
)
.sort(
(
a,
b
)=>
b.execTimeMs -
a.execTimeMs
);

return pickOpenFillsByQtyAndEntry(
candidates,
targetQty,
avgEntryPrice
);

}

function weightedAvgPrice(
fills
){

let sumQty =
0;
let sumVal =
0;

for(
const fill of
fills
){

const qty =
Number(
fill.execQty
) ||
0;
const price =
Number(
fill.execPrice
) ||
0;

if(
qty <=
0 ||
price <=
0
){
continue;
}

sumQty +=
qty;
sumVal +=
qty *
price;

}

return sumQty >
0
? sumVal /
sumQty
: 0;

}

function matchTradeExecutions(
trade,
allExecutions
){

const symbol =
String(
trade.symbol ||
""
).toUpperCase();
const qty =
Number(
trade.qty
) ||
0;
const positionSide =
trade.side;
const closeSide =
positionSide ===
"long"
? "Sell"
: "Buy";
const openSide =
positionSide ===
"long"
? "Buy"
: "Sell";

const closeMs =
Number(
trade.closeTimeMs
);
const openMs =
Number(
trade.openTimeMs
);
const closeOrderId =
String(
trade.orderId ||
""
);

const pool =
allExecutions
.filter(
ex=>
ex.symbol ===
symbol &&
ex.execTimeMs <=
closeMs +
120000 &&
ex.execTimeMs >=
closeMs -
EXEC_HISTORY_MAX_LOOKBACK_MS
)
.sort(
(
a,
b
)=>
a.execTimeMs -
b.execTimeMs
);

let exits =
[];

if(
closeOrderId
){
exits =
pool.filter(
ex=>
ex.side ===
closeSide &&
ex.orderId ===
closeOrderId
);
}

if(
!exits.length
){

const candidates =
pool
.filter(
ex=>
ex.side ===
closeSide &&
ex.execTimeMs <=
closeMs +
5000
)
.sort(
(
a,
b
)=>
b.execTimeMs -
a.execTimeMs
);

let need =
qty;

if(
need <=
0
){
exits =
candidates.filter(
ex=>
Math.abs(
ex.execTimeMs -
closeMs
) <
5000
);
}else{

for(
const ex of
candidates
){

if(
need <=
1e-8
){
break;
}

exits.push(
ex
);
need -=
ex.execQty;

}

exits.reverse();

}

}

let entries =
[];

const exitQty =
sumExecQty(
exits
);
const targetQty =
Math.max(
qty,
exitQty
);

if(
targetQty >
0
){

entries =
collectOpenFills(
trade,
pool,
exits,
targetQty
);

if(
!entries.length
){

entries =
collectOpenFills(
trade,
allExecutions.filter(
ex=>
ex.symbol ===
symbol &&
ex.execTimeMs <=
closeMs +
2000 &&
ex.execTimeMs >=
closeMs -
EXEC_HISTORY_MAX_LOOKBACK_MS
),
exits,
targetQty,
{
wide:
true
}
);

}

}

const executions =
[
...entries,
...exits
].sort(
(
a,
b
)=>
a.execTimeMs -
b.execTimeMs
);

const avgEntryPrice =
weightedAvgPrice(
entries
) ||
Number(
trade.avgEntryPrice
) ||
0;
const avgExitPrice =
weightedAvgPrice(
exits
) ||
Number(
trade.avgExitPrice
) ||
0;

return {
entries,
exits,
executions,
avgEntryPrice,
avgExitPrice
};

}


module.exports = {
  EXEC_HISTORY_MAX_LOOKBACK_MS,
  executionKey,
  sumExecQty,
  weightedAvgPrice,
  pickOpenFillsByQtyAndEntry,
  collectOpenFills,
  matchTradeExecutions
};
