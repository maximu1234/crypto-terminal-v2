const terminalPage = {};
function bindTerminalHostSlice(page, keys){
const slice = {};
for (const key of keys){
Object.defineProperty(slice, key, {
enumerable: true,
configurable: true,
get(){
return page[key];
},
set(value){
page[key] = value;
}
});
}
return slice;
}

const terminalCoinsHost = bindTerminalHostSlice(terminalPage, ["COINS_POSITION_DRAW_HOTKEYS","COINS_TF_HOTKEYS","COINS_TF_VALUES","TERMINAL_VISIBLE_BARS","activeDrawPane","allBybitSymbols","allListings","aoDrawingTools","aoSetDrawTool","aoWrapEl","appendFutureWhitespaceBars","applyChartPriceFormat","applyChartPriceScaleMode","applyCoinsListRefreshInterval","applyMergedTerminalCandles","applyRsiFixedPriceScale","applyRsiSeriesColorMode","applySortForCurrentMarket","buildChartDisplayCandles","buildChartRsiPoints","buildMarketLists","candleSeries","candles","chart","chartIndicators","chartWrapEl","coinElements","coinVolumeFilterMounted","coinsFutureTimeAnchorSeries","coinsPriceScaleMode","coinsState","coinsTabletCtrl","computeChartFutureMarginBars","currentDataset","currentSymbol","currentTF","disconnectKlineStream","displaySymbol","drawingTools","ensureActiveCoinVisible","favorites","flagSortActive","formatExchangeDisplayLabel","generateMarketData","getActiveAlerts","getActiveCoinsMarkets","getActiveExchangeId","getActiveExchangeMarkets","getCurrentSymbols","getExtraCoinMarkets","getFavoriteGroup","getTerminalHistoryDepth","getVisibleSymbolList","hasUrlSymbol","highlightActiveSymbol","historyExhausted","historyRangeUnsub","isActiveRealtimeMarketDataset","isAlgoTradingNavEnabled","isCoinsAoInverted","isCoinsChartInverted","isCoinsMacdInverted","isCoinsRsiInverted","isExtraCoinMarket","isMacdAlert","isRsiAlert","isTabletChartViewport","isTerminalPage","liveRsiPaintAt","loadFavoritesGroups","loadMarketHistory","loadMarketSymbols","loadSymbol","lwPriceScaleModeId","macdDrawingTools","macdSetDrawTool","macdWrapEl","mainSetDrawTool","marketMap","mergeCandleRows","mountChartPriceHud","mountMinVolumeFilterInput","normalizeChartPriceScaleMode","normalizeMinVolume","normalizeRsiPaneSettings","onMacdSeriesUpdate","onRsiSeriesUpdate","openChromeSurface","parseMinVolumeFilter","peekMarketSymbolsCache","persistCoinsPrefs","persistFavoritesToCloud","placeCoinsTabletListNav","priceHudCtrl","priceScaleTouchHooks","primeTickerSnapshots","pulsePriceScaleAutoscale","putHistoryCache","readCoinsPrefs","rebuildRsiFromCandles","renderList","resizeCharts","resolveInitialSymbolAndTf","resolveSymbolForExchange","rsiChart","rsiDrawingTools","rsiHudPeriodEl","rsiHudValue","rsiPaneActive","rsiPaneSettings","rsiPointsCache","rsiRebuildSeq","rsiSeries","rsiSetDrawTool","rsiWrapEl","saveChartDisplayStyle","saveFavoritesGroups","saveLastViewForExchange","searchQuery","seedWatchlistTfOnBlueFlag","setChartLayoutReady","setFavoriteGroup","sharedDrawUndo","shouldIgnoreTypingHotkey","startTickerStream","stopTickerStream","symbolLoadSeq","syncCoinListFreezeFromFlagMenus","syncLinkedChartTimescales","syncMinVolumeFilterInput","syncPrimaryTfToLayout","tabletPriceScaleCtrl","terminalAlgoEarlyT3ListMod","terminalBybitReloading","terminalHistoryInitialRequests","terminalSharedDrawUndoMounted","terminalVisibleBars","tfPeriodSec","updateRsiBandLayout","updateRsiLevelLinesLayout","writeCoinsPrefs"]);
const terminalHistoryHost = bindTerminalHostSlice(terminalPage, ["TERMINAL_HISTORY_INITIAL_BARS","TERMINAL_HISTORY_LAZY_BATCH_BARS","TERMINAL_VISIBLE_BARS","applyChartPriceFormat","applyDefaultZoom","buildChartDisplayCandles","candleSeries","candles","chart","chartCrosshairLink","chartIndicators","chartSwitchVeil","clearBybitNetworkIssue","coinsDrawOnSymbolChange","coinsState","currentDataset","currentSymbol","currentTF","disconnectKlineStream","dispatchChartCandlesLoaded","dispatchChartSwitchCandlesApply","dispatchChartSwitchStart","formatCoinsSymbolLabel","getActiveExchangeDefinition","getActiveExchangeId","getTerminalHistoryDepth","highlightActiveSymbol","historyExhausted","historyLazyLeftEdgeHits","historyLazyTimer","historyLoadingOlder","historyRangeUnsub","historyRepairing","initialHistoryReady","isActiveRealtimeMarketDataset","isSlowHistoryLink","isTradePage","loadMarketHistory","logicalIndexShift","markTerminalRsiPending","mergeCandleRows","noteTerminalRsiViewportReady","peekHistoryCache","persistCoinsPrefs","putHistoryCache","rebuildRsiFromCandles","refreshCoinsChartBarSpacing","refreshTerminalHistoryTail","rememberTerminalHistory","replaceCoinsChartCandles","resetCoinsChartPriceScale","revealTerminalRsiPane","rsiChart","scheduleChartLayoutSettled","scheduleCoinsDrawRedraw","setChartLayoutReady","setCoinsChartStatus","setCoinsChartSymbol","settleCoinsChartViewport","slowHistoryPageLimit","startPriceHud","startRealtime","stopLivePriceFallbacks","symbolLoadSeq","syncBackgroundAlertStreams","syncCoinsChartLinkedViewports","syncCoinsChartTurnover24","terminalHistoryInitialRequests","terminalMultiChartApi","unbindTerminalHistoryLazyLoad","viewportSettleRaf"]);

/**
 * Terminal page (/terminal.html) — main chart app implementation.
 *
 * Entry: terminal-page-boot.js → terminal-entry.js → this file.
 * Page module for the Terminal chart.
 */
import {
quoteLiveBar
} from "./chart/btc-quote.js?v=138019fd";

import {
loadMarketHistory,
loadMarketSymbols,
buildMarketLists,
peekMarketSymbolsCache,
isActiveRealtimeMarketDataset,
formatExchangeDisplayLabel,
getActiveCoinsMarkets,
getActiveExchangeMarkets,
getActiveExchangeId,
getActiveExchangeDefinition,
EXCHANGE_CHANGED_EVENT
} from "./market-api.js?v=a6e17a78";

import {
peekHistoryCache,
putHistoryCache,
mergeCandleRows,
logicalIndexShift
} from "./market-history-cache.js?v=2e3913a7";

import {
isSlowHistoryLink,
slowHistoryPageLimit
} from "./history-link-pace.js?v=f684ac11";

import {
clearBybitNetworkIssue
} from "./bybit-network-ui.js?v=5624dda3";

import {
openChromeSurface
} from "./chrome-motion.js?v=bb1d8933";

import {
resolveUrlExchangeDeepLink
} from "./alert-deep-link-exchange.js?v=04cafe49";

import {
defaultRsiPaneSettings,
normalizeRsiPaneSettings
} from "./indicators/rsi-pane.js?v=f56fc0a4";

import {
buildChartRsiPoints
} from "./indicators/htf-project.js?v=df7207b3";

import {
loadFavoritesGroups,
saveFavoritesGroups,
getFavoriteGroup,
setFavoriteGroup,
flagSortRank,
canSetBlueFlag
} from "./favorites.js?v=d5f9b002";

import {
seedWatchlistTfOnBlueFlag
} from "./storage.js?v=bc113be9";

import {
ensureCloudReady
} from "./auth-ui.js?v=d5cd6481";

import {
getActiveAlerts,
isMacdAlert,
isRsiAlert
} from "./alerts.js?v=50d9f30e";

import {
persistFavoritesToCloud,
onFavoritesRemoteUpdate
} from "./cloud-sync.js?v=b6f1dbde";

import {
createCandlestickChart,
createRSIChart,
applyRsiFixedPriceScale,
applyRsiSeriesColorMode,
applyChartPriceFormat,
mountChartPriceHud,
syncLinkedChartTimescales,
linkPairedChartTimeScales,
linkChartsCrosshair,
updateRsiBandLayout,
updateRsiLevelLinesLayout,
applyTabletRsiChartOptions,
applyTabletMainChartScroll,
markTabletChartBody,
mountTabletPriceScaleTouch,
getVisibleCandlesPriceRange,
positionTabletProbeCrosshair,
hideTabletProbeCrosshair,
mountAxisDoubleTapReset,
TABLET_USE_CUSTOM_TOUCH_PAN,
isTabletChartViewport,
isUserCrosshairEvent,
pulsePriceScaleAutoscale,
computeChartFutureMarginBars,
appendFutureWhitespaceBars,
applyCoinsChartViewport,
refreshCoinsChartBarSpacing,
tfPeriodSec
} from "./chart-import.js?v=7dc02ddf";

import {
terminalVisibleBars,
TERMINAL_VISIBLE_BARS,
TERMINAL_HISTORY_INITIAL_BARS,
TERMINAL_HISTORY_DEPTH_EVENT,
getTerminalHistoryDepth,
terminalHistoryInitialRequests,
TERMINAL_HISTORY_LAZY_BATCH_BARS
} from "./terminal-chart-history-prefs.js?v=948df10f";

import {
mountCoinsTabletController
} from "./terminal-tablet-controller.js?v=22c73587";

import {
disconnectKlineStream
} from "./market-ws.js?v=9bc365bd";

import {
syncBackgroundAlertStreams,
onMacdSeriesUpdate,
onRsiSeriesUpdate
} from "./alert-monitor.js?v=8ceeb673";

import {
createSharedDrawUndoStack
} from "./drawings/draw-undo.js?v=4725fe9d";

import {
mountDrawToolbar,
mountDrawToolIcons
} from "./draw-ui-shared.js?v=9bf487f0";
import {
mountTerminalChecklist
} from "./terminal/terminal-checklist.js?v=fdec0be2";

import {
mountTerminalDxBall
} from "./terminal/terminal-dxball.js?v=5757f8f6";

import {
mountChartSnapshot
} from "./chart-snapshot.js?v=fad34145";

import {
mountChartSymbolFullName
} from "./symbol-display-name.js?v=a9bf74c1";

