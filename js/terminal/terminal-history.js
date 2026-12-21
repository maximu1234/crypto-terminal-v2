import {
btcQuoteCoversCandles,
ensureBtcQuoteCandles,
forgetBtcQuoteCandles,
isBtcQuoteActive,
lastOhlcClose,
setBtcQuoteActive,
syncBtcQuoteLive,
quoteCandlesToBtc
} from "../chart/btc-quote.js?v=138019fd";

import {
chartHistoryNeedsReload,
chartHistoryPriceSplit
} from "../kline-history-pages.js?v=6406aee5";

import {
isDominanceSymbol
} from "../dominance-series.js?v=bcc36c21";

import {
stopTerminalReplay,
isTerminalReplayActive
} from "./terminal-replay.js?v=5a697640";

import {
bumpVisibleRangeRestoreGeneration,
isIndicatorSettingsModalOpen,
isPreservingVisibleLogicalRange,
isTerminalHistoryLazyLoadSuppressed,
noteHealthyVisibleLogicalRange
} from "../chart-visible-range.js?v=543a2459";

import {
marketMap
} from "./terminal-state.js?v=4747a92f";

import {
alignCandlesToTradePrice,
rebaseMergedCandles
} from "../chart/kline-trade-scale.js?v=3b0f786d";

function listedTradePrice(
symbol
){

const raw =
String(
symbol ||
""
);
const candidates =
[
raw,
raw.replace(
/\.P$/i,
""
),
raw.endsWith(
".P"
)
? raw
: `${raw}.P`
];

for(
const key of candidates
){

const px =
Number(
marketMap.get(
key
)?.price
);

if(
px >
0
){
return px;
}

}

return 0;

}

/**
 * Closure slice. `host` is the surrounding function's bindings.
 */
