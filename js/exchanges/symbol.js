/**
 * Нормализация символов между биржами (внутренний ключ — BTCUSDT).
 */
import {
isDominanceSymbol
} from "../dominance-series.js?v=bcc36c21";

export function toCanonicalSymbol(
raw
){

const s =
String(
raw ||
""
).trim().toUpperCase();

if(
!s
){
return "";
}

return s.replace(
/-/g,
""
);

}

/**
 * SECID Мосбиржи — дефисы значимы (VEON-RX ≠ VEONRX).
 */
export function toMoexSymbol(
raw
){

return String(
raw ||
""
).trim().toUpperCase();

}

/** Внутренний ключ linear USDT (без USDC и прочих quote). */
export function isUsdtMarginedSymbol(
canonical
){

const sym =
toCanonicalSymbol(
canonical
);

return (
sym.length >
4 &&
sym.endsWith(
"USDT"
)
);

}

export function toBingxSymbol(
canonical
){

const s =
toCanonicalSymbol(
canonical
);

if(
!s
){
return "";
}

if(
s.endsWith(
"USDT"
) &&
s.length >
4
){
return `${s.slice(
0,
-4
)}-USDT`;
}

if(
s.endsWith(
"USDC"
) &&
s.length >
4
){
return `${s.slice(
0,
-4
)}-USDC`;
}

return s;

}

export function formatExchangeDisplayLabel(
exchangeId,
canonical
){

const raw =
String(
canonical ||
""
).trim().toUpperCase();

if(
isDominanceSymbol(
raw
)
){
return raw;
}

const sym =
toCanonicalSymbol(
canonical
);

if(
!sym
){
return "";
}

if(
exchangeId ===
"bybit"
){
return `${sym}.P`;
}

if(
exchangeId ===
"moex"
){
return sym;
}

return sym;

}