import {
perfMark,
perfMeasure
} from "./perf-marks.js?v=6857dee5";

import {
isCoinsPaneHeightDrag,
mountCoinsLayoutResize
} from "./terminal-layout-resize.js?v=51077153";

import {
mountQwertyKeyInput,
shouldIgnoreTypingHotkey
} from "./qwerty-key-input.js?v=7ac067d9";

import {
DRAW_TOOL_HOTKEYS
} from "./drawings/draw-tool-hotkeys.js?v=4aa435aa";

import {
isChartLayoutReady,
setChartLayoutReady
} from "./chart-layout-gate.js?v=4a8798af";

import {
runWithPreservedVisibleLogicalRange
} from "./chart-visible-range.js?v=543a2459";

import {
registerCoinsState,
coinsState,
marketMap,
coinElements,
COINS_TF_VALUES,
COINS_TF_HOTKEYS,
COINS_MARKETS,
isTerminalPage,
isTradePage
} from "./terminal/terminal-state.js?v=4747a92f";

import {
mountCoinsScaleInvertMenu
} from "./terminal/terminal-scale-menu.js?v=df017dc0";

import {
mountTerminalDrawChrome
} from "./terminal/terminal-draw-chrome.js?v=b9e48816";



import {
stopTickerStream
} from "./tickers.js?v=c7141190";

import {
mountCoinsListRefreshControls,
applyCoinsListRefreshInterval
} from "./terminal-list-refresh.js?v=32e86aa0";

import {
readCoinsPrefs,
writeCoinsPrefs,
persistCoinsPrefs,
bootstrapCoinsPageState,
resolveInitialSymbolAndTf,
resolveSymbolForExchange,
saveLastViewForExchange,
applyCoinsPrefs,
applySortForCurrentMarket,
readUrlParams,
readLastViewForExchange
} from "./terminal/terminal-prefs.js?v=59c98bd4";

import {
mountDesktopOpenChartHandler
} from "./desktop-open-chart.js?v=c4246440";

import {
getCurrentSymbols,
generateMarketData,
scheduleResortPriceColumns,
primeTickerSnapshots,
startTickerStream,
startRealtime,
stopLivePriceFallbacks,
renderList,
highlightActiveSymbol,
ensureActiveCoinVisible,
getVisibleSymbolList,
setCoinsTableHooks,
syncCoinListFreezeFromFlagMenus,
getExtraCoinMarkets,
isExtraCoinMarket
} from "./terminal/terminal-table.js?v=8f978d01";

import {
createCoinsChartSwitchVeil
} from "./terminal/terminal-chart-switch-veil.js?v=484444ef";

import {
registerCoinsChartLayoutContext,
buildChartDisplayCandles,
settleCoinsChartViewport,
replaceCoinsChartCandles,
syncCoinsChartLinkedViewports,
resizeCharts,
scheduleResizeCharts,
applyDefaultZoom
} from "./terminal/terminal-chart-layout.js?v=87828517";

import {
isTerminalReplayActive,
mountTerminalReplay,
replayVisibleCandles
} from "./terminal/terminal-replay.js?v=5a697640";

import {
placeCoinsTabletListNav
} from "./terminal/coins-tablet-list-nav.js?v=ac1c11c4";

import {
initTerminalMultiChart,
syncPrimaryTfToLayout,
isTerminalMultiChartLayout
} from "./terminal-multi-chart.js?v=5d7e6c4c";

import {
mountTerminalLayoutPicker
} from "./terminal-layout-picker.js?v=1180bc47";

import {
mountChartDisplayStyleUi
} from "./terminal/chart-display-style-ui.js?v=2ac18e22";

import {
loadChartDisplayStyle,
saveChartDisplayStyle
} from "./chart/chart-display-style.js?v=c418ba29";

import {
createPriceSeriesHost
} from "./chart/price-series-host.js?v=5d14366d";

import {
CHART_PRICE_SCALE_MODE_LOGARITHMIC,
CHART_PRICE_SCALE_MODE_REGULAR,
normalizeChartPriceScaleMode,
applyChartPriceScaleMode,
lwPriceScaleModeId
} from "./chart/price-scale-mode.js?v=7deaefee";

import {
normalizeMinVolume,
parseMinVolumeFilter,
syncMinVolumeFilterInput,
mountMinVolumeFilterInput
} from "./screener-volume-filter.js?v=2018f0b9";

import {
shouldRunScriptBackgroundJobs,
isAlgoTradingNavEnabled,
FEATURE_NAV_PREF_EVENT
} from "./desktop-feature-nav-prefs.js?v=0fd2425e";

import {
loadSymbol,
maybeLoadOlderTerminalHistory,
loadVisibleTerminalHistory,
applyMergedTerminalCandles,
settleTerminalHistoryAfterPaint,
bindTerminalHistoryLazyLoad
} from "./terminal/terminal-history.js?v=9f22aa47";
import {
allCoinsDrawTools,
scheduleCoinsDrawRedraw,
coinsDrawOnSymbolChange,
coinsDrawHasActiveInteraction,
unbindTerminalHistoryLazyLoad,
applyCoinsChartInversion,
persistCoinsChartInversion,
toggleCoinsChartInversion,
applyCoinsRsiInversion,
persistCoinsRsiInversion,
toggleCoinsRsiInversion,
applyCoinsAoInversion,
persistCoinsAoInversion,
toggleCoinsAoInversion,
applyCoinsMacdInversion,
persistCoinsMacdInversion,
toggleCoinsMacdInversion,
applyCoinsChartPriceScaleMode,
persistCoinsChartPriceScaleMode,
setCoinsChartPriceScaleMode,
isTabletCrosshairProbeLocked,
resetCoinsChartPriceScale,
syncRsiHudPeriod,
syncRsiLevelDom,
onRsiSettingsChange,
rsiCrosshairUnix,
formatRsiHud,
rsiLookupAtOrBefore,
setRsiHudValue,
syncCoinsFutureTimeAnchorSeries,
buildRsiDisplayPoints,
setRsiPaneActive,
loadRsiHtfHistory,
symbolHasMacdAlerts,
publishMacdAlertValue,
symbolHasRsiAlerts,
publishRsiAlertValue,
rebuildRsiFromCandles,
markTerminalRsiPending,
noteTerminalRsiViewportReady,
revealTerminalRsiPane,
layoutRsiBand,
candleCloseAtOrBefore,
updateRsiHudFromCrosshairTime,
extraIndicatorCrosshairPanes,
overlayStyleBarDelegateIfNeeded,
mountSharedDrawSelectionDismiss,
isVisibleDrawWrap,
resolveCoinsDrawPaneFromPointer,
mountTerminalSharedDrawUndoKeyboard,
drawToolsForPane,
setActiveDrawPane,
getRsiCandlesForDraw,
initSymbols,
applyInstrumentLists,
isSelectableCoinsMarket,
coinsMarketHasSymbols,
switchCoinsMarket,
restoreSymbolsFromStaleCache,
reloadTerminalBybitData,
normalizeChartEventSymbol,
dispatchChartSwitchStart,
dispatchChartSwitchCandlesApply,
dispatchChartCandlesLoaded,
scheduleChartLayoutSettled,
setCoinsChartStatus,
formatTurnover24Label,
syncCoinsChartTurnover24,
rememberTerminalHistory,
refreshTerminalHistoryTail,
wireCoinsLinkedDrawPanRedraw,
syncLinkedChartsLayout,
applyCoinsChartDisplayStyle,
startPriceHud,
setCoinsTimeframe,
bindCoinsTfHotkeys,
bindCoinsPositionDrawHotkeys,
closeAllCoinFlagMenus,
applyCoinFavoriteGroup,
updateCoinFlagButton,
getCoinsChartHeaderFlagBtn,
updateCoinsChartHeaderFlag,
mountCoinsChartHeaderFlag,
syncFavoriteButtonsFromStorage,
syncCoinVolumeFilterInput,
commitCoinVolumeFilterFromInput,
mountCoinVolumeFilter,
shouldIgnoreListKeyNav,
navigateCoinsList,
syncCoinsTabletListNav,
formatCoinsSymbolLabel,
syncCoinsPageTitle,
setCoinsChartSymbol,
syncCoinsSymbolLabel,
applyUrlTimeframe,
syncCoinsMarketFilterOptions,
handleExchangeChanged,
refreshCoinsMarketUi,
syncTerminalAlgoEarlyT3List
} from "./terminal/terminal-coins-page.js?v=78e40bed";