export async function loadSymbol(host, symbol){

stopTerminalReplay({
restore: false
});

if(
symbol !==
host.currentSymbol
){
host.rememberTerminalHistory(
host.currentSymbol,
host.currentTF
);
}

if(
host.viewportSettleRaf.value
){

cancelAnimationFrame(
host.viewportSettleRaf.value
);

host.viewportSettleRaf.value =
0;

}

const loadSeq = ++host.symbolLoadSeq;
host.historyExhausted =
false;
host.historyLoadingOlder =
false;

host.disconnectKlineStream();
host.stopLivePriceFallbacks();
host.coinsState().chartCandlesSymbol =
"";
host.chartSwitchVeil.startChartSwitchVeil();
host.initialHistoryReady =
null;
host.markTerminalRsiPending(
loadSeq,
()=>{
const finish =
()=>{

if(
loadSeq !==
host.symbolLoadSeq
){
return;
}

host.chartSwitchVeil.finishChartSwitchVeil(
loadSeq
);

};
const ready =
host.initialHistoryReady;

if(
ready &&
typeof ready.then ===
"function"
){
void Promise.race(
[
ready,
new Promise(
resolve=>{
setTimeout(
resolve,
8000
);
}
)
]
).then(
finish,
finish
);
return;
}

finish();
}
);
host.setChartLayoutReady(
false
);
host.dispatchChartSwitchStart(
symbol,
loadSeq
);

host.chartCrosshairLink?.clearLinked?.();

try{
host.chart.clearCrosshairPosition();
}catch{
/* ignore */
}

try{
host.rsiChart?.clearCrosshairPosition();
}catch{
/* ignore */
}

host.currentSymbol = symbol;
host.setCoinsChartSymbol(symbol);
host.highlightActiveSymbol();
host.syncCoinsChartTurnover24(
symbol
);

if(
host.isTradePage
){
void import(
"../trade-volume-presets.js?v=b9a5d136"
).then(
({
switchTradeVolumeSymbol
})=>{
switchTradeVolumeSymbol(
symbol
);
}
).catch(
()=>{
/* ignore */
}
);
}

host.persistCoinsPrefs();

host.setCoinsChartStatus(
`Загрузка ${host.formatCoinsSymbolLabel(symbol)}…`,
true
);

try{

const cached =
host.peekHistoryCache(
host.getActiveExchangeId(),
symbol,
host.currentTF
);
let nextCandles =
[];
let fromCache =
false;

if(
cached &&
(
cached.candles.length >=
host.TERMINAL_VISIBLE_BARS ||
cached.coversVisible
) &&
!terminalHistoryBroken(
host,
cached.candles,
host.currentTF
)
){
nextCandles =
cached.candles.slice();
fromCache =
true;
}else{
nextCandles =
await loadVisibleTerminalHistory(host, 
symbol,
host.currentTF,
loadSeq
);

if(
nextCandles ==
null ||
loadSeq !==
host.symbolLoadSeq
){
return;
}

}

if(
terminalHistoryBroken(
host,
nextCandles,
host.currentTF
)
){
const fresh =
await loadVisibleTerminalHistory(host, 
symbol,
host.currentTF,
loadSeq
);
if(
loadSeq !==
host.symbolLoadSeq
){
return;
}
if(
fresh?.length
){
nextCandles =
fresh;
fromCache =
false;
}
}

host.candles = nextCandles;
alignCandlesToTradePrice(
host.candles,
listedTradePrice(
symbol
)
);

if(
host.candles.length &&
isBtcQuoteActive() &&
!isDominanceSymbol(
symbol
)
){
const btcOk =
await ensureBtcQuoteCandles(
host,
{
coverFrom:
host.candles[0]?.time
}
);
if(
loadSeq !==
host.symbolLoadSeq
){
return;
}
if(!btcOk){
setBtcQuoteActive(
false
);
}
syncBtcQuoteLive(
host.currentTF
);
}

host.coinsState().chartCandlesSymbol =
host.candles.length
? symbol
: "";
host.historyExhausted =
fromCache
? (
nextCandles.length >=
host.getTerminalHistoryDepth() ||
nextCandles.length <
host.TERMINAL_VISIBLE_BARS
)
: (
!nextCandles.length ||
nextCandles.length <
host.TERMINAL_VISIBLE_BARS
);

if(
!host.candles.length &&
(
isDominanceSymbol(
symbol
) ||
host.isActiveRealtimeMarketDataset(
host.currentDataset
)
)
){

void import("../bybit-network-ui.js?v=5624dda3").then(m=>{
m.showBybitNetworkIssue(
new Error(
isDominanceSymbol(
symbol
)
? "Не удалось загрузить график доминации"
: `История свечей ${host.getActiveExchangeDefinition().name} пуста`
)
);
});

host.setChartLayoutReady(
true
);
host.revealTerminalRsiPane();
host.chartSwitchVeil.finishChartSwitchVeil(
loadSeq
);
return;

}

host.clearBybitNetworkIssue();

host.dispatchChartSwitchCandlesApply(
host.currentSymbol,
loadSeq
);

host.chartIndicators?.clearMainChartOverlays?.();

const displayCandles =
host.buildChartDisplayCandles();

const refPrice =
lastOhlcClose(
displayCandles
) ??
host.candles[host.candles.length - 1]?.close ?? 1;

host.applyChartPriceFormat(
host.candleSeries,
refPrice
);

host.replaceCoinsChartCandles(
host.candleSeries,
displayCandles
);

host.resetCoinsChartPriceScale();

host.rebuildRsiFromCandles();

host.applyDefaultZoom({
scheduleDrawingRedraw:
false,
skipViewportSettle:
true
});

host.chartIndicators?.notifyMainChartOverlaysSync?.();

host.coinsDrawOnSymbolChange({
skipRedraw:
true
});

host.scheduleChartLayoutSettled(
()=>{

if(
loadSeq !==
host.symbolLoadSeq
){
return;
}

host.setChartLayoutReady(
true
);

host.chartIndicators?.notifySymbolChange?.();
host.chartIndicators?.flushIndicatorDataRefreshNow?.();
/*
 * Full viewport plan from candles (keeps future margin + rightOffset).
 * AO + RSI sync only copies main → panes and must not re-fit main.
 */
host.settleCoinsChartViewport();
host.syncCoinsChartLinkedViewports();
host.refreshCoinsChartBarSpacing(
host.chart,
null
);
host.syncCoinsChartLinkedViewports();
host.chartIndicators?.notifyLayoutSettled?.();

host.scheduleCoinsDrawRedraw();

requestAnimationFrame(
()=>{
requestAnimationFrame(
()=>{

if(
loadSeq !==
host.symbolLoadSeq
){
return;
}

/* Late AO/RSI/position overlay may change price-scale width. */
host.settleCoinsChartViewport();
host.syncCoinsChartLinkedViewports();
host.refreshCoinsChartBarSpacing(
host.chart,
null
);
host.syncCoinsChartLinkedViewports();
host.noteTerminalRsiViewportReady(
loadSeq
);

}
);
}
);

host.dispatchChartCandlesLoaded(
host.currentSymbol,
loadSeq
);

host.highlightActiveSymbol();

host.startRealtime();
host.startPriceHud();

void host.terminalMultiChartApi?.scheduleSecondaryReload?.();

host.syncBackgroundAlertStreams(
host.currentSymbol,
host.currentTF
);

host.persistCoinsPrefs();

const historyTask =
settleTerminalHistoryAfterPaint(host, 
loadSeq
).then(
()=>
repairTerminalHistoryIfBroken(
host,
loadSeq
)
);
const deepenHistory =
!host.historyExhausted &&
host.candles.length <
host.TERMINAL_HISTORY_INITIAL_BARS &&
host.candles.length <
host.getTerminalHistoryDepth();

/*
 * У части монет первая пачка короче начальной глубины.
 * Хвост доезжает уже после открытия и пересчитывает шкалу AO.
 * Держим крышку, пока эта догрузка не встала.
 */
host.initialHistoryReady =
deepenHistory
? historyTask
: null;

}
);

}catch(
err
){

console.error(
"loadSymbol:",
err
);

if(
loadSeq ===
host.symbolLoadSeq
){
host.setChartLayoutReady(
true
);
host.revealTerminalRsiPane();
host.chartSwitchVeil.finishChartSwitchVeil(
loadSeq
);
}

}finally{

if(loadSeq === host.symbolLoadSeq){
host.setCoinsChartStatus(
"",
false
);
}

}

}

