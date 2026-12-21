const terminalPage = {};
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
} from "./alert-deep-link-exchange.js?v=26102dce";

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
} from "./auth-ui.js?v=57bbbb9c";

import {
getActiveAlerts,
isMacdAlert,
isRsiAlert
} from "./alerts.js?v=9623ec1e";

import {
persistFavoritesToCloud,
onFavoritesRemoteUpdate
} from "./cloud-sync.js?v=59113971";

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
} from "./alert-monitor.js?v=3efe46cc";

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
} from "./terminal/terminal-draw-chrome.js?v=c8ad6316";



import {
stopTickerStream
} from "./tickers.js?v=c7141190";

import {
mountCoinsListRefreshControls,
applyCoinsListRefreshInterval
} from "./terminal-list-refresh.js?v=272de7fd";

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
} from "./terminal/terminal-prefs.js?v=b4976b92";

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
} from "./terminal/terminal-table.js?v=cf8eb2b3";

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
} from "./terminal-multi-chart.js?v=12d069d6";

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
} from "./terminal/terminal-history.js?v=50ef5eb5";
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
} from "./terminal/terminal-coins-page.js?v=509fced0";

/* Bind module methods before page startup calls. */
terminalPage.allCoinsDrawTools = (...args) => allCoinsDrawTools(terminalPage, ...args);
terminalPage.applyCoinFavoriteGroup = (...args) => applyCoinFavoriteGroup(terminalPage, ...args);
terminalPage.applyCoinsAoInversion = (...args) => applyCoinsAoInversion(terminalPage, ...args);
terminalPage.applyCoinsChartDisplayStyle = (...args) => applyCoinsChartDisplayStyle(terminalPage, ...args);
terminalPage.applyCoinsChartInversion = (...args) => applyCoinsChartInversion(terminalPage, ...args);
terminalPage.applyCoinsChartPriceScaleMode = (...args) => applyCoinsChartPriceScaleMode(terminalPage, ...args);
terminalPage.applyCoinsMacdInversion = (...args) => applyCoinsMacdInversion(terminalPage, ...args);
terminalPage.applyCoinsRsiInversion = (...args) => applyCoinsRsiInversion(terminalPage, ...args);
terminalPage.applyInstrumentLists = (...args) => applyInstrumentLists(terminalPage, ...args);
terminalPage.applyUrlTimeframe = (...args) => applyUrlTimeframe(terminalPage, ...args);
terminalPage.bindCoinsPositionDrawHotkeys = (...args) => bindCoinsPositionDrawHotkeys(terminalPage, ...args);
terminalPage.bindCoinsTfHotkeys = (...args) => bindCoinsTfHotkeys(terminalPage, ...args);
terminalPage.bindTerminalHistoryLazyLoad = (...args) => bindTerminalHistoryLazyLoad(terminalPage, ...args);
terminalPage.buildRsiDisplayPoints = (...args) => buildRsiDisplayPoints(terminalPage, ...args);
terminalPage.candleCloseAtOrBefore = (...args) => candleCloseAtOrBefore(terminalPage, ...args);
terminalPage.closeAllCoinFlagMenus = (...args) => closeAllCoinFlagMenus(terminalPage, ...args);
terminalPage.coinsDrawHasActiveInteraction = (...args) => coinsDrawHasActiveInteraction(terminalPage, ...args);
terminalPage.coinsMarketHasSymbols = (...args) => coinsMarketHasSymbols(terminalPage, ...args);
terminalPage.commitCoinVolumeFilterFromInput = (...args) => commitCoinVolumeFilterFromInput(terminalPage, ...args);
terminalPage.drawToolsForPane = (...args) => drawToolsForPane(terminalPage, ...args);
terminalPage.extraIndicatorCrosshairPanes = (...args) => extraIndicatorCrosshairPanes(terminalPage, ...args);
terminalPage.formatRsiHud = (...args) => formatRsiHud(terminalPage, ...args);
terminalPage.formatTurnover24Label = (...args) => formatTurnover24Label(terminalPage, ...args);
terminalPage.getCoinsChartHeaderFlagBtn = (...args) => getCoinsChartHeaderFlagBtn(terminalPage, ...args);
terminalPage.getRsiCandlesForDraw = (...args) => getRsiCandlesForDraw(terminalPage, ...args);
terminalPage.handleExchangeChanged = (...args) => handleExchangeChanged(terminalPage, ...args);
terminalPage.initSymbols = (...args) => initSymbols(terminalPage, ...args);
terminalPage.isSelectableCoinsMarket = (...args) => isSelectableCoinsMarket(terminalPage, ...args);
terminalPage.isTabletCrosshairProbeLocked = (...args) => isTabletCrosshairProbeLocked(terminalPage, ...args);
terminalPage.isVisibleDrawWrap = (...args) => isVisibleDrawWrap(terminalPage, ...args);
terminalPage.layoutRsiBand = (...args) => layoutRsiBand(terminalPage, ...args);
terminalPage.loadRsiHtfHistory = (...args) => loadRsiHtfHistory(terminalPage, ...args);
terminalPage.loadVisibleTerminalHistory = (...args) => loadVisibleTerminalHistory(terminalPage, ...args);
terminalPage.maybeLoadOlderTerminalHistory = (...args) => maybeLoadOlderTerminalHistory(terminalPage, ...args);
terminalPage.mountCoinVolumeFilter = (...args) => mountCoinVolumeFilter(terminalPage, ...args);
terminalPage.mountCoinsChartHeaderFlag = (...args) => mountCoinsChartHeaderFlag(terminalPage, ...args);
terminalPage.mountSharedDrawSelectionDismiss = (...args) => mountSharedDrawSelectionDismiss(terminalPage, ...args);
terminalPage.mountTerminalSharedDrawUndoKeyboard = (...args) => mountTerminalSharedDrawUndoKeyboard(terminalPage, ...args);
terminalPage.navigateCoinsList = (...args) => navigateCoinsList(terminalPage, ...args);
terminalPage.normalizeChartEventSymbol = (...args) => normalizeChartEventSymbol(terminalPage, ...args);
terminalPage.onRsiSettingsChange = (...args) => onRsiSettingsChange(terminalPage, ...args);
terminalPage.overlayStyleBarDelegateIfNeeded = (...args) => overlayStyleBarDelegateIfNeeded(terminalPage, ...args);
terminalPage.persistCoinsAoInversion = (...args) => persistCoinsAoInversion(terminalPage, ...args);
terminalPage.persistCoinsChartInversion = (...args) => persistCoinsChartInversion(terminalPage, ...args);
terminalPage.persistCoinsChartPriceScaleMode = (...args) => persistCoinsChartPriceScaleMode(terminalPage, ...args);
terminalPage.persistCoinsMacdInversion = (...args) => persistCoinsMacdInversion(terminalPage, ...args);
terminalPage.persistCoinsRsiInversion = (...args) => persistCoinsRsiInversion(terminalPage, ...args);
terminalPage.publishMacdAlertValue = (...args) => publishMacdAlertValue(terminalPage, ...args);
terminalPage.publishRsiAlertValue = (...args) => publishRsiAlertValue(terminalPage, ...args);
terminalPage.refreshCoinsMarketUi = (...args) => refreshCoinsMarketUi(terminalPage, ...args);
terminalPage.reloadTerminalBybitData = (...args) => reloadTerminalBybitData(terminalPage, ...args);
terminalPage.resolveCoinsDrawPaneFromPointer = (...args) => resolveCoinsDrawPaneFromPointer(terminalPage, ...args);
terminalPage.restoreSymbolsFromStaleCache = (...args) => restoreSymbolsFromStaleCache(terminalPage, ...args);
terminalPage.rsiCrosshairUnix = (...args) => rsiCrosshairUnix(terminalPage, ...args);
terminalPage.rsiLookupAtOrBefore = (...args) => rsiLookupAtOrBefore(terminalPage, ...args);
terminalPage.setActiveDrawPane = (...args) => setActiveDrawPane(terminalPage, ...args);
terminalPage.setCoinsChartPriceScaleMode = (...args) => setCoinsChartPriceScaleMode(terminalPage, ...args);
terminalPage.setCoinsTimeframe = (...args) => setCoinsTimeframe(terminalPage, ...args);
terminalPage.setRsiHudValue = (...args) => setRsiHudValue(terminalPage, ...args);
terminalPage.setRsiPaneActive = (...args) => setRsiPaneActive(terminalPage, ...args);
terminalPage.settleTerminalHistoryAfterPaint = (...args) => settleTerminalHistoryAfterPaint(terminalPage, ...args);
terminalPage.shouldIgnoreListKeyNav = (...args) => shouldIgnoreListKeyNav(terminalPage, ...args);
terminalPage.switchCoinsMarket = (...args) => switchCoinsMarket(terminalPage, ...args);
terminalPage.symbolHasMacdAlerts = (...args) => symbolHasMacdAlerts(terminalPage, ...args);
terminalPage.symbolHasRsiAlerts = (...args) => symbolHasRsiAlerts(terminalPage, ...args);
terminalPage.syncCoinVolumeFilterInput = (...args) => syncCoinVolumeFilterInput(terminalPage, ...args);
terminalPage.syncCoinsFutureTimeAnchorSeries = (...args) => syncCoinsFutureTimeAnchorSeries(terminalPage, ...args);
terminalPage.syncCoinsMarketFilterOptions = (...args) => syncCoinsMarketFilterOptions(terminalPage, ...args);
terminalPage.syncCoinsPageTitle = (...args) => syncCoinsPageTitle(terminalPage, ...args);
terminalPage.syncCoinsSymbolLabel = (...args) => syncCoinsSymbolLabel(terminalPage, ...args);
terminalPage.syncCoinsTabletListNav = (...args) => syncCoinsTabletListNav(terminalPage, ...args);
terminalPage.syncFavoriteButtonsFromStorage = (...args) => syncFavoriteButtonsFromStorage(terminalPage, ...args);
terminalPage.syncLinkedChartsLayout = (...args) => syncLinkedChartsLayout(terminalPage, ...args);
terminalPage.syncRsiHudPeriod = (...args) => syncRsiHudPeriod(terminalPage, ...args);
terminalPage.syncRsiLevelDom = (...args) => syncRsiLevelDom(terminalPage, ...args);
terminalPage.syncTerminalAlgoEarlyT3List = (...args) => syncTerminalAlgoEarlyT3List(terminalPage, ...args);
terminalPage.toggleCoinsAoInversion = (...args) => toggleCoinsAoInversion(terminalPage, ...args);
terminalPage.toggleCoinsChartInversion = (...args) => toggleCoinsChartInversion(terminalPage, ...args);
terminalPage.toggleCoinsMacdInversion = (...args) => toggleCoinsMacdInversion(terminalPage, ...args);
terminalPage.toggleCoinsRsiInversion = (...args) => toggleCoinsRsiInversion(terminalPage, ...args);
terminalPage.updateCoinFlagButton = (...args) => updateCoinFlagButton(terminalPage, ...args);
terminalPage.updateCoinsChartHeaderFlag = (...args) => updateCoinsChartHeaderFlag(terminalPage, ...args);
terminalPage.updateRsiHudFromCrosshairTime = (...args) => updateRsiHudFromCrosshairTime(terminalPage, ...args);
terminalPage.wireCoinsLinkedDrawPanRedraw = (...args) => wireCoinsLinkedDrawPanRedraw(terminalPage, ...args);
terminalPage.COINS_TF_HOTKEYS = COINS_TF_HOTKEYS;
terminalPage.COINS_TF_VALUES = COINS_TF_VALUES;
terminalPage.TERMINAL_VISIBLE_BARS = TERMINAL_VISIBLE_BARS;
terminalPage.appendFutureWhitespaceBars = appendFutureWhitespaceBars;
terminalPage.applyChartPriceFormat = applyChartPriceFormat;
terminalPage.buildChartDisplayCandles = buildChartDisplayCandles;
terminalPage.applyChartPriceScaleMode = applyChartPriceScaleMode;
terminalPage.applyCoinsListRefreshInterval = applyCoinsListRefreshInterval;
terminalPage.applyMergedTerminalCandles = (...args) => applyMergedTerminalCandles(terminalPage, ...args);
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
terminalPage.loadSymbol = (...args) => loadSymbol(terminalPage, ...args);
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
terminalPage.rebuildRsiFromCandles = (...args) => rebuildRsiFromCandles(terminalPage, ...args);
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
terminalPage.coinsDrawOnSymbolChange = (...args) => coinsDrawOnSymbolChange(terminalPage, ...args);
terminalPage.dispatchChartCandlesLoaded = (...args) => dispatchChartCandlesLoaded(terminalPage, ...args);
terminalPage.dispatchChartSwitchCandlesApply = (...args) => dispatchChartSwitchCandlesApply(terminalPage, ...args);
terminalPage.dispatchChartSwitchStart = (...args) => dispatchChartSwitchStart(terminalPage, ...args);
terminalPage.formatCoinsSymbolLabel = (...args) => formatCoinsSymbolLabel(terminalPage, ...args);
terminalPage.getActiveExchangeDefinition = getActiveExchangeDefinition;
terminalPage.isSlowHistoryLink = isSlowHistoryLink;
terminalPage.isTradePage = isTradePage;
terminalPage.logicalIndexShift = logicalIndexShift;
terminalPage.peekHistoryCache = peekHistoryCache;
terminalPage.markTerminalRsiPending = markTerminalRsiPending;
terminalPage.noteTerminalRsiViewportReady = noteTerminalRsiViewportReady;
terminalPage.revealTerminalRsiPane = revealTerminalRsiPane;
terminalPage.refreshCoinsChartBarSpacing = refreshCoinsChartBarSpacing;
terminalPage.refreshTerminalHistoryTail = (...args) => refreshTerminalHistoryTail(terminalPage, ...args);
terminalPage.rememberTerminalHistory = (...args) => rememberTerminalHistory(terminalPage, ...args);
terminalPage.replaceCoinsChartCandles = replaceCoinsChartCandles;
terminalPage.resetCoinsChartPriceScale = (...args) => resetCoinsChartPriceScale(terminalPage, ...args);
terminalPage.scheduleChartLayoutSettled = (...args) => scheduleChartLayoutSettled(terminalPage, ...args);
terminalPage.scheduleCoinsDrawRedraw = (...args) => scheduleCoinsDrawRedraw(terminalPage, ...args);
terminalPage.setCoinsChartStatus = (...args) => setCoinsChartStatus(terminalPage, ...args);
terminalPage.setCoinsChartSymbol = (...args) => setCoinsChartSymbol(terminalPage, ...args);
terminalPage.settleCoinsChartViewport = settleCoinsChartViewport;
terminalPage.slowHistoryPageLimit = slowHistoryPageLimit;
terminalPage.startPriceHud = (...args) => startPriceHud(terminalPage, ...args);
terminalPage.startRealtime = startRealtime;
terminalPage.stopLivePriceFallbacks = stopLivePriceFallbacks;
terminalPage.syncBackgroundAlertStreams = syncBackgroundAlertStreams;
terminalPage.syncCoinsChartLinkedViewports = syncCoinsChartLinkedViewports;
terminalPage.syncCoinsChartTurnover24 = (...args) => syncCoinsChartTurnover24(terminalPage, ...args);
terminalPage.unbindTerminalHistoryLazyLoad = (...args) => unbindTerminalHistoryLazyLoad(terminalPage, ...args);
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