/* Bind module methods before page startup calls. */
terminalPage.allCoinsDrawTools = (...args) => allCoinsDrawTools(terminalCoinsHost, ...args);
terminalPage.applyCoinFavoriteGroup = (...args) => applyCoinFavoriteGroup(terminalCoinsHost, ...args);
terminalPage.applyCoinsAoInversion = (...args) => applyCoinsAoInversion(terminalCoinsHost, ...args);
terminalPage.applyCoinsChartDisplayStyle = (...args) => applyCoinsChartDisplayStyle(terminalCoinsHost, ...args);
terminalPage.applyCoinsChartInversion = (...args) => applyCoinsChartInversion(terminalCoinsHost, ...args);
terminalPage.applyCoinsChartPriceScaleMode = (...args) => applyCoinsChartPriceScaleMode(terminalCoinsHost, ...args);
terminalPage.applyCoinsMacdInversion = (...args) => applyCoinsMacdInversion(terminalCoinsHost, ...args);
terminalPage.applyCoinsRsiInversion = (...args) => applyCoinsRsiInversion(terminalCoinsHost, ...args);
terminalPage.applyInstrumentLists = (...args) => applyInstrumentLists(terminalCoinsHost, ...args);
terminalPage.applyUrlTimeframe = (...args) => applyUrlTimeframe(terminalCoinsHost, ...args);
terminalPage.bindCoinsPositionDrawHotkeys = (...args) => bindCoinsPositionDrawHotkeys(terminalCoinsHost, ...args);
terminalPage.bindCoinsTfHotkeys = (...args) => bindCoinsTfHotkeys(terminalCoinsHost, ...args);
terminalPage.bindTerminalHistoryLazyLoad = (...args) => bindTerminalHistoryLazyLoad(terminalHistoryHost, ...args);
terminalPage.buildRsiDisplayPoints = (...args) => buildRsiDisplayPoints(terminalCoinsHost, ...args);
terminalPage.candleCloseAtOrBefore = (...args) => candleCloseAtOrBefore(terminalCoinsHost, ...args);
terminalPage.closeAllCoinFlagMenus = (...args) => closeAllCoinFlagMenus(terminalCoinsHost, ...args);
terminalPage.coinsDrawHasActiveInteraction = (...args) => coinsDrawHasActiveInteraction(terminalCoinsHost, ...args);
terminalPage.coinsMarketHasSymbols = (...args) => coinsMarketHasSymbols(terminalCoinsHost, ...args);
terminalPage.commitCoinVolumeFilterFromInput = (...args) => commitCoinVolumeFilterFromInput(terminalCoinsHost, ...args);
terminalPage.drawToolsForPane = (...args) => drawToolsForPane(terminalCoinsHost, ...args);
terminalPage.extraIndicatorCrosshairPanes = (...args) => extraIndicatorCrosshairPanes(terminalCoinsHost, ...args);
terminalPage.formatRsiHud = (...args) => formatRsiHud(terminalCoinsHost, ...args);
terminalPage.formatTurnover24Label = (...args) => formatTurnover24Label(terminalCoinsHost, ...args);
terminalPage.getCoinsChartHeaderFlagBtn = (...args) => getCoinsChartHeaderFlagBtn(terminalCoinsHost, ...args);
terminalPage.getRsiCandlesForDraw = (...args) => getRsiCandlesForDraw(terminalCoinsHost, ...args);
terminalPage.handleExchangeChanged = (...args) => handleExchangeChanged(terminalCoinsHost, ...args);
terminalPage.initSymbols = (...args) => initSymbols(terminalCoinsHost, ...args);
terminalPage.isSelectableCoinsMarket = (...args) => isSelectableCoinsMarket(terminalCoinsHost, ...args);
terminalPage.isTabletCrosshairProbeLocked = (...args) => isTabletCrosshairProbeLocked(terminalCoinsHost, ...args);
terminalPage.isVisibleDrawWrap = (...args) => isVisibleDrawWrap(terminalCoinsHost, ...args);
terminalPage.layoutRsiBand = (...args) => layoutRsiBand(terminalCoinsHost, ...args);
terminalPage.loadRsiHtfHistory = (...args) => loadRsiHtfHistory(terminalCoinsHost, ...args);
terminalPage.loadVisibleTerminalHistory = (...args) => loadVisibleTerminalHistory(terminalHistoryHost, ...args);
terminalPage.maybeLoadOlderTerminalHistory = (...args) => maybeLoadOlderTerminalHistory(terminalHistoryHost, ...args);
terminalPage.mountCoinVolumeFilter = (...args) => mountCoinVolumeFilter(terminalCoinsHost, ...args);
terminalPage.mountCoinsChartHeaderFlag = (...args) => mountCoinsChartHeaderFlag(terminalCoinsHost, ...args);
terminalPage.mountSharedDrawSelectionDismiss = (...args) => mountSharedDrawSelectionDismiss(terminalCoinsHost, ...args);
terminalPage.mountTerminalSharedDrawUndoKeyboard = (...args) => mountTerminalSharedDrawUndoKeyboard(terminalCoinsHost, ...args);
terminalPage.navigateCoinsList = (...args) => navigateCoinsList(terminalCoinsHost, ...args);
terminalPage.normalizeChartEventSymbol = (...args) => normalizeChartEventSymbol(terminalCoinsHost, ...args);
terminalPage.onRsiSettingsChange = (...args) => onRsiSettingsChange(terminalCoinsHost, ...args);
terminalPage.overlayStyleBarDelegateIfNeeded = (...args) => overlayStyleBarDelegateIfNeeded(terminalCoinsHost, ...args);
terminalPage.persistCoinsAoInversion = (...args) => persistCoinsAoInversion(terminalCoinsHost, ...args);
terminalPage.persistCoinsChartInversion = (...args) => persistCoinsChartInversion(terminalCoinsHost, ...args);
terminalPage.persistCoinsChartPriceScaleMode = (...args) => persistCoinsChartPriceScaleMode(terminalCoinsHost, ...args);
terminalPage.persistCoinsMacdInversion = (...args) => persistCoinsMacdInversion(terminalCoinsHost, ...args);
terminalPage.persistCoinsRsiInversion = (...args) => persistCoinsRsiInversion(terminalCoinsHost, ...args);
terminalPage.publishMacdAlertValue = (...args) => publishMacdAlertValue(terminalCoinsHost, ...args);
terminalPage.publishRsiAlertValue = (...args) => publishRsiAlertValue(terminalCoinsHost, ...args);
terminalPage.refreshCoinsMarketUi = (...args) => refreshCoinsMarketUi(terminalCoinsHost, ...args);
terminalPage.reloadTerminalBybitData = (...args) => reloadTerminalBybitData(terminalCoinsHost, ...args);
terminalPage.resolveCoinsDrawPaneFromPointer = (...args) => resolveCoinsDrawPaneFromPointer(terminalCoinsHost, ...args);
terminalPage.restoreSymbolsFromStaleCache = (...args) => restoreSymbolsFromStaleCache(terminalCoinsHost, ...args);
terminalPage.rsiCrosshairUnix = (...args) => rsiCrosshairUnix(terminalCoinsHost, ...args);
terminalPage.rsiLookupAtOrBefore = (...args) => rsiLookupAtOrBefore(terminalCoinsHost, ...args);
terminalPage.setActiveDrawPane = (...args) => setActiveDrawPane(terminalCoinsHost, ...args);
terminalPage.setCoinsChartPriceScaleMode = (...args) => setCoinsChartPriceScaleMode(terminalCoinsHost, ...args);
terminalPage.setCoinsTimeframe = (...args) => setCoinsTimeframe(terminalCoinsHost, ...args);
terminalPage.setRsiHudValue = (...args) => setRsiHudValue(terminalCoinsHost, ...args);
terminalPage.setRsiPaneActive = (...args) => setRsiPaneActive(terminalCoinsHost, ...args);
terminalPage.settleTerminalHistoryAfterPaint = (...args) => settleTerminalHistoryAfterPaint(terminalHistoryHost, ...args);
terminalPage.shouldIgnoreListKeyNav = (...args) => shouldIgnoreListKeyNav(terminalCoinsHost, ...args);
terminalPage.switchCoinsMarket = (...args) => switchCoinsMarket(terminalCoinsHost, ...args);
terminalPage.symbolHasMacdAlerts = (...args) => symbolHasMacdAlerts(terminalCoinsHost, ...args);
terminalPage.symbolHasRsiAlerts = (...args) => symbolHasRsiAlerts(terminalCoinsHost, ...args);
terminalPage.syncCoinVolumeFilterInput = (...args) => syncCoinVolumeFilterInput(terminalCoinsHost, ...args);
terminalPage.syncCoinsFutureTimeAnchorSeries = (...args) => syncCoinsFutureTimeAnchorSeries(terminalCoinsHost, ...args);
terminalPage.syncCoinsMarketFilterOptions = (...args) => syncCoinsMarketFilterOptions(terminalCoinsHost, ...args);
terminalPage.syncCoinsPageTitle = (...args) => syncCoinsPageTitle(terminalCoinsHost, ...args);
terminalPage.syncCoinsSymbolLabel = (...args) => syncCoinsSymbolLabel(terminalCoinsHost, ...args);
terminalPage.syncCoinsTabletListNav = (...args) => syncCoinsTabletListNav(terminalCoinsHost, ...args);
terminalPage.syncFavoriteButtonsFromStorage = (...args) => syncFavoriteButtonsFromStorage(terminalCoinsHost, ...args);
terminalPage.syncLinkedChartsLayout = (...args) => syncLinkedChartsLayout(terminalCoinsHost, ...args);
terminalPage.syncRsiHudPeriod = (...args) => syncRsiHudPeriod(terminalCoinsHost, ...args);
terminalPage.syncRsiLevelDom = (...args) => syncRsiLevelDom(terminalCoinsHost, ...args);
terminalPage.syncTerminalAlgoEarlyT3List = (...args) => syncTerminalAlgoEarlyT3List(terminalCoinsHost, ...args);
terminalPage.toggleCoinsAoInversion = (...args) => toggleCoinsAoInversion(terminalCoinsHost, ...args);
terminalPage.toggleCoinsChartInversion = (...args) => toggleCoinsChartInversion(terminalCoinsHost, ...args);
terminalPage.toggleCoinsMacdInversion = (...args) => toggleCoinsMacdInversion(terminalCoinsHost, ...args);
terminalPage.toggleCoinsRsiInversion = (...args) => toggleCoinsRsiInversion(terminalCoinsHost, ...args);
terminalPage.updateCoinFlagButton = (...args) => updateCoinFlagButton(terminalCoinsHost, ...args);
terminalPage.updateCoinsChartHeaderFlag = (...args) => updateCoinsChartHeaderFlag(terminalCoinsHost, ...args);
terminalPage.updateRsiHudFromCrosshairTime = (...args) => updateRsiHudFromCrosshairTime(terminalCoinsHost, ...args);
terminalPage.wireCoinsLinkedDrawPanRedraw = (...args) => wireCoinsLinkedDrawPanRedraw(terminalCoinsHost, ...args);
terminalPage.COINS_TF_HOTKEYS = COINS_TF_HOTKEYS;
terminalPage.COINS_TF_VALUES = COINS_TF_VALUES;
terminalPage.TERMINAL_VISIBLE_BARS = TERMINAL_VISIBLE_BARS;
terminalPage.appendFutureWhitespaceBars = appendFutureWhitespaceBars;
terminalPage.applyChartPriceFormat = applyChartPriceFormat;
terminalPage.buildChartDisplayCandles = buildChartDisplayCandles;
terminalPage.applyChartPriceScaleMode = applyChartPriceScaleMode;
terminalPage.applyCoinsListRefreshInterval = applyCoinsListRefreshInterval;
terminalPage.applyMergedTerminalCandles = (...args) => applyMergedTerminalCandles(terminalHistoryHost, ...args);
terminalPage.applyRsiFixedPriceScale = applyRsiFixedPriceScale;
terminalPage.applyRsiSeriesColorMode = applyRsiSeriesColorMode;
terminalPage.applySortForCurrentMarket = applySortForCurrentMarket;
terminalPage.buildChartRsiPoints = buildChartRsiPoints;
terminalPage.buildMarketLists = buildMarketLists;
terminalPage.coinElements = coinElements;
terminalPage.coinsState = coinsState;
terminalPage.computeChartFutureMarginBars = computeChartFutureMarginBars;
terminalPage.disconnectKlineStream = disconnectKlineStream;
terminalPage.ensureActiveCoinVisible = ensureActiveCoinVisible;
terminalPage.formatExchangeDisplayLabel = formatExchangeDisplayLabel;
terminalPage.generateMarketData = generateMarketData;
terminalPage.getActiveAlerts = getActiveAlerts;
terminalPage.getActiveCoinsMarkets = getActiveCoinsMarkets;
terminalPage.getActiveExchangeId = getActiveExchangeId;
terminalPage.getActiveExchangeMarkets = getActiveExchangeMarkets;
terminalPage.getCurrentSymbols = getCurrentSymbols;
terminalPage.getExtraCoinMarkets = getExtraCoinMarkets;
terminalPage.getFavoriteGroup = getFavoriteGroup;
terminalPage.getTerminalHistoryDepth = getTerminalHistoryDepth;
terminalPage.getVisibleSymbolList = getVisibleSymbolList;
terminalPage.highlightActiveSymbol = highlightActiveSymbol;
terminalPage.isActiveRealtimeMarketDataset = isActiveRealtimeMarketDataset;
terminalPage.isAlgoTradingNavEnabled = isAlgoTradingNavEnabled;
terminalPage.isExtraCoinMarket = isExtraCoinMarket;
terminalPage.isMacdAlert = isMacdAlert;
terminalPage.isRsiAlert = isRsiAlert;
terminalPage.isTabletChartViewport = isTabletChartViewport;
terminalPage.isTerminalPage = isTerminalPage;
terminalPage.loadFavoritesGroups = loadFavoritesGroups;
terminalPage.loadMarketHistory = loadMarketHistory;
terminalPage.loadMarketSymbols = loadMarketSymbols;
terminalPage.loadSymbol = (...args) => loadSymbol(terminalHistoryHost, ...args);
terminalPage.lwPriceScaleModeId = lwPriceScaleModeId;
terminalPage.marketMap = marketMap;
terminalPage.mergeCandleRows = mergeCandleRows;
terminalPage.mountChartPriceHud = mountChartPriceHud;
terminalPage.mountMinVolumeFilterInput = mountMinVolumeFilterInput;
terminalPage.normalizeChartPriceScaleMode = normalizeChartPriceScaleMode;
terminalPage.normalizeMinVolume = normalizeMinVolume;
terminalPage.normalizeRsiPaneSettings = normalizeRsiPaneSettings;
terminalPage.onMacdSeriesUpdate = onMacdSeriesUpdate;
terminalPage.onRsiSeriesUpdate = onRsiSeriesUpdate;
terminalPage.openChromeSurface = openChromeSurface;
terminalPage.parseMinVolumeFilter = parseMinVolumeFilter;
terminalPage.peekMarketSymbolsCache = peekMarketSymbolsCache;
terminalPage.persistCoinsPrefs = persistCoinsPrefs;
terminalPage.persistFavoritesToCloud = persistFavoritesToCloud;
terminalPage.placeCoinsTabletListNav = placeCoinsTabletListNav;
terminalPage.primeTickerSnapshots = primeTickerSnapshots;
terminalPage.pulsePriceScaleAutoscale = pulsePriceScaleAutoscale;
terminalPage.putHistoryCache = putHistoryCache;
terminalPage.readCoinsPrefs = readCoinsPrefs;
terminalPage.rebuildRsiFromCandles = (...args) => rebuildRsiFromCandles(terminalCoinsHost, ...args);
terminalPage.renderList = renderList;
terminalPage.resizeCharts = resizeCharts;
terminalPage.resolveInitialSymbolAndTf = resolveInitialSymbolAndTf;
terminalPage.resolveSymbolForExchange = resolveSymbolForExchange;
terminalPage.saveChartDisplayStyle = saveChartDisplayStyle;
terminalPage.saveFavoritesGroups = saveFavoritesGroups;
terminalPage.saveLastViewForExchange = saveLastViewForExchange;
terminalPage.seedWatchlistTfOnBlueFlag = seedWatchlistTfOnBlueFlag;
terminalPage.setChartLayoutReady = setChartLayoutReady;
terminalPage.setFavoriteGroup = setFavoriteGroup;
terminalPage.shouldIgnoreTypingHotkey = shouldIgnoreTypingHotkey;
terminalPage.startTickerStream = startTickerStream;
terminalPage.stopTickerStream = stopTickerStream;
terminalPage.syncCoinListFreezeFromFlagMenus = syncCoinListFreezeFromFlagMenus;
terminalPage.syncLinkedChartTimescales = syncLinkedChartTimescales;
terminalPage.syncMinVolumeFilterInput = syncMinVolumeFilterInput;
terminalPage.syncPrimaryTfToLayout = syncPrimaryTfToLayout;
terminalPage.terminalHistoryInitialRequests = terminalHistoryInitialRequests;
terminalPage.terminalVisibleBars = terminalVisibleBars;
terminalPage.tfPeriodSec = tfPeriodSec;
terminalPage.updateRsiBandLayout = updateRsiBandLayout;
terminalPage.updateRsiLevelLinesLayout = updateRsiLevelLinesLayout;
terminalPage.writeCoinsPrefs = writeCoinsPrefs;
terminalPage.TERMINAL_HISTORY_INITIAL_BARS = TERMINAL_HISTORY_INITIAL_BARS;
terminalPage.TERMINAL_HISTORY_LAZY_BATCH_BARS = TERMINAL_HISTORY_LAZY_BATCH_BARS;
terminalPage.applyDefaultZoom = applyDefaultZoom;
terminalPage.clearBybitNetworkIssue = clearBybitNetworkIssue;
terminalPage.coinsDrawOnSymbolChange = (...args) => coinsDrawOnSymbolChange(terminalCoinsHost, ...args);
terminalPage.dispatchChartCandlesLoaded = (...args) => dispatchChartCandlesLoaded(terminalCoinsHost, ...args);
terminalPage.dispatchChartSwitchCandlesApply = (...args) => dispatchChartSwitchCandlesApply(terminalCoinsHost, ...args);
terminalPage.dispatchChartSwitchStart = (...args) => dispatchChartSwitchStart(terminalCoinsHost, ...args);
terminalPage.formatCoinsSymbolLabel = (...args) => formatCoinsSymbolLabel(terminalCoinsHost, ...args);
terminalPage.getActiveExchangeDefinition = getActiveExchangeDefinition;
terminalPage.isSlowHistoryLink = isSlowHistoryLink;
terminalPage.isTradePage = isTradePage;
terminalPage.logicalIndexShift = logicalIndexShift;
terminalPage.peekHistoryCache = peekHistoryCache;
terminalPage.markTerminalRsiPending = markTerminalRsiPending;
terminalPage.noteTerminalRsiViewportReady = noteTerminalRsiViewportReady;
terminalPage.revealTerminalRsiPane = revealTerminalRsiPane;
terminalPage.refreshCoinsChartBarSpacing = refreshCoinsChartBarSpacing;
terminalPage.refreshTerminalHistoryTail = (...args) => refreshTerminalHistoryTail(terminalCoinsHost, ...args);
terminalPage.rememberTerminalHistory = (...args) => rememberTerminalHistory(terminalCoinsHost, ...args);
terminalPage.replaceCoinsChartCandles = replaceCoinsChartCandles;
terminalPage.resetCoinsChartPriceScale = (...args) => resetCoinsChartPriceScale(terminalCoinsHost, ...args);
terminalPage.scheduleChartLayoutSettled = (...args) => scheduleChartLayoutSettled(terminalCoinsHost, ...args);
terminalPage.scheduleCoinsDrawRedraw = (...args) => scheduleCoinsDrawRedraw(terminalCoinsHost, ...args);
terminalPage.setCoinsChartStatus = (...args) => setCoinsChartStatus(terminalCoinsHost, ...args);
terminalPage.setCoinsChartSymbol = (...args) => setCoinsChartSymbol(terminalCoinsHost, ...args);
terminalPage.settleCoinsChartViewport = settleCoinsChartViewport;
terminalPage.slowHistoryPageLimit = slowHistoryPageLimit;
terminalPage.startPriceHud = (...args) => startPriceHud(terminalCoinsHost, ...args);
terminalPage.startRealtime = startRealtime;
terminalPage.stopLivePriceFallbacks = stopLivePriceFallbacks;
terminalPage.syncBackgroundAlertStreams = syncBackgroundAlertStreams;
terminalPage.syncCoinsChartLinkedViewports = syncCoinsChartLinkedViewports;
terminalPage.syncCoinsChartTurnover24 = (...args) => syncCoinsChartTurnover24(terminalCoinsHost, ...args);
terminalPage.unbindTerminalHistoryLazyLoad = (...args) => unbindTerminalHistoryLazyLoad(terminalCoinsHost, ...args);
Object.defineProperty(terminalPage, 'COINS_POSITION_DRAW_HOTKEYS', {enumerable:true, configurable:true, get(){ return COINS_POSITION_DRAW_HOTKEYS; }});
Object.defineProperty(terminalPage, 'chartWrapEl', {enumerable:true, configurable:true, get(){ return chartWrapEl; }});
Object.defineProperty(terminalPage, 'macdWrapEl', {enumerable:true, configurable:true, get(){ return macdWrapEl; }});
Object.defineProperty(terminalPage, 'aoWrapEl', {enumerable:true, configurable:true, get(){ return aoWrapEl; }});
Object.defineProperty(terminalPage, 'priceScaleTouchHooks', {enumerable:true, configurable:true, get(){ return priceScaleTouchHooks; }});
Object.defineProperty(terminalPage, 'rsiHudPeriodEl', {enumerable:true, configurable:true, get(){ return rsiHudPeriodEl; }});
Object.defineProperty(terminalPage, 'rsiHudValue', {enumerable:true, configurable:true, get(){ return rsiHudValue; }});
Object.defineProperty(terminalPage, 'rsiSeries', {enumerable:true, configurable:true, get(){ return rsiSeries; }});
Object.defineProperty(terminalPage, 'rsiWrapEl', {enumerable:true, configurable:true, get(){ return rsiWrapEl; }});
Object.defineProperty(terminalPage, 'sharedDrawUndo', {enumerable:true, configurable:true, get(){ return sharedDrawUndo; }});
Object.defineProperty(terminalPage, 'chartCrosshairLink', {enumerable:true, configurable:true, get(){ return chartCrosshairLink; }});
Object.defineProperty(terminalPage, 'viewportSettleRaf', {enumerable:true, configurable:true, get(){ return viewportSettleRaf; }});
/** @type {typeof import("./algo-trading/terminal-early-t3-list.js")|null} */
terminalPage.terminalAlgoEarlyT3ListMod = null;