export async function maybeLoadOlderTerminalHistory(host){

if(
isTerminalReplayActive() ||
host.historyLoadingOlder ||
host.historyExhausted ||
!host.candles.length ||
!host.currentSymbol
){
return;
}

const depth =
host.getTerminalHistoryDepth();

if(
host.candles.length >=
depth
){
host.historyExhausted =
true;
return;
}

const remaining =
depth -
host.candles.length;
const pageLimit =
host.slowHistoryPageLimit();
const requests =
pageLimit <
1000
? 1
: Math.max(
1,
Math.min(
2,
Math.ceil(
remaining /
host.TERMINAL_HISTORY_LAZY_BATCH_BARS
)
)
);
const endMs =
host.candles[0].time *
1000 -
1;
const loadSeq =
host.symbolLoadSeq;

/*
 * Диапазон в момент старта загрузки. После await шкала уже может
 * быть «починена» или снова from≈0 — якорь держим отсюда.
 */
let rangeAtStart =
null;

try{
rangeAtStart =
host.chart?.timeScale?.().getVisibleLogicalRange?.() ||
null;
}catch{
rangeAtStart =
null;
}

host.historyLoadingOlder =
true;

try{
const older =
await host.loadMarketHistory(
host.currentSymbol,
host.currentTF,
requests,
{
parallel:
true,
batchGapMs:
0,
endMs,
pageLimit
}
);

if(
loadSeq !==
host.symbolLoadSeq
){
return;
}

if(
!older?.length
){
host.historyExhausted =
true;
return;
}

const beforeLen =
host.candles.length;
const byTime =
new Map();

for(
const row of older
){

if(
row?.time !=
null
){
byTime.set(
row.time,
row
);
}

}

for(
const row of host.candles
){

if(
row?.time !=
null
){
byTime.set(
row.time,
row
);
}

}

let merged =
Array.from(
byTime.values()
).sort(
(
a,
b
)=>
a.time -
b.time
);

if(
merged.length >
depth
){
merged =
merged.slice(
merged.length -
depth
);
}

const added =
merged.length -
beforeLen;

if(
added <=
0
){
host.historyExhausted =
true;
return;
}

/*
 * Якорь = видимое окно ДО prepend (обычно левый край, from≤80).
 * Нельзя брать lastHealthy: там дефолт справа у «текущих» свечей —
 * после setData прыжок вправо на каждый батч.
 * После await LW может отдать shocked from≈0 — тогда rangeAtStart.
 */
const SHOCK_FROM_MAX =
5;

const rangeOk =
(
r
)=>
r &&
Number.isFinite(
r.from
) &&
Number.isFinite(
r.to
) &&
r.to >
r.from;

let live =
null;

try{
live =
host.chart?.timeScale?.().getVisibleLogicalRange?.() ||
null;
}catch{
live =
null;
}

let anchor =
null;

if(
rangeOk(
live
) &&
live.from >=
SHOCK_FROM_MAX
){
anchor =
live;
}else if(
rangeOk(
rangeAtStart
) &&
rangeAtStart.from >=
SHOCK_FROM_MAX
){
anchor =
rangeAtStart;
}else if(
rangeOk(
live
)
){
anchor =
live;
}else if(
rangeOk(
rangeAtStart
)
){
anchor =
rangeAtStart;
}

bumpVisibleRangeRestoreGeneration();

merged =
rebaseMergedCandles(
host.candles,
merged
);

host.candles =
merged;

host.candleSeries?.setData(
host.buildChartDisplayCandles()
);

const restored =
anchor &&
host.chart &&
Number.isFinite(
anchor.from
) &&
Number.isFinite(
anchor.to
)
? {
from:
anchor.from +
added,
to:
anchor.to +
added
}
: null;

const applyRestored =
()=>{

if(
!restored ||
!host.chart
){
return;
}

try{
host.chart.timeScale().setVisibleLogicalRange(
restored
);
noteHealthyVisibleLogicalRange(
restored
);
}catch{
/* ignore */
}

};

/* Сразу после setData — до того как LW/оверлеи утащат на right-edge. */
applyRestored();

requestAnimationFrame(
()=>{

applyRestored();

requestAnimationFrame(
()=>{

applyRestored();

host.rebuildRsiFromCandles();
host.chartIndicators?.notifyCandlesUpdate?.();
host.scheduleCoinsDrawRedraw();

/* Индикаторы могли снова сдвинуть шкалу — вернуть окно pan. */
applyRestored();
requestAnimationFrame(
applyRestored
);

}
);

}
);

if(
older.length <
requests *
pageLimit *
0.5
){
host.historyExhausted =
true;
}

}catch(
err
){
console.warn(
"terminal history lazy load:",
err?.message ||
err
);
}finally{
host.historyLoadingOlder =
false;
}

}