bindTerminalHistoryLazyLoad(terminalPage);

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
terminalPage, readCoinsPrefs().invertChart === true
);
applyCoinsAoInversion(
terminalPage, readCoinsPrefs().invertAoChart === true
);
applyCoinsMacdInversion(
terminalPage, readCoinsPrefs().invertMacdChart === true
);
applyCoinsChartPriceScaleMode(
terminalPage, readCoinsPrefs().priceScaleMode,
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
terminalPage, readCoinsPrefs().invertRsiChart === true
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







syncRsiHudPeriod(terminalPage);
syncRsiLevelDom(terminalPage);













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
terminalPage, last?.value ??
null
);
},
getLinkedValueAtTime(time){
const ts =
rsiCrosshairUnix(terminalPage, time);

if(
ts === null
){
return null;
}

return rsiLookupAtOrBefore(terminalPage, ts);
},
getMainValueAtTime(time){
const ts =
rsiCrosshairUnix(terminalPage, time);

if(
ts === null
){
return null;
}

return candleCloseAtOrBefore(terminalPage, ts);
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

updateRsiHudFromCrosshairTime(terminalPage, param.time);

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
terminalPage, e.clientY
);

if(
pane
){
setActiveDrawPane(
terminalPage, pane
);
}

},
true
);

chartWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalPage, "chart"
),
true
);

rsiWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalPage, "rsi"
),
true
);

macdWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalPage, "macd"
),
true
);

aoWrapEl?.addEventListener(
"pointerenter",
()=>
setActiveDrawPane(
terminalPage, "ao"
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
void reloadTerminalBybitData(terminalPage);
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
terminalPage, symbol
);

if(
tf &&
COINS_TF_VALUES.has(
tf
)
){
void setCoinsTimeframe(
terminalPage, tf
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
terminalPage, symbols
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
layoutRsiBand(terminalPage);
scheduleCoinsDrawRedraw(terminalPage);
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
terminalPage, nextSym
);
await loadSymbol(
terminalPage, nextSym
);
return;
}

if(
tfChanged &&
terminalPage.currentSymbol
){
await loadSymbol(
terminalPage, terminalPage.currentSymbol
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
await setCoinsTimeframe(terminalPage, btn.dataset.tf);
btn.blur();
};

});

bindCoinsTfHotkeys(terminalPage);
bindCoinsPositionDrawHotkeys(terminalPage);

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
terminalPage, e.target.value
);
e.target.blur();

}
);

/* =========================================================
   TABLE
========================================================= */

















onFavoritesRemoteUpdate(()=>{

syncFavoriteButtonsFromStorage(terminalPage);

if(terminalPage.flagSortActive){
renderList();
}

});