terminalPage.currentDataset = "all";
terminalPage.currentTF = "60";
terminalPage.currentSymbol = "BTCUSDT";
terminalPage.isCoinsChartInverted = false;
terminalPage.isCoinsRsiInverted = false;
terminalPage.isCoinsAoInverted = false;
terminalPage.isCoinsMacdInverted = false;
terminalPage.coinsPriceScaleMode = normalizeChartPriceScaleMode(
readCoinsPrefs().priceScaleMode
);
terminalPage.drawingTools = null;
terminalPage.rsiDrawingTools = null;
terminalPage.macdDrawingTools = null;
terminalPage.aoDrawingTools = null;
let disposeMacdAlertUi =
null;
terminalPage.activeDrawPane = "chart";










const sharedDrawUndo =
createSharedDrawUndoStack();
terminalPage.terminalSharedDrawUndoMounted = false;
terminalPage.chartIndicators = null;
terminalPage.terminalMultiChartApi = null;

/** Label in #current-symbol (updated on loadSymbol / exchange switch). */
terminalPage.displaySymbol = "";

terminalPage.candles = [];
terminalPage.symbolLoadSeq = 0;
terminalPage.historyExhausted = false;
terminalPage.historyLoadingOlder = false;
terminalPage.historyRangeUnsub = null;
const viewportSettleRaf =
{ value: 0 };
terminalPage.chartSwitchVeil = null;
let marketData = [];