export async function loadVisibleTerminalHistory(host, 
symbol,
tf,
loadSeq
){

const visibleRequests =
Math.max(
1,
Math.ceil(
host.TERMINAL_VISIBLE_BARS /
host.TERMINAL_HISTORY_LAZY_BATCH_BARS
)
);
let rows =
await host.loadMarketHistory(
symbol,
tf,
visibleRequests,
{
parallel:
true,
batchGapMs:
0
}
);

if(
loadSeq !==
host.symbolLoadSeq
){
return null;
}

let guard =
0;

while(
rows.length <
host.TERMINAL_VISIBLE_BARS &&
rows.length &&
guard <
host.terminalHistoryInitialRequests()
){

guard++;
const older =
await host.loadMarketHistory(
symbol,
tf,
1,
{
parallel:
true,
batchGapMs:
0,
endMs:
rows[
0
].time *
1000 -
1
}
);

if(
loadSeq !==
host.symbolLoadSeq
){
return null;
}

if(
!older?.length
){
break;
}

const before =
rows.length;

rows =
host.mergeCandleRows(
rows,
older
);

if(
rows.length <=
before
){
break;
}

}

return rows;

}

export function applyMergedTerminalCandles(host, 
merged,
loadSeq
){

if(
loadSeq !==
host.symbolLoadSeq ||
!merged?.length
){
return;
}

const previous =
host.candles;
merged =
rebaseMergedCandles(
previous,
merged
);
const shift =
host.logicalIndexShift(
previous,
merged
);
const range =
host.chart?.timeScale?.().getVisibleLogicalRange?.();

host.candles =
merged;
host.coinsState().chartCandlesSymbol =
host.currentSymbol;

host.candleSeries?.setData(
host.buildChartDisplayCandles()
);

if(
range &&
host.chart &&
shift
){
host.chart.timeScale().setVisibleLogicalRange(
{
from:
range.from +
shift,
to:
range.to +
shift
}
);
}

host.rebuildRsiFromCandles();
host.chartIndicators?.notifyCandlesUpdate?.();

host.scheduleCoinsDrawRedraw();

if(
host.candles.length >=
host.getTerminalHistoryDepth()
){
host.historyExhausted =
true;
}

host.putHistoryCache(
host.getActiveExchangeId(),
host.currentSymbol,
host.currentTF,
host.candles,
{
coversVisible:
host.candles.length >=
host.TERMINAL_VISIBLE_BARS ||
host.historyExhausted
}
);

}