window.addEventListener(
"favorites-local-changed",
()=>{
syncFavoriteButtonsFromStorage(terminalPage);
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

if(shouldIgnoreListKeyNav(terminalPage, e)){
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
terminalPage, goDown ? 1 : -1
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

closeAllCoinFlagMenus(terminalPage);

});





window.addEventListener(
EXCHANGE_CHANGED_EVENT,
e=>{
void handleExchangeChanged(
terminalPage, e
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
terminalPage, symbols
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
terminalPage, terminalPage.currentSymbol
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
await syncTerminalAlgoEarlyT3List(terminalPage);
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
terminalPage, "all"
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

await syncTerminalAlgoEarlyT3List(terminalPage);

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
mountCoinVolumeFilter(terminalPage);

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

mountCoinsChartHeaderFlag(terminalPage);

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

syncCoinsMarketFilterOptions(terminalPage);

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
terminalPage, terminalPage.currentSymbol || terminalPage.displaySymbol
);

applyUrlTimeframe(terminalPage);

await refreshCoinsMarketUi(terminalPage).catch(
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
terminalPage, terminalPage.currentSymbol || terminalPage.displaySymbol
);

await loadSymbol(
terminalPage, terminalPage.currentSymbol || terminalPage.displaySymbol || "BTCUSDT"
);

await chromeP;

if(
terminalPage.candles.length
){
coinsDrawOnSymbolChange(terminalPage, {
skipRedraw:
true
});
terminalPage.chartIndicators?.notifySymbolChange?.();
terminalPage.chartIndicators?.flushIndicatorDataRefreshNow?.();
terminalPage.chartIndicators?.notifyMainChartOverlaysSync?.();
scheduleCoinsDrawRedraw(terminalPage);
}

void terminalPage.drawingTools?.refreshDrawToolsAccessUi?.();

syncCoinsTabletListNav(terminalPage);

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
void rebuildRsiFromCandles(terminalPage);
terminalPage.chartIndicators?.notifyCandlesUpdate?.();
scheduleCoinsDrawRedraw(terminalPage);
}
});

}

function flushCoinsPrefs(){

commitCoinVolumeFilterFromInput(terminalPage);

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
syncCoinVolumeFilterInput(terminalPage);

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
terminalPage, item.symbol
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
rebuildRsiFromCandles(terminalPage);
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
terminalPage, terminalPage.currentSymbol
);

applyUrlTimeframe(terminalPage);

init();