let innerSortMode = "symbol";
let sortAsc = true;
terminalPage.flagSortActive = false;
let flagSortAsc = true;

terminalPage.searchQuery = "";
terminalPage.hasUrlSymbol = false;
let urlExchangeId = "";

terminalPage.favorites = loadFavoritesGroups();

terminalPage.allListings = [];
terminalPage.allBybitSymbols = [];
let usdcListings = [];
let indicesListings = [];
let newListings = [];
let innovationListings = [];
let stockListings = [];
let shareListings = [];
let etfListings = [];
let commodityListings = [];
let forexListings = [];
let currencyListings = [];

terminalPage.chart = null;
terminalPage.candleSeries = null;
terminalPage.rsiChart = null;

registerCoinsState({

get currentDataset(){
return terminalPage.currentDataset;
},
set currentDataset(v){
terminalPage.currentDataset = v;
},

get currentTF(){
return terminalPage.currentTF;
},
set currentTF(v){
terminalPage.currentTF = v;
},

get currentSymbol(){
return terminalPage.currentSymbol;
},
set currentSymbol(v){
terminalPage.currentSymbol = v;
},

get isCoinsChartInverted(){
return terminalPage.isCoinsChartInverted;
},
set isCoinsChartInverted(v){
terminalPage.isCoinsChartInverted = v;
},

get isCoinsRsiInverted(){
return terminalPage.isCoinsRsiInverted;
},
set isCoinsRsiInverted(v){
terminalPage.isCoinsRsiInverted = v;
},

get isCoinsAoInverted(){
return terminalPage.isCoinsAoInverted;
},
set isCoinsAoInverted(v){
terminalPage.isCoinsAoInverted = v;
},

get isCoinsMacdInverted(){
return terminalPage.isCoinsMacdInverted;
},
set isCoinsMacdInverted(v){
terminalPage.isCoinsMacdInverted = v;
},

get coinsPriceScaleMode(){
return terminalPage.coinsPriceScaleMode;
},
set coinsPriceScaleMode(v){
terminalPage.coinsPriceScaleMode =
normalizeChartPriceScaleMode(
v
);
},

get displaySymbol(){
return terminalPage.displaySymbol;
},
set displaySymbol(v){
terminalPage.displaySymbol = v;
},

get candles(){
return terminalPage.candles;
},
set candles(v){
terminalPage.candles = v;
},

get symbolLoadSeq(){
return terminalPage.symbolLoadSeq;
},
set symbolLoadSeq(v){
terminalPage.symbolLoadSeq = v;
},

get marketData(){
return marketData;
},
set marketData(v){
marketData = v;
},

get innerSortMode(){
return innerSortMode;
},
set innerSortMode(v){
innerSortMode = v;
},

get sortAsc(){
return sortAsc;
},
set sortAsc(v){
sortAsc = v;
},

get flagSortActive(){
return terminalPage.flagSortActive;
},
set flagSortActive(v){
terminalPage.flagSortActive = v;
},

get flagSortAsc(){
return flagSortAsc;
},
set flagSortAsc(v){
flagSortAsc = v;
},

get searchQuery(){
return terminalPage.searchQuery;
},
set searchQuery(v){
terminalPage.searchQuery = v;
},

get hasUrlSymbol(){
return terminalPage.hasUrlSymbol;
},
set hasUrlSymbol(v){
terminalPage.hasUrlSymbol = v;
},

get urlExchangeId(){
return urlExchangeId;
},
set urlExchangeId(v){
urlExchangeId =
String(
v ||
""
);
},

get favorites(){
return terminalPage.favorites;
},
set favorites(v){
terminalPage.favorites = v;
},

get allListings(){
return terminalPage.allListings;
},
set allListings(v){
terminalPage.allListings = v;
},

get allBybitSymbols(){
return terminalPage.allBybitSymbols;
},
set allBybitSymbols(v){
terminalPage.allBybitSymbols = v;
},

get usdcListings(){
return usdcListings;
},
set usdcListings(v){
usdcListings = v;
},

get indicesListings(){
return indicesListings;
},
set indicesListings(v){
indicesListings = v;
},

get newListings(){
return newListings;
},
set newListings(v){
newListings = v;
},

get innovationListings(){
return innovationListings;
},
set innovationListings(v){
innovationListings = v;
},

get stockListings(){
return stockListings;
},
set stockListings(v){
stockListings = v;
},

get shareListings(){
return shareListings;
},
set shareListings(v){
shareListings = v;
},

get etfListings(){
return etfListings;
},
set etfListings(v){
etfListings = v;
},

get commodityListings(){
return commodityListings;
},
set commodityListings(v){
commodityListings = v;
},

get forexListings(){
return forexListings;
},
set forexListings(v){
forexListings = v;
},

get currencyListings(){
return currencyListings;
},
set currencyListings(v){
currencyListings = v;
},

get candleSeries(){
return terminalPage.candleSeries;
},
set candleSeries(v){
terminalPage.candleSeries = v;
},

get chart(){
return terminalPage.chart;
},
set chart(v){
terminalPage.chart = v;
},

get rsiChart(){
return terminalPage.rsiChart;
},
set rsiChart(v){
terminalPage.rsiChart = v;
},

get drawingTools(){
return terminalPage.drawingTools;
},
set drawingTools(v){
terminalPage.drawingTools = v;
}

});




/* =========================================================
   SYMBOLS
========================================================= */


/* =========================================================
   CHARTS
========================================================= */

const mainChart =
createCandlestickChart(
document.getElementById("chart"),
{
priceScaleMode:
normalizeChartPriceScaleMode(
readCoinsPrefs().priceScaleMode
)
}
);

terminalPage.chart =
mainChart.chart;

terminalPage.candleSeries =
createPriceSeriesHost(
terminalPage.chart,
mainChart.series,
loadChartDisplayStyle()
);









bindTerminalHistoryLazyLoad(terminalHistoryHost);

window.addEventListener(
TERMINAL_HISTORY_DEPTH_EVENT,
()=>{

if(
terminalPage.candles.length <
getTerminalHistoryDepth()
){
terminalPage.historyExhausted =
false;
}

}
);

const chartWrapEl =
document.getElementById(
"chart-wrap"
);

const chartStackPanesEl =
document.getElementById(
"charts-stack-panes"
);

terminalPage.chartSwitchVeil =
createCoinsChartSwitchVeil(
()=>{

/*
 * В сетке крышка на весь стек гасила соседние ячейки.
 * Затемняется только основная ячейка.
 */
if(
document.body.classList.contains(
"coins-multi-chart-on"
)
){
return document.querySelector(
".coins-chart-slot--0"
);
}

return chartStackPanesEl;

},
()=>
terminalPage.symbolLoadSeq
);

const chartEl =
document.getElementById(
"chart"
);

const rsiChartEl =
document.getElementById(
"rsi-chart"
);

const chartTouchLayerEl =
document.getElementById(
"tablet-probe-touch-layer"
);
































markTabletChartBody();

let unmountCoinsScaleInvertMenu =
()=>{};

if(
isTerminalPage
){
applyCoinsChartInversion(
terminalCoinsHost, readCoinsPrefs().invertChart === true
);
applyCoinsAoInversion(
terminalCoinsHost, readCoinsPrefs().invertAoChart === true
);
applyCoinsMacdInversion(
terminalCoinsHost, readCoinsPrefs().invertMacdChart === true
);
applyCoinsChartPriceScaleMode(
terminalCoinsHost, readCoinsPrefs().priceScaleMode,
{
recalc:
false
}
);
unmountCoinsScaleInvertMenu =
mountCoinsScaleInvertMenu({
get chart(){ return terminalPage.chart; },
get chartEl(){ return chartEl; },
get chartWrapEl(){ return chartWrapEl; },
get rsiChart(){ return terminalPage.rsiChart; },
get coinsPriceScaleMode(){ return terminalPage.coinsPriceScaleMode; },
get isCoinsChartInverted(){ return terminalPage.isCoinsChartInverted; },
get isCoinsRsiInverted(){ return terminalPage.isCoinsRsiInverted; },
get isCoinsAoInverted(){ return terminalPage.isCoinsAoInverted; },
get isCoinsMacdInverted(){ return terminalPage.isCoinsMacdInverted; },
getPaneChart(id){
return terminalPage.chartIndicators?.getIndicator?.(
id
)?.getChart?.() ||
null;
},
get shouldIgnoreListKeyNav(){ return terminalPage.shouldIgnoreListKeyNav; },
setCoinsChartPriceScaleMode: terminalPage.setCoinsChartPriceScaleMode,
toggleCoinsChartInversion: terminalPage.toggleCoinsChartInversion,
toggleCoinsRsiInversion: terminalPage.toggleCoinsRsiInversion,
toggleCoinsAoInversion: terminalPage.toggleCoinsAoInversion,
toggleCoinsMacdInversion: terminalPage.toggleCoinsMacdInversion
})
}

terminalPage.priceHudCtrl = {
stop(){},
refresh(){}
};

let unmountTabletGestures =
()=>{};

let unmountTabletCrosshair =
()=>{};

/** iPad: true пока удержание probe (блокирует sync RSI pan) */


let abortTabletPan =
()=>{};

let cancelTabletPanGesture =
()=>{};

terminalPage.coinsTabletCtrl = null;

/* =========================================================
   CHART INIT (price scale, RSI)
========================================================= */

const priceScaleTouchHooks = {
getFallbackPriceRange(){
return getVisibleCandlesPriceRange(
terminalPage.chart,
terminalPage.candleSeries
);
},
onInteraction(){
terminalPage.priceHudCtrl.refresh?.();
},
onScaleFrame(){
terminalPage.drawingTools?.holdChartPanRedraw?.();
},
onDragStart(){
terminalPage.drawingTools?.holdChartPanRedraw?.();
},
onDragEnd(){
terminalPage.drawingTools?.bumpChartPanRedraw?.();
},
onReset(){
terminalPage.drawingTools?.bumpChartPanRedraw?.();
}
};

const rsiPriceScaleTouchHooks = {
fixedAutoscaleRange:{
min:0,
max:100
},
scaleMargins:{
top:0,
bottom:0
},
getFallbackPriceRange(){
return {
min:0,
max:100
};
},
onInteraction(){},
onScaleFrame(){},
onDragStart(){},
onDragEnd(){},
onReset(){}
};

