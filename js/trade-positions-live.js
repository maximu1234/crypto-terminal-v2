/**
 * Live PnL по mark price. Сокет берётся у активной биржи.
 */
import {
subscribeMarketTicker
} from "./market-ws.js?v=a0b26600";

import {
EXCHANGE_CHANGED_EVENT
} from "./exchanges/context.js?v=16fdeacc";

import {
getAllCachedPositions,
applyLiveMarkPrice
} from "./trade-positions-cache.js?v=86b0d2d6";

const unsubBySymbol =
new Map();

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

function syncTickerSubscriptions(){

const wanted =
new Set();

for(
const row of getAllCachedPositions()
){

const sym =
normalizeSymbol(
row?.symbol
);

if(
sym
){
wanted.add(
sym
);
}

}

for(
const [
sym,
unsub
] of unsubBySymbol
){

if(
!wanted.has(
sym
)
){
unsub?.();
unsubBySymbol.delete(
sym
);
}

}

for(
const sym of wanted
){

if(
unsubBySymbol.has(
sym
)
){
continue;
}

const unsub =
subscribeMarketTicker(
sym,
tick=>{

const mark =
Number(
tick?.markPrice
);

if(
!Number.isFinite(
mark
) ||
mark <=
0
){
return;
}

applyLiveMarkPrice(
sym,
mark
);

}
);

unsubBySymbol.set(
sym,
unsub
);

}

}

export function initTradePositionsLive(){

if(
!document.body.classList.contains(
"trade-page"
)
){
return ()=>{};
}

const onPositionsChange =
()=>{
syncTickerSubscriptions();
};

window.addEventListener(
"trade-stream-positions",
onPositionsChange
);

window.addEventListener(
"trade-open-positions-changed",
onPositionsChange
);

const onExchangeChange =
()=>{
for(
const unsub of unsubBySymbol.values()
){
unsub?.();
}
unsubBySymbol.clear();
syncTickerSubscriptions();
};

window.addEventListener(
EXCHANGE_CHANGED_EVENT,
onExchangeChange
);

syncTickerSubscriptions();

return ()=>{
window.removeEventListener(
"trade-stream-positions",
onPositionsChange
);

window.removeEventListener(
"trade-open-positions-changed",
onPositionsChange
);

window.removeEventListener(
EXCHANGE_CHANGED_EVENT,
onExchangeChange
);

for(
const unsub of unsubBySymbol.values()
){
unsub?.();
}

unsubBySymbol.clear();

};

}