export async function settleTerminalHistoryAfterPaint(host, 
loadSeq
){

try{
await host.refreshTerminalHistoryTail(
loadSeq
);
}catch(
err
){
console.warn(
"terminal history tail:",
err?.message ||
err
);
}

let guard =
0;
let guardMax =
8;

while(
loadSeq ===
host.symbolLoadSeq &&
!host.historyExhausted &&
host.candles.length <
host.TERMINAL_HISTORY_INITIAL_BARS &&
host.candles.length <
host.getTerminalHistoryDepth() &&
guard <
guardMax
){

if(
host.isSlowHistoryLink()
){
guardMax =
48;
}

guard++;
const before =
host.candles.length;

await maybeLoadOlderTerminalHistory(host);

if(
host.candles.length <=
before
){
break;
}

}

if(
loadSeq ===
host.symbolLoadSeq
){
host.chartIndicators?.flushIndicatorDataRefreshNow?.();
await new Promise(
resolve=>{
requestAnimationFrame(
()=>{
requestAnimationFrame(
resolve
);
}
);
}
);
host.rememberTerminalHistory(
host.currentSymbol,
host.currentTF
);
}

}

function terminalHistoryBroken(
host,
candles,
tf
){

const exchange =
String(
host.getActiveExchangeId?.() ||
""
).trim().toLowerCase();
const gaps =
exchange !==
"moex" &&
!isDominanceSymbol(
host.currentSymbol
);

return chartHistoryNeedsReload(
candles,
tf,
{
gaps
}
);

}

function terminalDisplayTorn(
host
){

const display =
quoteCandlesToBtc(
host.candles
);
return chartHistoryPriceSplit(
display
);

}

function repaintTerminalHistory(
host
){

host.chartIndicators?.clearMainChartOverlays?.();

const displayCandles =
host.buildChartDisplayCandles();
const refPrice =
lastOhlcClose(
displayCandles
) ??
host.candles[host.candles.length - 1]?.close ??
1;

host.applyChartPriceFormat(
host.candleSeries,
refPrice
);
host.replaceCoinsChartCandles(
host.candleSeries,
displayCandles
);
host.resetCoinsChartPriceScale();
host.rebuildRsiFromCandles();
host.applyDefaultZoom({
scheduleDrawingRedraw:
false,
skipViewportSettle:
true
});
host.chartIndicators?.notifyMainChartOverlaysSync?.();
host.scheduleCoinsDrawRedraw();

}

async function reloadTerminalHistoryFresh(
host,
loadSeq,
want
){

let rows =
await loadVisibleTerminalHistory(
host,
host.currentSymbol,
host.currentTF,
loadSeq
);

if(
rows ==
null ||
loadSeq !==
host.symbolLoadSeq
){
return null;
}

let guard =
0;

while(
rows.length <
want &&
rows.length &&
guard <
12
){

guard++;
const older =
await host.loadMarketHistory(
host.currentSymbol,
host.currentTF,
1,
{
parallel:
true,
batchGapMs:
0,
endMs:
rows[0].time *
1000 -
1
}
);

if(
loadSeq !==
host.symbolLoadSeq
){
return null;
}

if(
!older?.length
){
break;
}

const before =
rows.length;
rows =
host.mergeCandleRows(
rows,
older
);

if(
rows.length <=
before
){
break;
}

}

return rows;

}