terminalPage.tabletPriceScaleCtrl =
mountTabletPriceScaleTouch(
terminalPage.chart,
document.getElementById(
"price-scale-touch-strip"
),
chartEl,
terminalPage.candleSeries,
priceScaleTouchHooks
);



applyTabletMainChartScroll(
terminalPage.chart
);

const rsi =
createRSIChart(
document.getElementById("rsi-chart")
);

terminalPage.rsiChart =
rsi.chart;

applyCoinsRsiInversion(
terminalCoinsHost, readCoinsPrefs().invertRsiChart === true
);

const rsiSeries =
rsi.series;

terminalPage.coinsFutureTimeAnchorSeries =
terminalPage.rsiChart.addLineSeries({

color:
"rgba(0,0,0,0)",

lineWidth:
1,

lastValueVisible:
false,

priceLineVisible:
false,

crosshairMarkerVisible:
false,

autoscaleInfoProvider:
()=>({

priceRange:{

minValue:
0,

maxValue:
100

}

})

});

applyTabletRsiChartOptions(
terminalPage.rsiChart
);

if(
isTabletChartViewport()
){

mountTabletPriceScaleTouch(
terminalPage.rsiChart,
document.getElementById(
"rsi-scale-touch-strip"
),
rsiChartEl,
rsiSeries,
rsiPriceScaleTouchHooks
);

}

/*
  Кеш точек RSI: пересборка только при данных свечей;
  худ обновляется от курсора (как в TradingView).
*/
terminalPage.rsiPointsCache = [];

const rsiHudValue =
document.getElementById(
"rsi-hud-value"
);

const rsiHudPeriodEl =
document.getElementById(
"rsi-hud-period"
);

terminalPage.rsiPaneSettings = normalizeRsiPaneSettings(
defaultRsiPaneSettings()
);







syncRsiHudPeriod(terminalCoinsHost);
syncRsiLevelDom(terminalCoinsHost);













terminalPage.rsiPaneActive = true;



terminalPage.rsiRebuildSeq = 0;





















const chartCrosshairLink =
linkChartsCrosshair({
mainChart:terminalPage.chart,
linkedChart:terminalPage.rsiChart,
mainSeries:terminalPage.candleSeries,
linkedSeries:rsiSeries,
linkedVertOverlayEl:document.getElementById(
"linked-crosshair-vert"
),
chartWrapEl,
chartEl,
linkedWrapEl:document.getElementById(
"rsi-wrap"
),
linkedChartEl:document.getElementById(
"rsi-chart"
),
crosshairTimeLabelEl:document.getElementById(
"crosshair-time-label"
),
crosshairPriceLabelEl:document.getElementById(
"crosshair-price-label"
),
onLinkedCrosshairTime:terminalPage.updateRsiHudFromCrosshairTime,
onLinkedCrosshairRsiValue:terminalPage.setRsiHudValue,
onLinkedCrosshairClear(){
const last =
terminalPage.rsiPointsCache[
terminalPage.rsiPointsCache.length -
1
];

setRsiHudValue(
terminalCoinsHost, last?.value ??
null
);
},
getLinkedValueAtTime(time){
const ts =
rsiCrosshairUnix(terminalCoinsHost, time);

if(
ts === null
){
return null;
}

return rsiLookupAtOrBefore(terminalCoinsHost, ts);
},
getMainValueAtTime(time){
const ts =
rsiCrosshairUnix(terminalCoinsHost, time);

if(
ts === null
){
return null;
}

return candleCloseAtOrBefore(terminalCoinsHost, ts);
},
getExtraPanes:
terminalPage.extraIndicatorCrosshairPanes
});

terminalPage.chart.subscribeCrosshairMove(param=>{

if(
isUserCrosshairEvent(param)
){
return;
}

updateRsiHudFromCrosshairTime(terminalCoinsHost, param.time);

});

if(
isTerminalMultiChartLayout()
){
document.body.classList.add(
"coins-multi-chart-on"
);
}

try{

mountDrawToolbar(
document.getElementById("draw-toolbar"),
{
showDrawingsVisibilityToggle:
true,
showMagnetToggle:
true
}
);
mountDrawToolIcons(
document
);
mountTerminalDxBall();
mountTerminalChecklist();

}catch(err){

console.error("Draw toolbar mount failed:", err);

}

terminalPage.mainSetDrawTool = null;
terminalPage.rsiSetDrawTool = null;
terminalPage.macdSetDrawTool = null;
terminalPage.aoSetDrawTool = null;
const drawClearAllPeers =
{
call:
null
};





const rsiWrapEl =
document.getElementById(
"rsi-wrap"
);
const macdWrapEl =
document.getElementById(
"macd-wrap"
);
const aoWrapEl =
document.getElementById(
"ao-wrap"
);











const chartsStackEl =
document.getElementById(
"charts-stack"
);

chartsStackEl?.addEventListener(
"pointermove",
e=>{

const pane =
resolveCoinsDrawPaneFromPointer(
terminalCoinsHost, e.clientY
);

if(
pane
){
setActiveDrawPane(
terminalCoinsHost, pane
);
}

},
true
);

chartWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalCoinsHost, "chart"
),
true
);

rsiWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalCoinsHost, "rsi"
),
true
);

macdWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalCoinsHost, "macd"
),
true
);

aoWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalCoinsHost, "ao"
),
true
);




mountChartSnapshot({
getSymbol:()=>
terminalPage.currentSymbol,
getTf:()=>
terminalPage.currentTF,
getExchangeName:()=>
getActiveExchangeDefinition().name
});

registerCoinsChartLayoutContext({
getCandles:()=>
replayVisibleCandles(terminalPage.candles),
chart: terminalPage.chart,
chartEl,
getTf:()=>
terminalPage.currentTF,
getChartIndicators:()=>
terminalPage.chartIndicators,
getRsiChart:()=>
terminalPage.rsiChart,
rsiPaneActive:()=>
terminalPage.rsiPaneActive,
layoutRsiBand: terminalPage.layoutRsiBand,
applyCoinsChartViewport,
refreshCoinsChartBarSpacing,
getDrawingTools:()=>
terminalPage.drawingTools,
getLinkedDrawingTools:()=>
[
terminalPage.rsiDrawingTools,
terminalPage.macdDrawingTools,
terminalPage.aoDrawingTools
].filter(
Boolean
),
viewportSettleRaf
});

if(
isTabletChartViewport()
){

try{
terminalPage.chart.clearCrosshairPosition();
}catch{
/* ignore */
}

}

if(
TABLET_USE_CUSTOM_TOUCH_PAN &&
isTabletChartViewport()
){

void mountCoinsTabletController({
chart: terminalPage.chart,
chartEl,
chartTouchLayerEl,
chartWrapEl,
rsiChart: terminalPage.rsiChart,
candleSeries: terminalPage.candleSeries,
getDrawingTools: ()=> terminalPage.drawingTools,
getTabletPriceScale: ()=> terminalPage.tabletPriceScaleCtrl,
updateRsiHudFromCrosshairTime: terminalPage.updateRsiHudFromCrosshairTime,
getRsiHudFallbackValue(){
const last =
terminalPage.rsiPointsCache[
terminalPage.rsiPointsCache.length -
1
];

return (
last?.value ??
null
);
},
setRsiHudValue: terminalPage.setRsiHudValue
}).then(
ctrl=>{

terminalPage.coinsTabletCtrl =
ctrl;

abortTabletPan =
ctrl.abortPan;

cancelTabletPanGesture =
ctrl.cancelCurrentGesture;

unmountTabletGestures =
ctrl.dispose;

unmountTabletCrosshair =
ctrl.dispose;

}
).catch(
err=>{
console.warn(
"Coins tablet controller:",
err
);
}
);

}

/* =========================================================
   SYMBOLS
========================================================= */













terminalPage.terminalBybitReloading = false;



window.addEventListener(
"bybit-network-retry",
()=>{

if(
isActiveRealtimeMarketDataset(
terminalPage.currentDataset
)
){
void reloadTerminalBybitData(terminalCoinsHost);
}

}
);

window.addEventListener(
"trade-book-open-symbol",
e=>{

const symbol =
String(
e.detail?.symbol ||
""
).trim().toUpperCase();
const tf =
String(
e.detail?.tf ||
""
).trim();

if(
!symbol
){
return;
}

void loadSymbol(
terminalHistoryHost, symbol
);

if(
tf &&
COINS_TF_VALUES.has(
tf
)
){
void setCoinsTimeframe(
terminalCoinsHost, tf
);
}

}
);

window.addEventListener(
"bybit-symbols-updated",
e=>{

const symbols =
e.detail?.symbols;

if(
!Array.isArray(symbols) ||
!symbols.length
){
return;
}

applyInstrumentLists(
terminalCoinsHost, symbols
);

generateMarketData();
renderList();

}
);












/* =========================================================
   LOAD SYMBOL
========================================================= */



















window.addEventListener(
"resize",
scheduleResizeCharts
);

const chartWrapForResize =
document.getElementById("chart-wrap");

if(
chartWrapForResize &&
typeof ResizeObserver !==
"undefined"
){

const chartResizeObserver =
new ResizeObserver(
scheduleResizeCharts
);

chartResizeObserver.observe(chartWrapForResize);

const rsiWrapEl =
document.getElementById("rsi-wrap");

if(rsiWrapEl){
chartResizeObserver.observe(rsiWrapEl);
}

const volumeWrapEl =
document.getElementById("volume-wrap");

if(volumeWrapEl){
chartResizeObserver.observe(volumeWrapEl);
}

const macdWrapForResize =
document.getElementById("macd-wrap");

if(macdWrapForResize){
chartResizeObserver.observe(macdWrapForResize);
}

}

if(
isTerminalPage
){

mountCoinsLayoutResize(
{
onLayoutChange:
scheduleResizeCharts
}
);

}

/* =========================================================
   SYNC
========================================================= */





const unlinkTerminalRsiTimeScales =
linkPairedChartTimeScales(
terminalPage.chart,
terminalPage.rsiChart,
terminalPage.syncLinkedChartsLayout,
{
/*
 * Как на АлгоТрейдинге: не блокировать sync при pan.
 * Старый isLocked (layoutReady / tablet probe) оставлял RSI
 * без сдвига шкалы времени, пока свечи main уже ехали.
 */
isLocked:()=>
!terminalPage.rsiPaneActive ||
isCoinsPaneHeightDrag(),
/* RSI setData не должен двигать main — иначе смена ТФ мигает viewport. */
linkedDrivesMain:
false
}
);

if(
typeof window !==
"undefined"
){
window.addEventListener(
"pagehide",
()=>{
try{
unlinkTerminalRsiTimeScales?.();
}catch{
/* ignore */
}
},
{
once:
true
}
);
}

if(
terminalPage.rsiPaneActive
){
syncLinkedChartTimescales(
terminalPage.chart,
terminalPage.rsiChart
);
}

let unmountRsiTimeAxisDoubleTap =
()=>{};

if(
rsiChartEl
){

unmountRsiTimeAxisDoubleTap =
mountAxisDoubleTapReset(
rsiChartEl,
()=>{
applyDefaultZoom();
layoutRsiBand(terminalCoinsHost);
scheduleCoinsDrawRedraw(terminalCoinsHost);
}
);

}





/* =========================================================
   TF
========================================================= */

async function openActiveCellFull(
{
symbol,
tf
} = {}
){

const nextTf =
tf &&
COINS_TF_VALUES.has(
tf
)
? tf
: terminalPage.currentTF;
const tfChanged =
nextTf !==
terminalPage.currentTF;

if(
tfChanged
){
terminalPage.currentTF =
nextTf;
syncPrimaryTfToLayout(
terminalPage.currentTF
);
document.querySelectorAll(
".tf-btn"
).forEach(
btn=>{
btn.classList.toggle(
"active",
btn.dataset.tf ===
terminalPage.currentTF
);
}
);
}

const nextSym =
symbol
? String(
symbol
).trim().toUpperCase()
: terminalPage.currentSymbol;

if(
nextSym &&
nextSym !==
terminalPage.currentSymbol
){
setCoinsChartSymbol(
terminalCoinsHost, nextSym
);
await loadSymbol(
terminalHistoryHost, nextSym
);
return;
}

if(
tfChanged &&
terminalPage.currentSymbol
){
await loadSymbol(
terminalHistoryHost, terminalPage.currentSymbol
);
}

}



const COINS_POSITION_DRAW_HOTKEYS =
DRAW_TOOL_HOTKEYS;





document
.querySelectorAll(".tf-btn")
.forEach(btn=>{

btn.addEventListener(
"mousedown",
e=>{

if(
e.button ===
0
){
e.preventDefault();
}

}
);

btn.addEventListener(
"keydown",
e=>{

if(
e.code ===
"Space" ||
e.code ===
"Enter"
){
e.preventDefault();
}

}
);

btn.onclick = async ()=>{
if(
terminalPage.terminalMultiChartApi?.consumeTimeframe?.(
btn.dataset.tf
)
){
btn.blur();
return;
}
await setCoinsTimeframe(terminalCoinsHost, btn.dataset.tf);
btn.blur();
};

});

bindCoinsTfHotkeys(terminalCoinsHost);
bindCoinsPositionDrawHotkeys(terminalCoinsHost);

mountChartDisplayStyleUi({
root:
document.getElementById(
"coins-chart-type-bar"
),
getStyle:()=>
terminalPage.candleSeries?.getStyle?.() ||
loadChartDisplayStyle(),
onChange:
terminalPage.applyCoinsChartDisplayStyle
});

/* =========================================================
   FILTER
========================================================= */

const marketFilterEl =
document.getElementById(
"market-filter"
);

marketFilterEl?.addEventListener(
"change",
async e=>{

await switchCoinsMarket(
terminalCoinsHost, e.target.value
);
e.target.blur();

}
);

/* =========================================================
   TABLE
========================================================= */

















onFavoritesRemoteUpdate(()=>{

syncFavoriteButtonsFromStorage(terminalCoinsHost);

if(terminalPage.flagSortActive){
renderList();
}

});

window.addEventListener(
"favorites-local-changed",
()=>{
syncFavoriteButtonsFromStorage(terminalCoinsHost);
if(terminalPage.flagSortActive){
renderList();
}
}
);


/* =========================================================
   SORT
========================================================= */

document
.getElementById("table-header")
?.addEventListener("click", e=>{

const el =
e.target.closest(".sortable");

if(!el){
return;
}

const mode =
el.dataset.sort;

if(!mode){
return;
}

if(mode === "favorites"){

if(!terminalPage.flagSortActive){

terminalPage.flagSortActive = true;
flagSortAsc = true;

}else{

flagSortAsc = !flagSortAsc;

}

}else{

terminalPage.flagSortActive = false;

if(innerSortMode === mode){

sortAsc = !sortAsc;

}else{

innerSortMode = mode;
sortAsc = false;

}

}

persistCoinsPrefs();

renderList();

});

/* =========================================================
   KEYBOARD NAVIGATION
========================================================= */

const coinSearchEl =
document.getElementById(
"coin-search"
);

if(
coinSearchEl
){

mountQwertyKeyInput(
coinSearchEl,
{
onInput(){
terminalPage.searchQuery =
coinSearchEl.value;
renderList();
}
}
);

}

terminalPage.coinVolumeFilterMounted = false;











document.addEventListener(
"keydown",
async e=>{

if(shouldIgnoreListKeyNav(terminalCoinsHost, e)){
return;
}

const goDown =
e.code === "ArrowDown" ||
e.code === "Space" ||
e.key === " ";

const goUp =
e.code === "ArrowUp";

if(!goDown && !goUp){
return;
}

e.preventDefault();
await navigateCoinsList(
terminalCoinsHost, goDown ? 1 : -1
);

});



window.addEventListener(
"resize",
terminalPage.syncCoinsTabletListNav,
{
passive:true
}
);

window.addEventListener(
"trade-app-ready",
terminalPage.syncCoinsTabletListNav
);

/* =========================================================
   URL PARAMS
========================================================= */












/* =========================================================
   START
========================================================= */

document.addEventListener("click", e=>{

if(
e.target.closest(".coin-flag-wrap")
){
return;
}

closeAllCoinFlagMenus(terminalCoinsHost);

});





window.addEventListener(
EXCHANGE_CHANGED_EVENT,
e=>{
void handleExchangeChanged(
terminalCoinsHost, e
);
}
);

window.addEventListener(
"market-symbols-updated",
e=>{

const exchangeId =
String(
e?.detail?.exchangeId ||
""
).trim().toLowerCase();

if(
exchangeId &&
exchangeId !==
getActiveExchangeId()
){
return;
}

const symbols =
e?.detail?.symbols;

if(
!Array.isArray(
symbols
) ||
!symbols.length
){
return;
}

applyInstrumentLists(
terminalCoinsHost, symbols
);
generateMarketData();
renderList();

if(
!getCurrentSymbols().includes(
terminalPage.currentSymbol
)
){
resolveSymbolForExchange(
getActiveExchangeId()
);
highlightActiveSymbol();

if(
terminalPage.currentSymbol
){
void loadSymbol(
terminalHistoryHost, terminalPage.currentSymbol
);
}

}

}
);

window.addEventListener(
FEATURE_NAV_PREF_EVENT,
e=>{
if(
e?.detail?.feature &&
e.detail.feature !==
"algo-trading"
){
return;
}
void (async ()=>{
const viewingExtra =
isExtraCoinMarket(
terminalPage.currentDataset
);
await syncTerminalAlgoEarlyT3List(terminalCoinsHost);
const marketFilter =
document.getElementById(
"market-filter"
);
if(
marketFilter
){
marketFilter.value =
terminalPage.currentDataset;
}
if(
viewingExtra &&
!isExtraCoinMarket(
terminalPage.currentDataset
)
){
await switchCoinsMarket(
terminalCoinsHost, "all"
);
}else if(
isExtraCoinMarket(
terminalPage.currentDataset
)
){
generateMarketData();
await primeTickerSnapshots();
renderList();
highlightActiveSymbol();
}
})();
}
);