async function repairTerminalHistoryIfBroken(
host,
loadSeq
){

if(
loadSeq !==
host.symbolLoadSeq ||
!host.candles.length ||
host.historyRepairing
){
return;
}

const tf =
host.currentTF;
const storedBroken =
terminalHistoryBroken(
host,
host.candles,
tf
);
const btcShort =
isBtcQuoteActive() &&
!isDominanceSymbol(
host.currentSymbol
) &&
!btcQuoteCoversCandles(
host.candles,
tf
);
const displayTorn =
terminalDisplayTorn(
host
);

if(
!storedBroken &&
!btcShort &&
!displayTorn
){
return;
}

host.historyRepairing =
true;

try{

if(
btcShort ||
(
displayTorn &&
isBtcQuoteActive()
)
){
forgetBtcQuoteCandles();
const btcOk =
await ensureBtcQuoteCandles(
host,
{
force:
true,
coverFrom:
host.candles[0]?.time
}
);
if(
loadSeq !==
host.symbolLoadSeq
){
return;
}
if(
btcOk &&
!terminalHistoryBroken(
host,
host.candles,
tf
) &&
!terminalDisplayTorn(
host
)
){
repaintTerminalHistory(
host
);
return;
}
}

const want =
host.candles.length;
const fresh =
await reloadTerminalHistoryFresh(
host,
loadSeq,
want
);

if(
loadSeq !==
host.symbolLoadSeq ||
!fresh?.length
){
return;
}

host.candles =
fresh;
alignCandlesToTradePrice(
host.candles,
listedTradePrice(
host.currentSymbol
)
);

if(
isBtcQuoteActive() &&
!isDominanceSymbol(
host.currentSymbol
)
){
await ensureBtcQuoteCandles(
host,
{
coverFrom:
host.candles[0]?.time
}
);
if(
loadSeq !==
host.symbolLoadSeq
){
return;
}
}

host.coinsState().chartCandlesSymbol =
host.currentSymbol;
repaintTerminalHistory(
host
);
host.rememberTerminalHistory(
host.currentSymbol,
host.currentTF
);

}finally{
host.historyRepairing =
false;
}

}

export function bindTerminalHistoryLazyLoad(host){

host.unbindTerminalHistoryLazyLoad();

if(
!host.chart?.timeScale
){
return;
}

const onRange =
()=>{

/*
 * setData индикатора на кадр ставит from≈0. Если грузить историю
 * сразу, ответ через несколько секунд переписывает свечи и график пустой.
 * Ждём, пока шкала вернётся, и только потом догружаем.
 */
if(
host.historyLazyTimer
){
clearTimeout(
host.historyLazyTimer
);
}

host.historyLazyTimer =
setTimeout(
()=>{

host.historyLazyTimer =
0;

if(
host.historyLoadingOlder ||
host.historyExhausted ||
!host.candles.length ||
host.candles.length >=
host.getTerminalHistoryDepth()
){
host.historyLazyLeftEdgeHits =
0;
return;
}

/*
 * Пока setData индикатора откатывает шкалу или открыты настройки —
 * ждём. Cool-down pin (suppress) на краю (from≤80) игнорируем:
 * иначе после Volume enable pan влево 3с молчал, а потом restore
 * успевал откатить вид.
 */
if(
isPreservingVisibleLogicalRange() ||
isIndicatorSettingsModalOpen()
){
host.historyLazyTimer =
setTimeout(
onRange,
400
);
return;
}

let range =
null;

try{
range =
host.chart.timeScale().getVisibleLogicalRange();
}catch{
range =
null;
}

if(
!range
){
host.historyLazyLeftEdgeHits =
0;
return;
}

if(
range.from >
120
){
noteHealthyVisibleLogicalRange(
range
);
host.historyLazyLeftEdgeHits =
0;
return;
}

if(
range.from >
80
){
host.historyLazyLeftEdgeHits =
0;
return;
}

/*
 * Не restoreLastHealthy здесь: pan к from≈0 — нормальный уход за
 * историю; restore прыгал обратно на «текущие» свечи и блокировал load.
 * Ложный from≈0 от setData: debounce 400ms + 2 тика; suppress только
 * в зоне шока (from < 5), не на реальном left-edge pan (5…80).
 */
if(
range.from <
5 &&
isTerminalHistoryLazyLoadSuppressed()
){
return;
}

host.historyLazyLeftEdgeHits =
(
host.historyLazyLeftEdgeHits ||
0
) +
1;

if(
host.historyLazyLeftEdgeHits <
2
){
host.historyLazyTimer =
setTimeout(
onRange,
280
);
return;
}

host.historyLazyLeftEdgeHits =
0;
/* Отменить отложенный pin оверлея, чтобы не откатил pan. */
bumpVisibleRangeRestoreGeneration();

void maybeLoadOlderTerminalHistory(
host
);

},
400
);

};

host.chart.timeScale().subscribeVisibleLogicalRangeChange(
onRange
);

host.historyRangeUnsub =
()=>{

if(
host.historyLazyTimer
){
clearTimeout(
host.historyLazyTimer
);
host.historyLazyTimer =
0;
}

try{
host.chart.timeScale().unsubscribeVisibleLogicalRangeChange(
onRange
);
}catch{
/* ignore */
}

};

}