async function init(){

await syncTerminalAlgoEarlyT3List(terminalCoinsHost);

const chromeP =
mountTerminalDrawChrome({
get activeDrawPane(){ return terminalPage.activeDrawPane; },
set activeDrawPane(value){ terminalPage.activeDrawPane = value; },
get cancelTabletPanGesture(){ return cancelTabletPanGesture; },
get candleSeries(){ return terminalPage.candleSeries; },
get candles(){ return terminalPage.candles; },
get chart(){ return terminalPage.chart; },
get chartCrosshairLink(){ return chartCrosshairLink; },
get chartEl(){ return chartEl; },
get chartIndicators(){ return terminalPage.chartIndicators; },
set chartIndicators(value){ terminalPage.chartIndicators = value; },
get chartWrapEl(){ return chartWrapEl; },
get chartsStackEl(){ return chartsStackEl; },
get currentSymbol(){ return terminalPage.currentSymbol; },
get currentTF(){ return terminalPage.currentTF; },
get disposeMacdAlertUi(){ return disposeMacdAlertUi; },
set disposeMacdAlertUi(value){ disposeMacdAlertUi = value; },
get drawClearAllPeers(){ return drawClearAllPeers; },
get drawingTools(){ return terminalPage.drawingTools; },
set drawingTools(value){ terminalPage.drawingTools = value; },
get getRsiCandlesForDraw(){ return terminalPage.getRsiCandlesForDraw; },
get layoutRsiBand(){ return terminalPage.layoutRsiBand; },
get macdDrawingTools(){ return terminalPage.macdDrawingTools; },
set macdDrawingTools(value){ terminalPage.macdDrawingTools = value; },
get macdSetDrawTool(){ return terminalPage.macdSetDrawTool; },
set macdSetDrawTool(value){ terminalPage.macdSetDrawTool = value; },
get macdWrapEl(){ return macdWrapEl; },
get aoDrawingTools(){ return terminalPage.aoDrawingTools; },
set aoDrawingTools(value){ terminalPage.aoDrawingTools = value; },
get aoSetDrawTool(){ return terminalPage.aoSetDrawTool; },
set aoSetDrawTool(value){ terminalPage.aoSetDrawTool = value; },
get aoWrapEl(){ return aoWrapEl; },
get mainSetDrawTool(){ return terminalPage.mainSetDrawTool; },
set mainSetDrawTool(value){ terminalPage.mainSetDrawTool = value; },
get mountSharedDrawSelectionDismiss(){ return terminalPage.mountSharedDrawSelectionDismiss; },
get mountTerminalSharedDrawUndoKeyboard(){ return terminalPage.mountTerminalSharedDrawUndoKeyboard; },
get onRsiSettingsChange(){ return terminalPage.onRsiSettingsChange; },
get overlayStyleBarDelegateIfNeeded(){ return terminalPage.overlayStyleBarDelegateIfNeeded; },
get priceHudCtrl(){ return terminalPage.priceHudCtrl; },
get priceScaleTouchHooks(){ return priceScaleTouchHooks; },
get publishMacdAlertValue(){ return terminalPage.publishMacdAlertValue; },
get rsi(){ return rsi; },
get rsiChart(){ return terminalPage.rsiChart; },
get rsiDrawingTools(){ return terminalPage.rsiDrawingTools; },
set rsiDrawingTools(value){ terminalPage.rsiDrawingTools = value; },
get rsiPaneActive(){ return terminalPage.rsiPaneActive; },
get rsiPointsCache(){ return terminalPage.rsiPointsCache; },
get rsiPriceScaleTouchHooks(){ return rsiPriceScaleTouchHooks; },
get rsiSeries(){ return rsiSeries; },
get rsiSetDrawTool(){ return terminalPage.rsiSetDrawTool; },
set rsiSetDrawTool(value){ terminalPage.rsiSetDrawTool = value; },
get rsiWrapEl(){ return rsiWrapEl; },
get setRsiHudValue(){ return terminalPage.setRsiHudValue; },
get setRsiPaneActive(){ return terminalPage.setRsiPaneActive; },
get sharedDrawUndo(){ return sharedDrawUndo; },
get symbolHasMacdAlerts(){ return terminalPage.symbolHasMacdAlerts; },
get updateRsiHudFromCrosshairTime(){ return terminalPage.updateRsiHudFromCrosshairTime; },
get wireCoinsLinkedDrawPanRedraw(){ return terminalPage.wireCoinsLinkedDrawPanRedraw; }
})

void ensureCloudReady().then(()=>{
void terminalPage.drawingTools?.refreshDrawToolsAccessUi?.();
});

applyCoinsPrefs();
mountCoinVolumeFilter(terminalCoinsHost);

const urlExchangeAllowed =
await resolveUrlExchangeDeepLink({
silentSwitch:
true
});

if(
!urlExchangeAllowed
){
terminalPage.hasUrlSymbol =
false;
urlExchangeId =
"";
resolveInitialSymbolAndTf();
}else if(
coinsState().diaryTradeDeepLink?.history
){
const lastTf =
readLastViewForExchange(
getActiveExchangeId()
).tf;

if(
lastTf &&
COINS_TF_VALUES.has(
lastTf
)
){
terminalPage.currentTF =
lastTf;

try{
const params =
new URLSearchParams(
window.location.search
);

if(
params.get(
"tf"
) !==
lastTf
){
params.set(
"tf",
lastTf
);
const qs =
params.toString();
history.replaceState(
null,
"",
`${window.location.pathname || "/"}${qs ? `?${qs}` : ""}`
);
}
}catch{
/* ignore */
}
}
}

mountCoinsListRefreshControls();

mountCoinsChartHeaderFlag(terminalCoinsHost);

terminalPage.terminalMultiChartApi =
initTerminalMultiChart({
forceSingleChart:
terminalPage.hasUrlSymbol,
getSymbol:()=>
terminalPage.currentSymbol,
getPrimaryTf:()=>
terminalPage.currentTF,
setPrimaryTf:
terminalPage.setCoinsTimeframe,
setHeaderSymbol:
terminalPage.setCoinsChartSymbol,
getRsiLineLook:()=>
terminalPage.rsiPaneSettings,
getIndicatorEnabled:id=>
terminalPage.chartIndicators?.getIndicator?.(
id
)?.isEnabled?.(),
openChartFull:
openActiveCellFull,
getPrimaryChart:()=>
terminalPage.chart,
getPrimaryRsiChart:()=>
terminalPage.rsiChart,
getDrawTool:()=>
terminalPage.drawingTools?.getTool?.() ||
terminalPage.drawingTools?.tool,
getDrawingTools:()=>
terminalPage.drawingTools,
scheduleResizeCharts,
setRsiPaneActive: terminalPage.setRsiPaneActive,
onMultiChartLayout:()=>{
scheduleResizeCharts();
},
onSingleChartLayout:()=>{
scheduleResizeCharts();
},
mountPicker:
mountTerminalLayoutPicker
});

if(
window.cryptoTerminalDesktop?.isDesktop ||
window.cryptoTerminalDesktop?.webTrading
){
void import(
"./script-terminal-status.js?v=dadfd912"
).then(
m=>
m.mountScriptTerminalStatus?.()
).catch(
err=>{
console.warn(
"[terminal] script terminal status:",
err
);
}
);
}

if(
shouldRunScriptBackgroundJobs()
){
void import(
"./script-scan-background.js?v=73187e10"
).then(
m=>
m.resumeScriptScanBackgroundJob?.()
).catch(
err=>{
console.warn(
"[terminal] script scan background:",
err
);
}
);
}

terminalPage.favorites =
loadFavoritesGroups();

const marketFilter =
document.getElementById("market-filter");

syncCoinsMarketFilterOptions(terminalCoinsHost);

if(marketFilter){
marketFilter.value = terminalPage.currentDataset;
}

if(!terminalPage.hasUrlSymbol){
resolveInitialSymbolAndTf();
}else if(
!COINS_TF_VALUES.has(terminalPage.currentTF)
){
terminalPage.currentTF = "60";
}

setCoinsChartSymbol(
terminalCoinsHost, terminalPage.currentSymbol || terminalPage.displaySymbol
);

applyUrlTimeframe(terminalCoinsHost);

await refreshCoinsMarketUi(terminalCoinsHost).catch(
err=>{
console.warn(
"Terminal market ui:",
err
);
}
);

if(
!terminalPage.hasUrlSymbol
){
resolveSymbolForExchange(
getActiveExchangeId()
);
}else if(
terminalPage.currentSymbol &&
!getCurrentSymbols().includes(
terminalPage.currentSymbol
)
){
terminalPage.hasUrlSymbol =
false;
resolveSymbolForExchange(
getActiveExchangeId()
);
}

setCoinsChartSymbol(
terminalCoinsHost, terminalPage.currentSymbol || terminalPage.displaySymbol
);

await loadSymbol(
terminalHistoryHost, terminalPage.currentSymbol || terminalPage.displaySymbol || "BTCUSDT"
);

await chromeP;

if(
terminalPage.candles.length
){
coinsDrawOnSymbolChange(terminalCoinsHost, {
skipRedraw:
true
});
terminalPage.chartIndicators?.notifySymbolChange?.();
terminalPage.chartIndicators?.flushIndicatorDataRefreshNow?.();
terminalPage.chartIndicators?.notifyMainChartOverlaysSync?.();
scheduleCoinsDrawRedraw(terminalCoinsHost);
}

void terminalPage.drawingTools?.refreshDrawToolsAccessUi?.();

syncCoinsTabletListNav(terminalCoinsHost);

mountDesktopOpenChartHandler(
{
loadSymbol: terminalPage.loadSymbol,
setTimeframe:
terminalPage.setCoinsTimeframe,
getSymbol:()=>
terminalPage.currentSymbol
}
);

mountTerminalReplay({
prepareReplay:()=>
terminalPage.terminalMultiChartApi?.collapseForReplay?.(),
getChart:()=>
terminalPage.chart,
getCandles:()=>
terminalPage.candles,
getDrawTool:()=>
terminalPage.drawingTools?.tool,
applySlice(){
terminalPage.candleSeries?.setData(
buildChartDisplayCandles()
);
},
restoreLive(){
terminalPage.candleSeries?.setData(
buildChartDisplayCandles()
);
},
rebuild(){
void rebuildRsiFromCandles(terminalCoinsHost);
terminalPage.chartIndicators?.notifyCandlesUpdate?.();
scheduleCoinsDrawRedraw(terminalCoinsHost);
}
});

}

function flushCoinsPrefs(){

commitCoinVolumeFilterFromInput(terminalCoinsHost);

/* Do not write lastViewByExchange here: on exchange switch the page reloads
 * after activeExchangeId already flipped, while currentSymbol is still the
 * previous exchange ticker — that would poison the destination exchange. */
persistCoinsPrefs({
persistExchangeView:
false
});

}

window.addEventListener(
"alert-streams-sync",
()=>{
syncBackgroundAlertStreams(
terminalPage.currentSymbol,
terminalPage.currentTF
);
}
);

window.addEventListener(
"beforeunload",
flushCoinsPrefs
);

window.addEventListener(
"pagehide",
flushCoinsPrefs
);

document.addEventListener(
"visibilitychange",
()=>{

if(document.visibilityState === "hidden"){
flushCoinsPrefs();
}

}
);

bootstrapCoinsPageState();
syncCoinVolumeFilterInput(terminalCoinsHost);

let liveOverlaySyncAt =
0;
let liveOverlayBarTime =
null;

function syncLiveChartOverlays(
bar
){

const time =
Number(
bar?.time
);
const now =
Date.now();
const newBar =
Number.isFinite(
time
) &&
time !==
liveOverlayBarTime;

if(
!newBar &&
now -
liveOverlaySyncAt <
1000
){
return;
}

liveOverlayBarTime =
Number.isFinite(
time
)
? time
: liveOverlayBarTime;
liveOverlaySyncAt =
now;
terminalPage.chartIndicators?.notifyMainChartOverlaysSync?.();

}

setCoinsTableHooks({
setCoinsChartSymbol: terminalPage.setCoinsChartSymbol,
loadSymbol: terminalPage.loadSymbol,
closeAllCoinFlagMenus: terminalPage.closeAllCoinFlagMenus,
applyCoinFavoriteGroup: terminalPage.applyCoinFavoriteGroup,
updateCoinFlagButton: terminalPage.updateCoinFlagButton,
rebuildRsiFromCandles: terminalPage.rebuildRsiFromCandles,
onTickerTick(
item
){
if(
!item ||
item.symbol !==
terminalPage.currentSymbol
){
return;
}

syncCoinsChartTurnover24(
terminalCoinsHost, item.symbol
);
},
repaintScaledCandles(){
if(isTerminalReplayActive()){
return;
}
const display =
buildChartDisplayCandles();
runWithPreservedVisibleLogicalRange(
terminalPage.chart,
()=>{
try{
terminalPage.candleSeries.setData(
display
);
}catch{
/* ignore */
}
}
);
const last =
display[
display.length -
1
];
applyChartPriceFormat(
terminalPage.candleSeries,
last?.close ??
1
);
rebuildRsiFromCandles(terminalCoinsHost);
terminalPage.chartIndicators?.notifyCandlesUpdate?.();
syncLiveChartOverlays(
last
);
},
applyChartLiveCandle(
bar
){
if(isTerminalReplayActive()){
return;
}
const painted =
quoteLiveBar(
bar
);
try{
terminalPage.candleSeries.update(
painted
);
}catch{
runWithPreservedVisibleLogicalRange(
terminalPage.chart,
()=>{

try{
terminalPage.candleSeries.setData(
buildChartDisplayCandles()
);
}catch{
try{
terminalPage.candleSeries.setData(
terminalPage.candles
);
}catch{
/* ignore */
}
}

}
);
}
/*
 * Format from the painted close. Raw USDT close (e.g. 1200) sets
 * minMove=0.01 and empties the ZEC/BTC scale a tick later.
 */
applyChartPriceFormat(
terminalPage.candleSeries,
painted?.close ??
1
);
syncLiveChartOverlays(
painted
);
terminalPage.priceHudCtrl.refresh?.();
}
});

setCoinsChartSymbol(
terminalCoinsHost, terminalPage.currentSymbol
);

applyUrlTimeframe(terminalCoinsHost);

init();
