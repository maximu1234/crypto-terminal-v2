import {
parseDrawColor,
formatDrawColor
} from "../draw-color-palette.js?v=e2a8aa69";

import {
TRASH_ICON_SVG
} from "../draw-ui-shared.js?v=9bf487f0";

import {
closeAllWidgetDrawToolsMenus
} from "../watchlist-draw-ui.js?v=58a51c4c";

import {
ensureDrawToolsVisible
} from "../draw-tools-visible.js?v=fc8f1d0d";

import {
touchShapeRevision,
recordDrawingTombstone
} from "../drawings-storage.js?v=3f961bf0";

import {
EXCHANGE_CHANGED_EVENT,
loadMarketHistory
} from "../market-api.js?v=a6e17a78";

import {
registerDrawingsStoragePoller,
touchDrawingsStorageSnap
} from "../drawings-storage-poller.js?v=8d93147e";

import {
layoutScaleLabelYs,
CHART_PRICE_HUD_FALLBACK_HEIGHT
} from "./scale-label-layout.js?v=03c98903";

import {
formatPrice,
formatChartPrice,
chartScaleFont,
CHART_SCALE_LABEL_PAD_LEFT,
CHART_SCALE_LABEL_LINE_HEIGHT,
scaleLabelTextColorForBackground,
isCoarseTouchViewport,
isTabletChartViewport,
hasAnyFinePointer,
TABLET_USE_CUSTOM_TOUCH_PAN,
ensureDomChartCrosshair,
hideDomChartCrosshair,
positionTabletProbeHorizInStack,
fullCrosshairOptions
} from "../chart-import.js?v=7dc02ddf";

import {
STROKE,
HANDLE_FILL,
HANDLE_STROKE,
WIDTH_OPTIONS,
isHorizPriceTool,
horizPriceLineX1
} from "./constants.js?v=c47ce407";

import {
getRectangleHandleScreens,
moveRectangleHandle
} from "./arrow-rect.js?v=9ea26ef4";

import {
bindFvpDataSource,
clearFvpLtfCache,
isFvpType,
fvpBodyDist
} from "./fixed-volume-profile.js?v=ae8ed8f6";

import {
distToSegment
} from "./math.js?v=2731b0ed";

import {
normalizeFibLineStyle,
normalizeFibLevelColor,
normalizeFibLevelWidth,
cloneDefaultFibRows,
buildDefaultFibToolStorage,
finalizeFibLevels,
normalizeFibLevelsShape,
parseFibRatioField,
getFibRows,
isSeriesLogarithmic,
isFibType,
isFibExtType
} from "./fib-spec.js?v=43350118";

import {
setFibPanelCommitHook,
runFibPanelCommitHook,
ensureFibLineStyleMenuPortal,
closeAllFibLineStyleMenus,
openFibLineStyleMenu,
ensureFibLineWidthMenuPortal,
closeAllFibLineWidthMenus,
openFibLineWidthMenu,
isFibLineStyleMenuOpenForAnchor,
isFibLineWidthMenuOpenForAnchor,
fibPortalHitTest,
retainFibPortals,
releaseFibPortals
} from "./fib-portals.js?v=23b3ccb9";

import {
isPositionType,
positionEntryPrice,
positionXBounds as resolvePositionXBounds,
positionBodyDist as resolvePositionBodyDist,
getPositionHandleScreens as resolvePositionHandleScreens
} from "./position.js?v=ef75c433";

import {
createDrawPrefs
} from "./draw-prefs.js?v=738e9319";

import {
createPositionDraw
} from "./position-draw.js?v=0b933244";

import {
pickUi
} from "./utils.js?v=dff73c52";

import {
createDrawHitTester
} from "./draw-hit.js?v=27868159";

import {
createDrawRenderer
} from "./draw-render.js?v=6e4d4d5d";

import {
snapPlotToCandleWick
} from "./draw-magnet.js?v=f3d77b13";

import {
computeChartRulerMetrics,
containingBarOpenTime,
drawChartRuler,
ensureChartRulerLabelEl,
hideChartRulerLabelEl,
isChartRulerGoingDown,
updateChartRulerLabelEl
} from "./chart-ruler.js?v=da0b911e";

import {
mountTabletDrawInput
} from "../drawings-tablet-input.js?v=9729fb77";

import {
cloneDrawingsForUndo,
createDrawUndoStack
} from "./draw-undo.js?v=4725fe9d";

import {
createDrawDesktopSelection
} from "./draw-edit-desktop.js?v=3a94ab0a";

import {
createDrawingsPersist
} from "./drawings-persist.js?v=fd8ad225";

import {
createDrawStyleBar
} from "./draw-style-bar.js?v=f4b2f884";

import {
createDrawAlertsChart
} from "./draw-alerts-chart.js?v=dde89238";

import {
createDrawPlacement
} from "./draw-placement.js?v=17de234e";

import {
createDrawTextEditor,
isTextTool,
hitTestTextBody
} from "./text.js?v=441520b6";

import {
isElliottType,
listElliottHandles
} from "./elliott-spec.js?v=3e4f3a47";

import {
closeElliottFlyout,
syncElliottGroupActive
} from "./elliott-toolbar.js?v=112e15f9";

import {
closeFibFlyout,
syncFibGroupActive
} from "./fib-toolbar.js?v=20b598d4";

import {
createBrushPlacement
} from "./brush-placement.js?v=971f7b05";

import {
createDrawEditInteraction
} from "./draw-edit-interaction.js?v=9a651f08";

import {
createDrawChartInput
} from "./draw-chart-input.js?v=d3727468";

import {
createDrawPriceScale
} from "./draw-price-scale.js?v=ded305f9";

import {
createDrawRedrawLoop
} from "./draw-redraw-loop.js?v=48ca5707";

import {
isAlgoReducedCloudClient
} from "../page-routes.js?v=1eaaaf64";

import {
timeFromX,
manualPriceToCoordinate,
plotCoordinateToPrice,
resolvePointFromPlotXY,
hitTest
} from "./draw-plot-hit.js?v=91840008";
import {
setupTabletNativeSelectionBlock,
drawBrushPlacementPreview,
drawChartRulerOverlay,
setTool,
pickDrawTool,
deleteSelected,
handleChartRulerClick,
clearAllDrawingsOnChart,
bindClearAllToolbarButtons,
setDrawingsHidden,
handleToolbarToolPick
} from "./draw-tool-actions.js?v=c37a8c1c";
import {
notifyTabletChartGestureAbort,
selectedIdsList,
isIdSelected,
applyPrimarySelectedId,
applySelectedIds,
toggleIdInSelection,
refreshDrawToolsAccessUi,
getDrawToolsContainers,
isDrawingInteractionLocked,
shouldSuppressNativeSelection,
blocksDrawPaneSwitch,
shouldDeferExternalDrawingsSync,
flushDeferredFibSettingsSync,
notifyAfterRedraw,
normalizeTime,
candleSeries,
segmentX,
xFromTime,
resetDrawUndoHistory,
syncDrawUndoBaseline,
applyDrawingsUndoSnapshot,
undoLastDrawingChange,
getSelected,
chartScrollWhenUnlocked,
syncChartTouchPan,
isTouchDrawTablet,
isTouchDrawPlacement,
beginTouchPlacementSession,
useChartProbeCrosshair,
initTouchDrawCrosshair,
syncTouchDrawCrosshairPreview,
showStandardChartCrosshair,
hideStandardChartCrosshair,
suppressChartCrosshairForDrag,
syncEditDragCrosshair,
beginEditDragCrosshair,
clearEditDragCrosshair,
placementPointsNeeded,
clearTouchDrawState,
getTouchDrawCrosshair,
getTouchPlaceTrack,
pointFromParam,
clearChartRuler,
syncChartRulerLayerClass,
scheduleChartRulerRedraw,
isChartRulerShiftActive,
syncChartRulerShiftFromEvent,
syncChartRulerEndFromPlot,
readChartScaleMargins,
isPriceScaleInverted,
pointFromXY,
plotPriceToCoordinate,
toXY,
isEphemeralDrawingShape,
reapplyEphemeralDrawings,
setEphemeralDrawings,
clearEphemeralDrawings,
chartSize,
resizeCanvas,
shapeStyle,
anchorCircleRadius,
anchorSquareHalfSize,
drawAnchorCircle,
drawAnchorSquare,
listHandles,
pointerFromEvent,
chartCanvasEl,
onTextDblClick,
syncDrawingsHiddenButton,
bindHideDrawingsToolbarButtons,
bindMagnetToolbarButtons,
syncDrawMagnetButton,
touchStorageSnap,
syncDrawingsFromStorageIfChanged,
startCoordRetryBurst,
applyRemoteDrawingsToChart,
syncDrawingsFromStorageNow,
defaultHrayAnchorTime
} from "./draw-session.js?v=355b92f5";
let drawingsOwnerSeq =
0;

export function initDrawings({

chart,
series,
wrapEl,
timeChart = null,
getSymbol,
getTf,
getCandles,
uiRoot = null,
toolsRoot = null,
isActive = ()=>true,
bindToolbar = true,
mountStyleBar = true,
storageKeySuffix = "",
barPosKey = "draw_bar_pos",
abortTabletChartGesture = null,
tabletCustomPanHooked =
typeof abortTabletChartGesture ===
"function",
onChartCrosshairAt = null,
onChartCrosshairClear = null,
onChartCrosshairSuppress = null,
onChartCrosshairRelease = null,
clearAllPeers = null,
drawPriceAlerts = true,
alertSource =
"",
/** RSI pane uses synthetic OHLC — magnet wick snap would lie. */
enableMagnet =
true,
sharedDrawUndo =
null,
deferKeyboardUndo =
false,
getStyleDelegate = null,
sharedStyleBarSync = null,
clearPeerSelections = null

}){

const drawingsOwnerId =
++drawingsOwnerSeq;

const coordChart =
timeChart ||
chart;

const tools =
toolsRoot || document;

const drawSession = {
get CHART_SCROLL_DEFAULT(){ return CHART_SCROLL_DEFAULT; },
get CHART_SCROLL_DRAW_TOOL(){ return CHART_SCROLL_DRAW_TOOL; },
get CHART_SCROLL_LOCKED(){ return CHART_SCROLL_LOCKED; },
get CHART_SCROLL_TABLET_CUSTOM_PAN(){ return CHART_SCROLL_TABLET_CUSTOM_PAN; },
get EPHEMERAL_DRAWING_FLAGS(){ return EPHEMERAL_DRAWING_FLAGS; },
get HANDLE_FILL(){ return HANDLE_FILL; },
get HANDLE_STROKE(){ return HANDLE_STROKE; },
get STROKE(){ return STROKE; },
get TABLET_USE_CUSTOM_TOUCH_PAN(){ return TABLET_USE_CUSTOM_TOUCH_PAN; },
get abortTabletChartGesture(){ return abortTabletChartGesture; },
get afterRedrawListeners(){ return afterRedrawListeners; },
get alive(){ return alive; },
get brushPlacementCtl(){ return brushPlacementCtl; },
get canvas(){ return canvas; },
get channelP4Point(){ return channelP4Point; },
get chart(){ return chart; },
get chartPanActive(){ return chartPanActive; },
get chartRulerEndPlot(){ return chartRulerEndPlot; },
set chartRulerEndPlot(value){ chartRulerEndPlot = value; },
get chartRulerLabelEl(){ return chartRulerLabelEl; },
get chartRulerRedrawRaf(){ return chartRulerRedrawRaf; },
set chartRulerRedrawRaf(value){ chartRulerRedrawRaf = value; },
get chartRulerShiftDown(){ return chartRulerShiftDown; },
set chartRulerShiftDown(value){ chartRulerShiftDown = value; },
get chartRulerStart(){ return chartRulerStart; },
set chartRulerStart(value){ chartRulerStart = value; },
get cloneDrawingsForUndo(){ return cloneDrawingsForUndo; },
get containingBarOpenTime(){ return containingBarOpenTime; },
get coordChart(){ return coordChart; },
get deferKeyboardUndo(){ return deferKeyboardUndo; },
get dragState(){ return dragState; },
get drawUndo(){ return drawUndo; },
get drawings(){ return drawings; },
set drawings(value){ drawings = value; },
get drawingsHidden(){ return drawingsHidden; },
get drawMagnetSticky(){ return drawMagnetSticky; },
setDrawMagnetSticky,
get ensureDrawToolsVisible(){ return ensureDrawToolsVisible; },
get ephemeralDrawingsByFlag(){ return ephemeralDrawingsByFlag; },
get fibSettingsSyncDeferred(){ return fibSettingsSyncDeferred; },
set fibSettingsSyncDeferred(value){ fibSettingsSyncDeferred = value; },
get getCandles(){ return getCandles; },
get getSymbol(){ return getSymbol; },
get hasAnyFinePointer(){ return hasAnyFinePointer; },
get hideChartRulerLabelEl(){ return hideChartRulerLabelEl; },
get hitTest(){ return ((...args)=>hitTest(plotHit, ...args)); },
get isActive(){ return isActive; },
get isCoarseTouchViewport(){ return isCoarseTouchViewport; },
get isElliottType(){ return isElliottType; },
get isFibExtType(){ return isFibExtType; },
get isFvpType(){ return isFvpType; },
get isHorizPriceTool(){ return isHorizPriceTool; },
get isPositionType(){ return isPositionType; },
get isTabletChartViewport(){ return isTabletChartViewport; },
get isTextTool(){ return isTextTool; },
get listElliottHandles(){ return listElliottHandles; },
get loadDrawings(){ return loadDrawings; },
get manualPriceScaleDrag(){ return manualPriceScaleDrag; },
get manualPriceToCoordinate(){ return ((...args)=>manualPriceToCoordinate(plotHit, ...args)); },
get normalizeDrawingShape(){ return normalizeDrawingShape; },
get placement(){ return placement; },
get plotCoordinateToPrice(){ return ((...args)=>plotCoordinateToPrice(plotHit, ...args)); },
get positionEntryPrice(){ return positionEntryPrice; },
get priceScaleDragActive(){ return priceScaleDragActive; },
get redraw(){ return redraw; },
get removePriceGutterOverlay(){ return removePriceGutterOverlay; },
get saveDrawings(){ return saveDrawings; },
get scheduleRedraw(){ return scheduleRedraw; },
get selectedId(){ return selectedId; },
set selectedId(value){ selectedId = value; },
get selectedIds(){ return selectedIds; },
get series(){ return series; },
get setDrawingsHidden(){ return ((...args)=>setDrawingsHidden(drawTool, ...args)); },
get shapeCoordsReady(){ return shapeCoordsReady; },
get sharedDrawUndo(){ return sharedDrawUndo; },
get storageKey(){ return storageKey; },
get stripOrphanAlertDrawings(){ return stripOrphanAlertDrawings; },
get styleBarCtl(){ return styleBarCtl; },
get tabletCustomPanHooked(){ return tabletCustomPanHooked; },
get tabletDrawInput(){ return tabletDrawInput; },
get textEditor(){ return textEditor; },
get timeFromX(){ return ((...args)=>timeFromX(plotHit, ...args)); },
get tool(){ return tool; },
get tools(){ return tools; },
get touchDrawingsStorageSnap(){ return touchDrawingsStorageSnap; },
get updateStyleBar(){ return updateStyleBar; },
get wrapEl(){ return wrapEl; }
};

let alive = true;

retainFibPortals();

wrapEl.style.position = "relative";

const canvas =
document.createElement("canvas");

canvas.className = "drawings-layer";
canvas.style.pointerEvents = "none";
wrapEl.insertBefore(
canvas,
wrapEl.firstChild
);

const styleBar =
pickUi(uiRoot, "draw-style-bar", ".draw-style-float");

const colorBtn =
pickUi(uiRoot, "draw-color-btn", ".draw-color-btn");

const colorStripe =
pickUi(uiRoot, "draw-color-stripe", ".draw-color-stripe");

const colorPopover =
pickUi(uiRoot, "draw-color-popover", ".draw-color-popover");

const widthBtn =
pickUi(uiRoot, "draw-width-btn", ".draw-width-btn");

const widthLabel =
pickUi(uiRoot, "draw-width-label", ".draw-width-label");

const widthPreview =
pickUi(uiRoot, "draw-width-preview", ".draw-width-preview");

const widthPopover =
pickUi(uiRoot, "draw-width-popover", ".draw-width-popover");

const textSizeBtn =
pickUi(uiRoot, "draw-text-size-btn", ".draw-text-size-btn");

const textSizeLabel =
pickUi(uiRoot, "draw-text-size-label", ".draw-text-size-label");

const textSizePopover =
pickUi(uiRoot, "draw-text-size-popover", ".draw-text-size-popover");

const settingsPopover =
pickUi(uiRoot, "draw-settings-popover", ".draw-settings-popover");

const settingsBtn =
pickUi(uiRoot, "draw-settings-btn", ".draw-settings-btn");

const deleteOneBtn =
pickUi(uiRoot, "draw-delete-one", ".draw-delete-one-btn");

const lockBtn =
pickUi(uiRoot, "draw-lock-btn", ".draw-lock-btn");

const positionRiskWrap =
pickUi(uiRoot, "draw-position-risk-wrap", ".draw-position-risk");

const positionRiskInput =
pickUi(uiRoot, "draw-position-risk-usd", ".draw-position-risk-input");


const dragHandle =
pickUi(uiRoot, "style-bar-drag", ".draw-style-drag");

const templateBtn =
pickUi(uiRoot, "draw-template-btn", ".draw-template-btn");

const templateMenu =
pickUi(uiRoot, "draw-template-menu", ".draw-template-menu");


let tool = "cursor";
let drawings = [];
let lastLoadedSymbol = null;
/** Undo только для текущего графика в этой сессии (смена монеты / уход со страницы — сброс). */
const drawUndo =
createDrawUndoStack();
let selectedId = null;
const selectedIds =
new Set();

let textEditor =
null;
let drawingsHidden =
false;
/** @type {ReturnType<typeof createDrawDesktopSelection> | null} */
let desktopEdit =
null;
let placement = null;
/** Десктоп: сырой pointer внутри wrap (LW режет crosshair до последней свечи). */
let placementPointerXY = null;
/** Cmd/Meta зажат — перекрестье к хаю/лою свечи под вертикалью. */
let drawMagnetKeyDown = false;

const DRAW_MAGNET_STICKY_KEY =
"terminal-draw-magnet";

function readTerminalDrawMagnetSticky(){

try{
if(
!document.body?.classList.contains(
"terminal-page"
)
){
return false;
}

return localStorage.getItem(
DRAW_MAGNET_STICKY_KEY
) ===
"1";
}catch{
return false;
}

}

let drawMagnetSticky =
readTerminalDrawMagnetSticky();

function setDrawMagnetSticky(
next
){

drawMagnetSticky =
!!next;

try{
if(
document.body?.classList.contains(
"terminal-page"
)
){
localStorage.setItem(
DRAW_MAGNET_STICKY_KEY,
drawMagnetSticky
? "1"
: "0"
);
}
}catch{
/* ignore */
}

syncDrawMagnetButton(drawSession);

if(
placement &&
placementPointerXY
){
refreshPlacementPreviewFromPointer();
}

if(
dragState &&
reapplyActiveDragCoordsHook
){
reapplyActiveDragCoordsHook();
scheduleDragRedraw();
}

}
/** Последняя позиция crosshair в plot (fallback для Cmd без pointermove). */
let lastCrosshairPlotXY = null;
/** Shift-линейка: начало { time, price } и текущий конец в plot px. */
let chartRulerStart = null;
let chartRulerEndPlot = null;
let chartRulerShiftDown = false;
let chartRulerRedrawRaf = 0;
let chartRulerLabelEl =
ensureChartRulerLabelEl(
wrapEl
);
let previewPoint = null;
let previewXY = null;
let tabletDrawInput = null;
let dragState = null;
let blockChartClick = false;

let clickHandler = null;
let crosshairHandler = null;
let rangeHandler = null;
let rangeHandlerChartSub =
null;
let rangeHandlerCoordSub =
null;
let rangeHandlerPriceSub =
false;

let fibSettingsSyncDeferred = false;

/** @type {ReturnType<typeof createDrawStyleBar> | null} */
let styleBarCtl =
null;
let updateStyleBar =
sharedStyleBarSync
? ()=>{
sharedStyleBarSync();
}
: ()=>{};
let closePopovers =
()=>{};
let syncDrawChromeLayout =
()=>{};
let isFibSettingsOpen =
()=>false;
let isRectSettingsOpen =
()=>false;
let isPositionRiskInputFocused =
()=>false;
let isFibSettingsChromePointerEvent =
()=>false;

/** @type {ReturnType<typeof createDrawAlertsChart> | null} */
let alertsChart =
null;
let drawRegistryPriceAlerts =
()=>{};
let stripOrphanAlertDrawings =
()=>{};

/** @type {ReturnType<typeof createDrawPlacement> | null} */
let placementCtl =
null;
let startPlacement =
()=>{};
let finishPlacement =
()=>{};
let cancelPlacement =
()=>{};
let handleToolClick =
()=>false;
let setupPlacementPointerPreview =
()=>()=>{};
let syncDesktopDrawPlacementPreview =
()=>null;
let refreshPlacementPreviewFromPointer =
()=>null;
let invalidateLastCandleRightXCache =
()=>{};
let makeShape =
()=>null;

/** @type {ReturnType<typeof createDrawEditInteraction> | null} */
let editInteractionCtl =
null;
let hitTestHandle =
()=>null;
let hitTestShapeBody =
()=>false;
let scheduleDragRedraw =
()=>{};
let setupEditInteraction =
()=>()=>{};
/** @type {ReturnType<typeof createDrawChartInput> | null} */
let chartInputCtl =
null;
let setupFinePointerChartClicks =
()=>()=>{};
let setupCoarseTouchChartGuard =
()=>()=>{};
let setupChartPanRedraw =
()=>()=>{};
let startChartPanRedraw =
()=>{};
let stopChartPanRedraw =
()=>{};

/** @type {ReturnType<typeof createDrawPriceScale> | null} */
let priceScaleCtl =
null;
/** @type {ReturnType<typeof createDrawRedrawLoop> | null} */
let redrawLoopCtl =
null;
/** @type {ReturnType<typeof createBrushPlacement> | null} */
let brushPlacementCtl =
null;
let teardownBrushPlacement =
()=>{};
let teardownStyleBar =
()=>{};
let getPlotWidth =
()=>0;
let getPriceGutterWidth =
()=>56;
let isPointerInPriceGutter =
()=>false;
let removePriceGutterOverlay =
()=>{};
let drawPriceScaleLabels =
()=>{};
let scheduleRedraw =
()=>{};
let redraw =
()=>{};
let shapeCoordsReady =
()=>true;
let cancelPendingRedraws =
()=>{};
let schedulePriceScaleSyncedRedraw =
()=>{};
let beginPriceScaleDragRedraw =
()=>{};
let applyPriceScaleFrame =
()=>{};
let endPriceScaleDragRedraw =
()=>{};
let redrawDuringPriceScaleDrag =
()=>{};
let cancelPriceScalePaint =
()=>{};
let setupDesktopPriceScaleDrag =
()=>()=>{};
let holdChartPanRedraw =
()=>{};
let bumpChartPanRedraw =
()=>{
redraw();
};
let chartPanSettleTimer =
0;




let chartApplyPatchRestore = null;

let dragRedrawRaf = 0;
let chartPanRedrawRaf = 0;
let chartPanActive = false;
let chartPanWheelTimer = null;
let priceScaleDragActive = false;
let manualPriceScaleDrag = null;
/** @type {Set<() => void>} */
const afterRedrawListeners =
new Set();

let priceScaleApplyPatchRestore = null;

const {
loadToolDefaults,
loadGlobalStyle,
saveGlobalStyle,
saveToolDefaults,
loadUserPrefs,
saveUserPrefs,
baseDefaultStyle,
getToolDefaults
} =
createDrawPrefs();

const plotHit = {
get brushBodyDist(){ return brushBodyDist; },
get candleSeries(){ return ((...args)=>candleSeries(drawSession, ...args)); },
get channelBodyDist(){ return channelBodyDist; },
get coordChart(){ return coordChart; },
get distToSegment(){ return distToSegment; },
get drawBodyHitThreshold(){ return drawBodyHitThreshold; },
get drawMagnetKeyDown(){ return drawMagnetKeyDown; },
get drawMagnetSticky(){ return drawMagnetSticky; },
get drawings(){ return drawings; },
get drawingsHidden(){ return drawingsHidden; },
get elliottBodyDist(){ return elliottBodyDist; },
get enableMagnet(){ return enableMagnet; },
get fibBodyDist(){ return fibBodyDist; },
get fvpBodyDist(){ return fvpBodyDist; },
get getCandles(){ return getCandles; },
get getPlotWidth(){ return getPlotWidth; },
get hitTestHandle(){ return hitTestHandle; },
get hitTestTextBody(){ return hitTestTextBody; },
get horizPriceLineX1(){ return horizPriceLineX1; },
get isElliottType(){ return isElliottType; },
get isFibType(){ return isFibType; },
get isFvpType(){ return isFvpType; },
get isHorizPriceTool(){ return isHorizPriceTool; },
get isPositionType(){ return isPositionType; },
get isTextTool(){ return isTextTool; },
get manualPriceScaleDrag(){ return manualPriceScaleDrag; },
get normalizeTime(){ return ((...args)=>normalizeTime(drawSession, ...args)); },
get plotPriceToCoordinate(){ return ((...args)=>plotPriceToCoordinate(drawSession, ...args)); },
get positionBodyDist(){ return positionBodyDist; },
get priceScaleDragActive(){ return priceScaleDragActive; },
get rectangleBodyDist(){ return rectangleBodyDist; },
get segmentX(){ return ((...args)=>segmentX(drawSession, ...args)); },
get series(){ return series; },
get snapPlotToCandleWick(){ return snapPlotToCandleWick; },
get toXY(){ return ((...args)=>toXY(drawSession, ...args)); },
get trendlineBodyDist(){ return trendlineBodyDist; },
get xFromTime(){ return ((...args)=>xFromTime(drawSession, ...args)); }
};

let storageKey;
let normalizeDrawingShape;
let loadDrawings;
let saveDrawings;
let persistDrawingsForSymbol;

const CHART_SCROLL_DEFAULT = {
mouseWheel:true,
pressedMouseMove:true,
horzTouchDrag:true,
vertTouchDrag:false
};

const CHART_SCROLL_LOCKED = {
mouseWheel:true,
pressedMouseMove:false,
horzTouchDrag:false,
vertTouchDrag:false
};

const CHART_SCROLL_TABLET_CUSTOM_PAN = {
mouseWheel:true,
pressedMouseMove:false,
horzTouchDrag:false,
vertTouchDrag:false
};

/** Смартфон / виджеты: инструмент рисования — тап ставит точку, не pan. */
const CHART_SCROLL_DRAW_TOOL = {
mouseWheel:true,
pressedMouseMove:false,
horzTouchDrag:false,
vertTouchDrag:false
};

const drawTool = {
get alive(){ return alive; },
get applyPrimarySelectedId(){ return ((...args)=>applyPrimarySelectedId(drawSession, ...args)); },
get baseDefaultStyle(){ return baseDefaultStyle; },
get brushPlacementCtl(){ return brushPlacementCtl; },
get cancelPlacement(){ return cancelPlacement; },
get candleSeries(){ return ((...args)=>candleSeries(drawSession, ...args)); },
get chartRulerEndPlot(){ return chartRulerEndPlot; },
set chartRulerEndPlot(value){ chartRulerEndPlot = value; },
get chartRulerLabelEl(){ return chartRulerLabelEl; },
get chartRulerStart(){ return chartRulerStart; },
set chartRulerStart(value){ chartRulerStart = value; },
get clearAllPeers(){ return clearAllPeers; },
get clearChartRuler(){ return ((...args)=>clearChartRuler(drawSession, ...args)); },
get closeAllWidgetDrawToolsMenus(){ return closeAllWidgetDrawToolsMenus; },
get closeElliottFlyout(){ return closeElliottFlyout; },
get closeFibFlyout(){ return closeFibFlyout; },
get computeChartRulerMetrics(){ return computeChartRulerMetrics; },
get desktopEdit(){ return desktopEdit; },
get drawAnchorCircle(){ return ((...args)=>drawAnchorCircle(drawSession, ...args)); },
get drawChartRuler(){ return drawChartRuler; },
get drawShape(){ return drawShape; },
get drawings(){ return drawings; },
set drawings(value){ drawings = value; },
get drawingsHidden(){ return drawingsHidden; },
set drawingsHidden(value){ drawingsHidden = value; },
get getSymbol(){ return getSymbol; },
get isActive(){ return isActive; },
get isChartRulerGoingDown(){ return isChartRulerGoingDown; },
get isChartRulerShiftActive(){ return ((...args)=>isChartRulerShiftActive(drawSession, ...args)); },
get isCoarseTouchViewport(){ return isCoarseTouchViewport; },
get isTabletChartViewport(){ return isTabletChartViewport; },
get lastToolPickStamp(){ return lastToolPickStamp; },
set lastToolPickStamp(value){ lastToolPickStamp = value; },
get notifyTabletChartGestureAbort(){ return ((...args)=>notifyTabletChartGestureAbort(drawSession, ...args)); },
get pointFromXY(){ return ((...args)=>pointFromXY(drawSession, ...args)); },
get recordDrawingTombstone(){ return recordDrawingTombstone; },
get redraw(){ return redraw; },
get saveDrawings(){ return saveDrawings; },
get scheduleRedraw(){ return scheduleRedraw; },
get selectedId(){ return selectedId; },
get selectedIds(){ return selectedIds; },
get selectedIdsList(){ return ((...args)=>selectedIdsList(drawSession, ...args)); },
get shouldSuppressNativeSelection(){ return ((...args)=>shouldSuppressNativeSelection(drawSession, ...args)); },
get startPlacement(){ return startPlacement; },
get styleBar(){ return styleBar; },
get syncChartRulerLayerClass(){ return ((...args)=>syncChartRulerLayerClass(drawSession, ...args)); },
get syncDrawingsHiddenButton(){ return ((...args)=>syncDrawingsHiddenButton(drawSession, ...args)); },
get syncElliottGroupActive(){ return syncElliottGroupActive; },
get syncFibGroupActive(){ return syncFibGroupActive; },
get textEditor(){ return textEditor; },
get toXY(){ return ((...args)=>toXY(drawSession, ...args)); },
get tool(){ return tool; },
set tool(value){ tool = value; },
get tools(){ return tools; },
get updateChartRulerLabelEl(){ return updateChartRulerLabelEl; },
get updateStyleBar(){ return updateStyleBar; },
get wrapEl(){ return wrapEl; }
};

/** Не сбрасывать якорь при кратком сбое time/price (зум, скролл, redraw). */
const positionXBounds =
shape =>
resolvePositionXBounds(
shape,
((...args)=>toXY(drawSession, ...args))
);

const positionBodyDist =
(px, py, shape) =>
resolvePositionBodyDist(
px,
py,
shape,
((...args)=>toXY(drawSession, ...args)),
((...args)=>plotPriceToCoordinate(drawSession, ...args))
);

const getPositionHandleScreens =
shape =>
resolvePositionHandleScreens(
shape,
((...args)=>toXY(drawSession, ...args)),
((...args)=>plotPriceToCoordinate(drawSession, ...args))
);

const {
defaultPositionP2,
initialPositionTpSl,
clampPositionPrices,
drawPosition,
drawPositionAnchor
} =
createPositionDraw({
canvas,
series,
toXY: (...args)=>toXY(drawSession, ...args),
plotPriceToCoordinate: (...args)=>plotPriceToCoordinate(drawSession, ...args),
candleSeries: (...args)=>candleSeries(drawSession, ...args),
normalizeTime: (...args)=>normalizeTime(drawSession, ...args),
chartSize: () => ({
w: wrapEl.clientWidth,
h: wrapEl.clientHeight
})
});

({
storageKey,
normalizeDrawingShape,
loadDrawings,
saveDrawings,
persistDrawingsForSymbol
} =
createDrawingsPersist({
getSymbol,
getDrawings: ()=>drawings,
setDrawings: next=>{
drawings = next;
},
getSelectedId: ()=>selectedId,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
syncDrawUndoBaseline: (...args)=>syncDrawUndoBaseline(drawSession, ...args),
drawUndo,
cloneDrawingsForUndo,
onDrawUndoPush:
sharedDrawUndo
? baseline=>{
sharedDrawUndo.push(
()=>{
applyDrawingsUndoSnapshot(drawSession, 
baseline
);
}
);
}
: null,
initialPositionTpSl,
touchStorageSnap: (...args)=>touchStorageSnap(drawSession, ...args),
storageKeySuffix,
ownerId:
drawingsOwnerId
}));

/** Эфемерные фигуры (не в localStorage) — переживают reload poller'а. */
const ephemeralDrawingsByFlag =
new Map();

/**
 * Известные флаги оверлеев, которые никогда не пишем на диск.
 * (АлгоТрейдинг: позиции входов паттерна.)
 */
const EPHEMERAL_DRAWING_FLAGS =
[
"algoPatternEntry"
];

const loadDrawingsFromStorage =
loadDrawings;

const saveDrawingsToStorage =
saveDrawings;

loadDrawings =
()=>{
loadDrawingsFromStorage();

const before =
drawings.length;

drawings =
drawings.filter(
shape=>
!isEphemeralDrawingShape(drawSession, 
shape
)
);

if(
drawings.length !==
before
){
/* Зачистка старых утечек алго-позиций в localStorage. */
saveDrawingsToStorage(
{
skipUndoRecord:
true
}
);
}

reapplyEphemeralDrawings(drawSession);
};

void import("../drawings-kv.js?v=50d8da18").then(
(
m
)=>{

void m.ensureDrawingsKvReady().then(
()=>{

if(
typeof loadDrawings ===
"function"
){
loadDrawings();
scheduleRedraw();
}

}
);

try{

window.addEventListener(
"drawings-kv-ready",
()=>{

if(
typeof loadDrawings ===
"function"
){
loadDrawings();
scheduleRedraw();
}

}
);

}catch{
/* ignore */
}

}
);

saveDrawings =
opts=>{

const full =
drawings;

drawings =
full.filter(
shape=>
!isEphemeralDrawingShape(drawSession, 
shape
)
);

try{
saveDrawingsToStorage(
opts
);
}finally{
drawings =
full;
reapplyEphemeralDrawings(drawSession);
}

};

priceScaleCtl =
createDrawPriceScale({
getAlive:()=>alive,
chart,
series,
wrapEl,
chartSize: (...args)=>chartSize(drawSession, ...args),
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
holdChartPanRedraw:()=>
holdChartPanRedraw(),
bumpChartPanRedraw:()=>
bumpChartPanRedraw(),
getDrawings:()=>drawings,
getDrawingsHidden:()=>
drawingsHidden,
getSelectedId:()=>selectedId,
getSelectedIds: ((...args)=>selectedIdsList(drawSession, ...args)),
listHandles: (...args)=>listHandles(drawSession, ...args),
toXY: (...args)=>toXY(drawSession, ...args),
shapeStyle: (...args)=>shapeStyle(drawSession, ...args),
formatScalePrice:(
price
)=>{

const candles =
getCandles?.() ??
[];
const ref =
candles[
candles.length -
1
]?.close ??
price;

return formatChartPrice(
price,
ref
);

},
readChartScaleMargins: (...args)=>readChartScaleMargins(drawSession, ...args),
isPriceScaleInverted: (...args)=>isPriceScaleInverted(drawSession, ...args),
manualPriceToCoordinate: (...args)=>manualPriceToCoordinate(plotHit, ...args),
getPriceScaleDragActive:()=>priceScaleDragActive,
setPriceScaleDragActive:v=>{
priceScaleDragActive = v;
},
getManualPriceScaleDrag:()=>manualPriceScaleDrag,
setManualPriceScaleDrag:v=>{
manualPriceScaleDrag = v;
},
redraw:()=>
redrawLoopCtl?.redraw?.(),
includeExternalScaleLabels:
!!drawPriceAlerts
});

({
getPlotWidth,
getPriceGutterWidth,
isPointerInPriceGutter,
removePriceGutterOverlay,
drawPriceScaleLabels,
schedulePriceScaleSyncedRedraw,
beginPriceScaleDragRedraw,
applyPriceScaleFrame,
endPriceScaleDragRedraw,
redrawDuringPriceScaleDrag,
cancelPriceScalePaint,
setupDesktopPriceScaleDrag
} =
priceScaleCtl);



const {
hrayLineDist,
hitTestHrayLine,
trendlineBodyDist,
hitTestTrendlineBody,
brushBodyDist,
fibBodyDist,
hitTestFibBody,
channelP4Point,
channelScreenGeometry,
channelBodyDist,
hitTestChannelBody,
elliottBodyDist,
hitTestElliottBody,
rectangleBodyDist,
hitTestRectangleBody,
hitTestFvpBody,
drawBodyHitThreshold,
drawingsIntersectingRect
} =
createDrawHitTester({
toXY: (...args)=>toXY(drawSession, ...args),
getPlotWidth,
series,
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
getCandles:()=>
getCandles?.() ||
[],
plotPriceToCoordinate: (...args)=>plotPriceToCoordinate(drawSession, ...args)
});

const {
drawLine,
drawShape,
drawPlacementPreview
} =
createDrawRenderer({
toXY: (...args)=>toXY(drawSession, ...args),
plotPriceToCoordinate: (...args)=>plotPriceToCoordinate(drawSession, ...args),
series,
shapeStyle: (...args)=>shapeStyle(drawSession, ...args),
drawPosition,
baseDefaultStyle,
defaultPositionP2,
initialPositionTpSl,
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
drawAnchorCircle: (...args)=>drawAnchorCircle(drawSession, ...args),
drawPositionAnchor,
getPositionHandleScreens,
getPlacement:()=>placement,
getPreviewPoint:()=>previewPoint,
getPreviewXY:()=>previewXY,
getSelectedId:()=>selectedId,
getIsIdSelected: ((...args)=>isIdSelected(drawSession, ...args)),
getEditingTextId:()=>
textEditor?.editingId?.() ||
null,
parseDrawColor,
formatDrawColor,
getCandles:()=>
getCandles?.() ||
[]
});


if(
drawPriceAlerts
){

alertsChart =
createDrawAlertsChart({
chart,
getSymbol,
getTf,
getDrawings:()=>drawings,
setDrawings:next=>{
drawings = next;
},
getDragState:()=>dragState,
series,
drawLine,
saveDrawings,
scheduleRedraw,
matchAlert(
alert
){


const src =
String(
alert?.source ||
""
).trim().toLowerCase();

if(
alertSource ===
"rsi"
){
return src ===
"rsi";
}

if(
alertSource ===
"macd"
){
return src ===
"macd";
}

return src !==
"rsi" &&
src !==
"macd";

}
});

({
drawRegistryPriceAlerts,
stripOrphanAlertDrawings
} =
alertsChart);

}


redrawLoopCtl =
createDrawRedrawLoop({
canvas,
chartSize: (...args)=>chartSize(drawSession, ...args),
getPlotWidth,
getChartPanActive:()=>chartPanActive,
getDrawings:()=>drawings,
getDrawingsHidden:()=>
drawingsHidden,
getSelectedId:()=>selectedId,
getIsIdSelected: ((...args)=>isIdSelected(drawSession, ...args)),
getDragState:()=>dragState,
getPlacement:()=>placement,
removePriceGutterOverlay,
toXY: (...args)=>toXY(drawSession, ...args),
series,
channelScreenGeometry,
drawAnchorCircle: (...args)=>drawAnchorCircle(drawSession, ...args),
drawAnchorSquare: (...args)=>drawAnchorSquare(drawSession, ...args),
getPositionHandleScreens,
drawPositionAnchor,
drawShape,
drawPlacementPreview,
drawBrushPlacementPreview: (...args)=>drawBrushPlacementPreview(drawTool, ...args),
drawChartRulerOverlay: (...args)=>drawChartRulerOverlay(drawTool, ...args),
drawRegistryPriceAlerts,
drawPriceScaleLabels,
onAfterRedraw:((...args)=>notifyAfterRedraw(drawSession, ...args)),
getCandles:()=>
getCandles?.() ||
[],
chart
});

let redrawCore;
/** @type {(() => boolean) | null} */
let reapplyActiveDragCoordsHook =
null;

({
scheduleRedraw,
redraw: redrawCore,
shapeCoordsReady,
cancelPendingRedraws
} =
redrawLoopCtl);

bindFvpDataSource({
getSymbol,
getTf,
getCandles:()=>
getCandles?.() ||
[],
loadHistory: loadMarketHistory,
scheduleRedraw:()=>
scheduleRedraw?.()
});

redraw =
function(){

if(
dragState &&
reapplyActiveDragCoordsHook
){
reapplyActiveDragCoordsHook();
}

redrawCore();

};


placementCtl =
createDrawPlacement({
getAlive:()=>alive,
isActive,
getTool:()=>tool,
setTool: (...args)=>setTool(drawTool, ...args),
getPlacement:()=>placement,
setPlacement:v=>{
placement = v;
},
getPreviewPoint:()=>previewPoint,
setPreviewPoint:v=>{
previewPoint = v;
},
getPreviewXY:()=>previewXY,
setPreviewXY:v=>{
previewXY = v;
},
getPlacementPointerXY:()=>placementPointerXY,
setPlacementPointerXY:v=>{
placementPointerXY = v;
},
getDrawMagnetKeyDown:()=>drawMagnetKeyDown,
setDrawMagnetKeyDown:v=>{
drawMagnetKeyDown = v;
},
getDrawMagnetSticky:()=>drawMagnetSticky,
getShiftKeyDown:()=>chartRulerShiftDown,
enableMagnet,
getLastCrosshairPlotXY:()=>lastCrosshairPlotXY,
setLastCrosshairPlotXY:v=>{
lastCrosshairPlotXY = v;
},
getDrawings:()=>drawings,
setDrawings:v=>{
drawings = v;
},
getSelectedId:()=>selectedId,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
getBlockChartClick:()=>blockChartClick,
setBlockChartClick:v=>{
blockChartClick = v;
},
chart,
series,
wrapEl,
chartSize: (...args)=>chartSize(drawSession, ...args),
getPlotWidth,
candleSeries: (...args)=>candleSeries(drawSession, ...args),
xFromTime: (...args)=>xFromTime(drawSession, ...args),
timeFromX: (...args)=>timeFromX(plotHit, ...args),
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
resolvePointFromPlotXY: (...args)=>resolvePointFromPlotXY(plotHit, ...args),
pointFromParam: (...args)=>pointFromParam(drawSession, ...args),
plotPriceToCoordinate: (...args)=>plotPriceToCoordinate(drawSession, ...args),
hitTest: (...args)=>hitTest(plotHit, ...args),
desktopEdit,
redraw,
saveDrawings,
updateStyleBar,
normalizeDrawingShape,
baseDefaultStyle,
defaultPositionP2,
initialPositionTpSl,
isTouchDrawPlacement: (...args)=>isTouchDrawPlacement(drawSession, ...args),
useChartProbeCrosshair: (...args)=>useChartProbeCrosshair(drawSession, ...args),
initTouchDrawCrosshair: (...args)=>initTouchDrawCrosshair(drawSession, ...args),
clearTouchDrawState: (...args)=>clearTouchDrawState(drawSession, ...args),
placementPointsNeeded: (...args)=>placementPointsNeeded(drawSession, ...args),
getTouchDrawCrosshair: (...args)=>getTouchDrawCrosshair(drawSession, ...args),
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
chartCanvasEl: (...args)=>chartCanvasEl(drawSession, ...args),
handleChartRulerClick: (...args)=>handleChartRulerClick(drawTool, ...args),
syncChartRulerShiftFromEvent: (...args)=>syncChartRulerShiftFromEvent(drawSession, ...args),
syncChartRulerEndFromPlot: (...args)=>syncChartRulerEndFromPlot(drawSession, ...args),
getChartRulerStart:()=>chartRulerStart,
showStandardChartCrosshair: (...args)=>showStandardChartCrosshair(drawSession, ...args),
hideStandardChartCrosshair: (...args)=>hideStandardChartCrosshair(drawSession, ...args),
syncChartTouchPan: (...args)=>syncChartTouchPan(drawSession, ...args),
onTextPlaced(
shape
){

desktopEdit?.pinDrawingSelection?.(
shape?.id
);
updateStyleBar();

requestAnimationFrame(
()=>{
textEditor?.begin?.(
shape
);
}
);

},
beginTouchPlacementSession: (...args)=>beginTouchPlacementSession(drawSession, ...args)
});

({
invalidateLastCandleRightXCache,
setupPlacementPointerPreview,
syncDesktopDrawPlacementPreview,
refreshPlacementPreviewFromPointer,
startPlacement,
finishPlacement,
cancelPlacement,
handleToolClick,
makeShape
} =
placementCtl);



/**
 * Смартфон: touchstart до LW — иначе pan начинается до pointerdown.
 */



tabletDrawInput =
mountTabletDrawInput({
wrapEl,
chart,
series,
chartSize: (...args)=>chartSize(drawSession, ...args),
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
isDrawChromePointerEvent:
e=>
desktopEdit.isDrawChromePointerEvent(
e
),
getPlacement:()=>placement,
getTool:()=>tool,
finishPlacement,
redraw,
setBlockChartClick:v=>{
blockChartClick = v;
},
setPreviewPoint:v=>{
previewPoint = v;
},
setPreviewXY:v=>{
previewXY = v;
},
onChartCrosshairAt,
onChartCrosshairClear,
onChartCrosshairSuppress,
onChartCrosshairRelease,
tabletCustomPanHooked,
getDragState:()=>dragState
});

let lastToolPickStamp = {
name: "",
at: 0
};

textEditor =
createDrawTextEditor({
wrapEl,
toXY: (...args)=>toXY(drawSession, ...args),
getDrawings:()=>
drawings,
saveDrawings,
redraw,
touchShapeRevision,
onEmptyDelete(
id
){
applyPrimarySelectedId(drawSession, 
id
);
deleteSelected(drawTool);
}
});

wrapEl.addEventListener(
"dblclick",
((...args)=>onTextDblClick(drawSession, ...args))
);

clickHandler = param=>{

if(
blockChartClick
){
blockChartClick = false;
return;
}

if(
!isActive()
){
return;
}

if(
tool !==
"cursor" &&
drawingsHidden
){
setDrawingsHidden(drawTool, 
false
);
}

handleToolClick(param);

};

crosshairHandler = param=>{

if(
tool ===
"cursor" &&
chartRulerStart &&
param?.point
){

syncChartRulerEndFromPlot(drawSession, 
param.point.x,
param.point.y
);

return;

}

if(
placement &&
!isActive()
){
return;
}

if(
placement &&
param?.point
){

if(
!isTouchDrawPlacement(drawSession)
){

const rawX =
placementPointerXY?.x ??
param.point.x;

const rawY =
placementPointerXY?.y ??
param.point.y;

syncDesktopDrawPlacementPreview(
rawX,
rawY,
param
);

return;

}

if(
getTouchDrawCrosshair(drawSession)
){
syncTouchDrawCrosshairPreview(drawSession);

if(
isPositionType(placement.type) &&
placement.points.length >= 1 &&
previewPoint
){
previewPoint.price = placement.points[0].price;
}

}else{

showStandardChartCrosshair(drawSession, 
null,
param.point.x,
param.point.y
);

previewPoint = pointFromParam(drawSession, param);

if(
isPositionType(placement.type) &&
placement.points.length >= 1 &&
previewPoint
){
previewPoint.price = placement.points[0].price;
}

previewXY = param.point
? { x: param.point.x, y: param.point.y }
: null;

}

const channelPreview =
placement?.type === "channel" &&
placement.points.length > 0 &&
placement.points.length < 3;

const needsPreview =
placement ||
channelPreview;

if(!needsPreview){
return;
}

redraw();

}

};

let lastViewportRedrawKey =
"";

function chartViewportRedrawKey(){

let time =
null;
let price =
null;

try{
time =
chart.timeScale().getVisibleLogicalRange();
}catch{
/* ignore */
}

try{
price =
chart.priceScale(
"right"
).getVisibleRange?.();
}catch{
/* ignore */
}

const part =
value=>
Number.isFinite(
Number(
value
)
)
? Number(
value
).toFixed(
4
)
: "";

return [
part(
time?.from
),
part(
time?.to
),
part(
price?.from
),
part(
price?.to
)
].join(
"|"
);

}

rangeHandler =
()=>{
invalidateLastCandleRightXCache();

if(
placement
){
refreshPlacementPreviewFromPointer();
return;
}

if(
dragState
){
scheduleDragRedraw?.();
return;
}

const key =
chartViewportRedrawKey();

if(
key &&
key ===
lastViewportRedrawKey
){
return;
}

lastViewportRedrawKey =
key;
redraw();

};

const origChartApplyOptions =
chart.applyOptions.bind(chart);

chartApplyPatchRestore =
()=>{
chart.applyOptions = origChartApplyOptions;
chartApplyPatchRestore = null;
};

chart.applyOptions =
function(opts){

origChartApplyOptions(opts);

if(
alive &&
opts &&
opts.rightPriceScale !==
undefined
){
holdChartPanRedraw();
redraw();
}

};

const priceScale =
chart.priceScale(
"right"
);
const origPriceScaleApplyOptions =
priceScale.applyOptions.bind(
priceScale
);

priceScaleApplyPatchRestore =
()=>{
priceScale.applyOptions =
origPriceScaleApplyOptions;
priceScaleApplyPatchRestore = null;
};

priceScale.applyOptions =
function(opts){

origPriceScaleApplyOptions(
opts
);

if(
!alive ||
priceScaleDragActive
){
return;
}

if(
dragState
){
scheduleDragRedraw?.();
return;
}

redraw();

};

chart.subscribeClick(clickHandler);
chart.subscribeCrosshairMove(crosshairHandler);
rangeHandlerChartSub =
chart.timeScale().subscribeVisibleLogicalRangeChange(
rangeHandler
);

if(
coordChart !==
chart
){
rangeHandlerCoordSub =
coordChart.timeScale().subscribeVisibleLogicalRangeChange(
rangeHandler
);
}

try{
chart.priceScale(
"right"
).subscribeVisibleLogicalRangeChange(
rangeHandler
);
rangeHandlerPriceSub =
true;
}catch{
rangeHandlerPriceSub =
false;
}

const onKeyDown = e=>{

if(!alive || !isActive()){
return;
}

if(e.key === "Escape"){

closeElliottFlyout();
closeFibFlyout();

if(
chartRulerStart
){
clearChartRuler(drawSession);
redraw();
return;

}

if(isFibSettingsOpen()){

closeAllFibLineStyleMenus();
closeAllFibLineWidthMenus();
closeFibColorMenu();
closePopovers();
return;

}

if(
placement ||
tool !==
"cursor"
){
setTool(drawTool, 
"cursor"
);
return;

}

}

if(
e.key ===
"Shift"
){

chartRulerShiftDown = true;
refreshPlacementPreviewFromPointer(
e
);
return;

}

if(
e.key ===
"Meta" ||
e.key ===
"Control"
){

if(
!drawMagnetKeyDown
){
drawMagnetKeyDown = true;
refreshPlacementPreviewFromPointer(
e
);

if(
dragState &&
reapplyActiveDragCoordsHook
){
reapplyActiveDragCoordsHook();
scheduleDragRedraw();
}

}

return;

}

if(
(
e.metaKey ||
e.ctrlKey
) &&
e.key ===
"z" &&
!e.shiftKey
){

if(
!deferKeyboardUndo
){

const ae =
document.activeElement;
const tag =
ae?.tagName;

if(
tag !==
"INPUT" &&
tag !==
"TEXTAREA" &&
!ae?.isContentEditable
){

if(
undoLastDrawingChange(drawSession)
){
e.preventDefault();
}

}

}

return;

}

if(
e.shiftKey &&
(
e.key ===
"Backspace" ||
e.code ===
"Backspace"
) &&
!e.metaKey &&
!e.ctrlKey &&
!e.altKey
){

const ae =
document.activeElement;
const tag =
ae?.tagName;

if(
tag !==
"INPUT" &&
tag !==
"TEXTAREA" &&
!ae?.isContentEditable
){

e.preventDefault();
clearAllDrawingsOnChart(drawTool);

}

return;

}

if(e.key === "Delete" || e.key === "Backspace"){

const ae =
document.activeElement;
const tag =
ae?.tagName;

if(
tag !== "INPUT" &&
tag !== "TEXTAREA" &&
!ae?.isContentEditable
){

e.preventDefault();
const delegatedDelete =
getStyleDelegate?.()?.deleteSelected;

if(
typeof delegatedDelete ===
"function"
){
delegatedDelete();
}else{
deleteSelected(drawTool);
}
}

}

};

window.addEventListener("keydown", onKeyDown, true);

const onKeyUp = e=>{

if(
!alive ||
!isActive()
){
return;
}

if(
e.key ===
"Shift"
){
chartRulerShiftDown = false;
refreshPlacementPreviewFromPointer(
e
);

if(
chartRulerStart
){
clearChartRuler(drawSession);
redraw();
}

return;
}

if(
e.key !==
"Meta" &&
e.key !==
"Control"
){
return;
}

drawMagnetKeyDown = !!(
e.metaKey ||
e.ctrlKey
);
refreshPlacementPreviewFromPointer(
e
);

if(
dragState &&
reapplyActiveDragCoordsHook
){
reapplyActiveDragCoordsHook();
scheduleDragRedraw();
}

};

window.addEventListener("keyup", onKeyUp, true);

const onWindowBlur = ()=>{

if(
drawMagnetKeyDown
){
drawMagnetKeyDown = false;

if(
dragState &&
reapplyActiveDragCoordsHook
){
reapplyActiveDragCoordsHook();
scheduleDragRedraw();
}

}

chartRulerShiftDown = false;

if(
placement &&
placementPointerXY
){
refreshPlacementPreviewFromPointer();
}

if(
chartRulerStart
){
clearChartRuler(drawSession);
redraw();
}

};

window.addEventListener("blur", onWindowBlur);

const onToolsPointerDown =
e=>{

if(
e.target.closest?.(
".draw-tool-clear-all"
) ||
e.target.closest?.(
".draw-tool-hide-drawings"
) ||
e.target.closest?.(
".draw-tool-magnet"
)
){
return;
}

handleToolbarToolPick(drawTool, 
e
);

};

const onToolsClick =
e=>{

const clearBtn =
e.target.closest?.(
".draw-tool-clear-all"
);

if(
clearBtn &&
tools.contains(
clearBtn
)
){
e.preventDefault();
e.stopPropagation();
clearAllDrawingsOnChart(drawTool);
return;
}

const hideBtn =
e.target.closest?.(
".draw-tool-hide-drawings"
);

if(
hideBtn &&
tools.contains(
hideBtn
)
){
return;
}

const magnetBtn =
e.target.closest?.(
".draw-tool-magnet"
);

if(
magnetBtn &&
tools.contains(
magnetBtn
)
){
return;
}

handleToolbarToolPick(drawTool, 
e
);

};

if(
bindToolbar
){

tools.addEventListener(
"pointerdown",
onToolsPointerDown,
true
);

tools.addEventListener(
"click",
onToolsClick,
true
);

tools.addEventListener(
"draw-pick-tool",
e=>{

const next =
e.detail?.tool;

if(
next
){
pickDrawTool(drawTool, 
next,
e.detail?.pointerType
);
}

}
);

bindClearAllToolbarButtons(drawTool);
bindHideDrawingsToolbarButtons(drawSession);
bindMagnetToolbarButtons(drawSession);

}

if(
mountStyleBar
){

styleBarCtl =
createDrawStyleBar({
getAlive:()=>alive,
isActive,
getTool:()=>tool,
getSelectedId:()=>selectedId,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
getSelectedIds: ((...args)=>selectedIdsList(drawSession, ...args)),
getSelected: (...args)=>getSelected(drawSession, ...args),
getPlacement:()=>placement,
getDrawings:()=>drawings,
wrapEl,
barPosKey,
styleBar,
colorBtn,
colorStripe,
colorPopover,
widthBtn,
widthLabel,
widthPreview,
widthPopover,
textSizeBtn,
textSizeLabel,
textSizePopover,
settingsPopover,
settingsBtn,
deleteOneBtn,
lockBtn,
positionRiskWrap,
positionRiskInput,
dragHandle,
templateBtn,
templateMenu,
syncChartTouchPan: (...args)=>syncChartTouchPan(drawSession, ...args),
saveDrawings,
redraw,
saveToolDefaults,
saveGlobalStyle,
baseDefaultStyle,
loadUserPrefs,
saveUserPrefs,
getToolDefaults,
deleteSelected: (...args)=>deleteSelected(drawTool, ...args),
flushDeferredFibSettingsSync: (...args)=>flushDeferredFibSettingsSync(drawSession, ...args),
getDesktopEdit:()=>desktopEdit,
getSymbol,
getCandles:()=>
getCandles?.() ||
[],
getTf,
getStyleDelegate
});

({
updateStyleBar,
closePopovers,
syncDrawChromeLayout,
isFibSettingsOpen,
isRectSettingsOpen,
isPositionRiskInputFocused,
isFibSettingsChromePointerEvent
} =
styleBarCtl);

styleBarCtl.portalDrawChrome();

teardownStyleBar =
styleBarCtl.mount();

}

desktopEdit =
createDrawDesktopSelection({
isTabletChartViewport,
getAlive:()=>alive,
isActive,
getTool:()=>tool,
getPlacement:()=>placement,
getDragState:()=>dragState,
getSelectedId:()=>selectedId,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
getSelectedIds: ((...args)=>selectedIdsList(drawSession, ...args)),
getSelected: (...args)=>getSelected(drawSession, ...args),
setFibSettingsShapeId:id=>{
styleBarCtl?.setFibSettingsShapeId?.(
id
);
},
hitTest: (...args)=>hitTest(plotHit, ...args),
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
updateStyleBar,
redraw,
getChromePortal:()=>
styleBarCtl?.getChromePortal?.() ??
null,
styleBar,
colorPopover,
widthPopover,
textSizePopover,
settingsPopover,
positionRiskWrap,
fibPortalHitTest,
setBlockChartClick:v=>{
blockChartClick =
v;
},
clearPeerSelections
});

brushPlacementCtl =
createBrushPlacement({
getAlive:()=>alive,
isActive,
getTool:()=>tool,
wrapEl,
toXY: (...args)=>toXY(drawSession, ...args),
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
desktopEdit,
setBlockChartClick:v=>{
blockChartClick =
v;
},
makeShape,
getDrawings:()=>drawings,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
saveDrawings,
updateStyleBar,
redraw,
abortTabletChartGesture:((...args)=>notifyTabletChartGestureAbort(drawSession, ...args))
});

teardownBrushPlacement =
brushPlacementCtl.dispose;

if(
!useChartProbeCrosshair(drawSession)
){
ensureDomChartCrosshair(
wrapEl
);
}


editInteractionCtl =
createDrawEditInteraction({
getAlive:()=>alive,
getTool:()=>tool,
getPlacement:()=>placement,
getDragState:()=>dragState,
setDragState:v=>{
dragState = v;
},
getSelectedId:()=>selectedId,
setSelectedId: ((...args)=>applyPrimarySelectedId(drawSession, ...args)),
getSelectedIds: ((...args)=>selectedIdsList(drawSession, ...args)),
toggleSelectedId: ((...args)=>toggleIdInSelection(drawSession, ...args)),
setSelectedIds: ((...args)=>applySelectedIds(drawSession, ...args)),
isIdSelected: (...args)=>isIdSelected(drawSession, ...args),
getSelected: (...args)=>getSelected(drawSession, ...args),
getDrawings:()=>drawings,
setBlockChartClick:v=>{
blockChartClick = v;
},
getChartPanActive:()=>chartPanActive,
getDragRedrawRaf:()=>dragRedrawRaf,
setDragRedrawRaf:v=>{
dragRedrawRaf = v;
},
wrapEl,
series,
toXY: (...args)=>toXY(drawSession, ...args),
pointFromXY: (...args)=>pointFromXY(drawSession, ...args),
resolvePointFromPlotXY: (...args)=>resolvePointFromPlotXY(plotHit, ...args),
timeFromX: (...args)=>timeFromX(plotHit, ...args),
listHandles: (...args)=>listHandles(drawSession, ...args),
getPositionHandleScreens,
positionBodyDist,
clampPositionPrices,
desktopEdit,
styleBarCtl,
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
isPointerInPriceGutter,
hitTest: (...args)=>hitTest(plotHit, ...args),
isTouchDrawTablet: (...args)=>isTouchDrawTablet(drawSession, ...args),
updateStyleBar,
redraw,
saveDrawings,
notifyTabletChartGestureAbort: (...args)=>notifyTabletChartGestureAbort(drawSession, ...args),
beginEditDragCrosshair: (...args)=>beginEditDragCrosshair(drawSession, ...args),
clearEditDragCrosshair: (...args)=>clearEditDragCrosshair(drawSession, ...args),
syncEditDragCrosshair: (...args)=>syncEditDragCrosshair(drawSession, ...args),
flushDeferredFibSettingsSync: (...args)=>flushDeferredFibSettingsSync(drawSession, ...args),
syncChartTouchPan: (...args)=>syncChartTouchPan(drawSession, ...args),
hitTestTrendlineBody,
hitTestFibBody,
hitTestChannelBody,
hitTestElliottBody,
hitTestRectangleBody,
hitTestFvpBody,
hitTestHrayLine,
channelP4Point,
drawBodyHitThreshold,
drawingsIntersectingRect:(
list,
x1,
y1,
x2,
y2
)=>
drawingsHidden
? []
: drawingsIntersectingRect(
list,
x1,
y1,
x2,
y2
),
getCandles:()=>
getCandles?.() ||
[]
});

({
setupEditInteraction,
hitTestHandle,
hitTestShapeBody,
scheduleDragRedraw
} =
editInteractionCtl);

reapplyActiveDragCoordsHook =
()=>
editInteractionCtl.reapplyActiveDragCoords();


chartInputCtl =
createDrawChartInput({
tabletCustomPanHooked,
getAlive:()=>alive,
isActive,
getTool:()=>tool,
getDragState:()=>dragState,
getSelected: (...args)=>getSelected(drawSession, ...args),
setBlockChartClick:v=>{
blockChartClick = v;
},
wrapEl,
desktopEdit,
pointerFromEvent: (...args)=>pointerFromEvent(drawSession, ...args),
handleToolClick,
isTouchDrawPlacement: (...args)=>isTouchDrawPlacement(drawSession, ...args),
hitTest: (...args)=>hitTest(plotHit, ...args),
hitTestHandle,
hitTestShapeBody,
syncChartTouchPan: (...args)=>syncChartTouchPan(drawSession, ...args),
getDragHandle:()=>dragHandle,
getChartPanActive:()=>chartPanActive,
setChartPanActive:v=>{
chartPanActive = v;
},
getChartPanRedrawRaf:()=>chartPanRedrawRaf,
setChartPanRedrawRaf:v=>{
chartPanRedrawRaf = v;
},
getChartPanWheelTimer:()=>chartPanWheelTimer,
setChartPanWheelTimer:v=>{
chartPanWheelTimer = v;
},
redraw
});

({
setupFinePointerChartClicks,
setupCoarseTouchChartGuard,
setupChartPanRedraw,
startChartPanRedraw,
stopChartPanRedraw
} =
chartInputCtl);

holdChartPanRedraw =
()=>{

if(
chartPanSettleTimer
){
clearTimeout(
chartPanSettleTimer
);
chartPanSettleTimer =
0;
}

startChartPanRedraw();

};

bumpChartPanRedraw =
()=>{

holdChartPanRedraw();

chartPanSettleTimer =
setTimeout(
()=>{
chartPanSettleTimer =
0;
stopChartPanRedraw();
},
280
);

};


const teardownEditInteraction =
setupEditInteraction();

const teardownCoarseTouchGuard =
setupCoarseTouchChartGuard();

const teardownTouchDrawCrosshair =
()=>tabletDrawInput?.dispose?.();

const teardownFinePointerClicks =
setupFinePointerChartClicks();

const teardownPlacementPreview =
setupPlacementPointerPreview();

const teardownTabletNativeSelectionBlock =
setupTabletNativeSelectionBlock(drawTool);

const teardownChartPanRedraw =
setupChartPanRedraw();

const teardownDesktopPriceScaleDrag =
setupDesktopPriceScaleDrag();

const onDrawingsUpdated = e=>{

if(!alive){
return;
}

const symNorm =
String(getSymbol() || "").trim().toUpperCase();

const eventSym =
String(e.detail?.symbol || "").trim().toUpperCase();

if(
eventSym !== symNorm
){
return;
}

if(e.detail?.cleared){

drawings = [];
applyPrimarySelectedId(drawSession, 
null
);
cancelPlacement();
loadDrawings();
updateStyleBar();
scheduleRedraw();
return;

}

if(
e.detail?.local
){

if(
e.detail.owner !==
drawingsOwnerId
){
loadDrawings();
updateStyleBar();
}

touchStorageSnap(drawSession);
scheduleRedraw();
return;

}

if(
placement &&
!e.detail?.remote &&
!e.detail?.cleared
){
touchStorageSnap(drawSession);
scheduleRedraw();
return;

}

if(
!isActive() &&
!e.detail?.remote
){
return;
}

if(
shouldDeferExternalDrawingsSync(drawSession)
){
fibSettingsSyncDeferred = true;
return;
}

if(
!e.detail?.local
){
resetDrawUndoHistory(drawSession);
}

loadDrawings();
stripOrphanAlertDrawings();
scheduleRedraw();
updateStyleBar();
touchStorageSnap(drawSession);

};

const refreshDrawingsOnTabWake = ()=>{

if(
!alive
){
return;
}

syncDrawingsFromStorageNow(drawSession);

};

const onVisibilityChange = ()=>{

if(
document.visibilityState ===
"visible"
){
refreshDrawingsOnTabWake();
}else{
onVisibilityHidden();
}

};

const onExchangeChanged = ()=>{

clearFvpLtfCache();

if(
!alive
){
return;
}

loadDrawings();
stripOrphanAlertDrawings();
scheduleRedraw();
updateStyleBar();
touchStorageSnap(drawSession);

};

window.addEventListener(
EXCHANGE_CHANGED_EVENT,
onExchangeChanged
);

let chartAlertsPullTimer =
0;
let lastChartAlertsPullMs =
0;

/** PostgREST: не тянуть price_alerts на каждый chart-candles-loaded. */
const CHART_ALERTS_PULL_MIN_MS =
90 *
1000;

const scheduleChartAlertsPull = ()=>{

/* Multichart Algo / Bot lite: live на бирже — не тянуть price_alerts с графика. */
if(
isAlgoReducedCloudClient()
){
return;
}

if(
Date.now() -
lastChartAlertsPullMs <
CHART_ALERTS_PULL_MIN_MS
){
return;
}

if(
chartAlertsPullTimer
){
window.clearTimeout(
chartAlertsPullTimer
);
}

chartAlertsPullTimer =
window.setTimeout(
()=>{

chartAlertsPullTimer =
0;

if(
Date.now() -
lastChartAlertsPullMs <
CHART_ALERTS_PULL_MIN_MS
){
return;
}

lastChartAlertsPullMs =
Date.now();

void import(
"../alerts-cloud-sync.js?v=1585c794"
).then(
({ pullRegistryFromCloudNow })=>
pullRegistryFromCloudNow({
immediate: true
})
).catch(
()=>{}
);

},
200
);

};

const onChartCandlesLoaded = e=>{

if(
!alive
){
return;
}

const sym =
String(
getSymbol() ||
""
).trim().toUpperCase();

const eventSym =
String(
e.detail?.symbol ||
""
).trim().toUpperCase();

if(
eventSym &&
eventSym !==
sym
){
return;
}

scheduleChartAlertsPull();

applyRemoteDrawingsToChart(drawSession, 
null,
{
reload:
false
}
);

};

window.addEventListener(
"chart-candles-loaded",
onChartCandlesLoaded
);

document.addEventListener(
"visibilitychange",
onVisibilityChange
);

window.addEventListener(
"focus",
refreshDrawingsOnTabWake
);

const unregisterStoragePoller =
registerDrawingsStoragePoller({
getKey: storageKey,
shouldRun: ()=>
alive &&
!isDrawingInteractionLocked(drawSession),
onChanged: ((...args)=>syncDrawingsFromStorageIfChanged(drawSession, ...args))
});

const onPriceAlertsChanged =
e=>{

if(
!alive
){
return;
}

const symNorm =
String(
getSymbol() ||
""
).trim().toUpperCase();

const eventSym =
String(
e.detail?.symbol ||
""
).trim().toUpperCase();

if(
eventSym &&
eventSym !==
symNorm
){
return;
}

loadDrawings();
scheduleRedraw();

};

if(
drawPriceAlerts
){

window.addEventListener(
"price-alerts-changed",
onPriceAlertsChanged
);

}

const onAlertsChanged = ()=>{

if(!alive){
return;
}

if(dragState){
return;
}

scheduleRedraw();

};

const onAlertsRegistryPulled = ()=>{

if(
!alive
){
return;
}

loadDrawings();
scheduleRedraw();

};

window.addEventListener(
"alerts-registry-pulled",
onAlertsRegistryPulled
);

touchStorageSnap(drawSession);

const onDrawToolsAccessChanged = ()=>{
refreshDrawToolsAccessUi(drawSession);
};

window.addEventListener(
"draw-tools-access-changed",
onDrawToolsAccessChanged
);

window.addEventListener(
"drawings-updated",
onDrawingsUpdated
);

window.addEventListener(
"alerts-changed",
onAlertsChanged
);

const onPageHide = ()=>{

if(!alive){
return;
}

resetDrawUndoHistory(drawSession);

if(
drawings.length
){

try{
saveDrawings({
skipUndoRecord:
true
});
}catch{
/* ignore */
}

}

};

const onVisibilityHidden = ()=>{

if(
document.visibilityState !==
"hidden" ||
!alive
){
return;
}

touchStorageSnap(drawSession);

if(
drawings.length
){

try{
saveDrawings({
skipUndoRecord:
true
});
}catch{
/* ignore */
}

}

};

window.addEventListener(
"pagehide",
onPageHide
);

loadToolDefaults();

try{
const legacyPrefs =
loadUserPrefs();

if(
legacyPrefs.fibLevels ||
legacyPrefs.levels ||
legacyPrefs.fibShowTrendLine != null
){

delete legacyPrefs.fibLevels;
delete legacyPrefs.levels;
delete legacyPrefs.fibShowTrendLine;

saveUserPrefs(legacyPrefs);

}

}catch{
/* ignore */
}

loadDrawings();
stripOrphanAlertDrawings();
lastLoadedSymbol = getSymbol();
refreshDrawToolsAccessUi(drawSession);
resizeCanvas(drawSession);
updateStyleBar();
scheduleRedraw();

return {

getTool: ()=> tool,
setTool: (...args)=>setTool(drawTool, ...args),
pickDrawTool: (...args)=>pickDrawTool(drawTool, ...args),
getStyleBarDelegate(){

return {
getTool: ()=> tool,
getSelectedId: ()=> selectedId,
getSelectedIds: ((...args)=>selectedIdsList(drawSession, ...args)),
getSelected: (...args)=>getSelected(drawSession, ...args),
getSymbol,
getPlacement: ()=> placement,
getDrawings: ()=> drawings,
getDesktopEdit: ()=> desktopEdit,
saveDrawings,
redraw,
saveToolDefaults,
saveGlobalStyle,
baseDefaultStyle,
deleteSelected: (...args)=>deleteSelected(drawTool, ...args),
getCandles: ()=>
getCandles?.() ||
[],
getTf

};

},
setEphemeralDrawings: (...args)=>setEphemeralDrawings(drawSession, ...args),
clearEphemeralDrawings: (...args)=>clearEphemeralDrawings(drawSession, ...args),
syncStyleBar: ()=>{
updateStyleBar();
},
clearDrawingSelection(){

desktopEdit?.clearDrawingSelection?.();
updateStyleBar();
scheduleRedraw();

},
hitTestAtClient(
clientX,
clientY
){

if(
!alive
){
return null;
}

const rect =
wrapEl.getBoundingClientRect();
const x =
clientX -
rect.left;
const y =
clientY -
rect.top;

if(
x <
0 ||
y <
0 ||
x >
rect.width ||
y >
rect.height
){
return null;
}

return hitTest(plotHit, 
x,
y
) ||
null;

},
isDrawChromePointerEvent(
e
){

return (
desktopEdit?.isDrawChromePointerEvent?.(
e
) ??
false
);

},
clearDrawingSelection(){

desktopEdit?.clearDrawingSelection?.();
updateStyleBar();
scheduleRedraw();

},
hitTestAtClient(
clientX,
clientY
){

if(
!alive
){
return null;
}

const rect =
wrapEl.getBoundingClientRect();
const x =
clientX -
rect.left;
const y =
clientY -
rect.top;

if(
x <
0 ||
y <
0 ||
x >
rect.width ||
y >
rect.height
){
return null;
}

return hitTest(plotHit, 
x,
y
) ||
null;

},
isDrawChromePointerEvent(
e
){

return (
desktopEdit?.isDrawChromePointerEvent?.(
e
) ??
false
);

},
refreshDrawToolsAccessUi: (...args)=>refreshDrawToolsAccessUi(drawSession, ...args),
clearAllDrawings:
((...args)=>clearAllDrawingsOnChart(drawTool, ...args)),
setDrawingsHidden: (...args)=>setDrawingsHidden(drawTool, ...args),
setDrawMagnetSticky,
getDrawingsHidden:()=>
drawingsHidden,
getDrawMagnetSticky:()=>
drawMagnetSticky,

scheduleRedraw,
scheduleDragRedraw,
forceRedraw:()=>
redraw(),
isChartPanActive:()=>
chartPanActive,
startChartPanRedraw,
stopChartPanRedraw,
holdChartPanRedraw,
bumpChartPanRedraw,
schedulePriceScaleSyncedRedraw,
beginPriceScaleDragRedraw,
applyPriceScaleFrame,
endPriceScaleDragRedraw,
plotPriceToCoordinate: (...args)=>plotPriceToCoordinate(drawSession, ...args),
isPriceScaleDragActive:()=>
priceScaleDragActive,
addAfterRedrawListener(
fn
){

if(
typeof fn ===
"function"
){
afterRedrawListeners.add(
fn
);
}

},
removeAfterRedrawListener(
fn
){

afterRedrawListeners.delete(
fn
);
},

hasActiveDrawInteraction: ()=>
isDrawingInteractionLocked(drawSession),

blocksDrawPaneSwitch: ()=>
blocksDrawPaneSwitch(drawSession),

blocksTabletChartPan(){

if(
!alive ||
!isActive()
){
return false;
}

return (
!!dragState ||
tool ===
"brush" ||
!!brushPlacementCtl?.getBrushStroke?.()
);

},

shouldSuppressNativeSelection: (...args)=>shouldSuppressNativeSelection(drawSession, ...args),

blocksTabletChartGestures(
clientX,
clientY
){

if(
!alive ||
!isActive()
){
return false;
}

if(
dragState ||
getTouchPlaceTrack(drawSession) ||
placement ||
tool !==
"cursor"
){
return true;
}

if(
!isTouchDrawTablet(drawSession) &&
!(
hasAnyFinePointer() &&
isTabletChartViewport()
)
){
return false;
}

if(
clientX ===
undefined ||
clientY ===
undefined
){
return false;
}

const rect =
wrapEl.getBoundingClientRect();

const x =
clientX - rect.left;

const y =
clientY - rect.top;

const sel =
getSelected(drawSession);

if(
sel &&
(
hitTestHandle(
x,
y,
sel
) ||
hitTestShapeBody(
x,
y,
sel
)
)
){
return true;
}

return !!hitTest(plotHit, 
x,
y
);

},

isPlacementActive(){

return (
!!placement ||
!!brushPlacementCtl?.getBrushStroke?.()
);

},

isOverDrawingAt(
x,
y
){

if(
!alive
){
return false;
}

return !!hitTest(plotHit, 
x,
y
);

},

onSymbolChange(
options = {}
){

const next =
getSymbol();

clearFvpLtfCache();

/*
  Не пишем текущий массив drawings в ключ старой монеты: пока грузятся свечи,
  getSymbol() уже новый, а в памяти могут быть фигуры новой монеты — так появлялся
  лишний BTCUSDT в Supabase с тем же shape_id, что и PHAROSUSDT.
  Каждая монета сохраняется через saveDrawings() в свой ключ при редактировании.
*/

lastLoadedSymbol = next;

clearEphemeralDrawings(drawSession);
resetDrawUndoHistory(drawSession);

scheduleChartAlertsPull();
loadDrawings();
stripOrphanAlertDrawings();
desktopEdit.clearDrawingSelection();
cancelPlacement();
clearChartRuler(drawSession);

updateStyleBar();

if(
!options.skipRedraw
){
scheduleRedraw();
}

},

resize: ((...args)=>resizeCanvas(drawSession, ...args)),

destroy(){

if(
drawings.length
){

try{
saveDrawings({
skipUndoRecord:
true
});
}catch{
/* ignore */
}

}

alive = false;
textEditor?.destroy?.();
textEditor =
null;
wrapEl.removeEventListener(
"dblclick",
((...args)=>onTextDblClick(drawSession, ...args))
);
resetDrawUndoHistory(drawSession);
applyPrimarySelectedId(drawSession, 
null
);
hideDomChartCrosshair(
wrapEl
);
syncChartTouchPan(drawSession);
setFibPanelCommitHook(null);

teardownStyleBar?.();
teardownEditInteraction?.();
teardownCoarseTouchGuard?.();
teardownTouchDrawCrosshair?.();
teardownFinePointerClicks?.();
teardownPlacementPreview?.();
teardownTabletNativeSelectionBlock?.();
teardownBrushPlacement?.();
alertsChart?.destroy?.();
alertsChart =
null;

window.removeEventListener("keydown", onKeyDown, true);
window.removeEventListener("keyup", onKeyUp, true);
window.removeEventListener("blur", onWindowBlur);
tools.removeEventListener(
"pointerdown",
onToolsPointerDown,
true
);
tools.removeEventListener(
"click",
onToolsClick,
true
);
window.removeEventListener(
"drawings-updated",
onDrawingsUpdated
);

window.removeEventListener(
EXCHANGE_CHANGED_EVENT,
onExchangeChanged
);

document.removeEventListener(
"visibilitychange",
onVisibilityChange
);

window.removeEventListener(
"focus",
refreshDrawingsOnTabWake
);

unregisterStoragePoller?.();

window.removeEventListener(
"alerts-changed",
onAlertsChanged
);

window.removeEventListener(
"alerts-registry-pulled",
onAlertsRegistryPulled
);

window.removeEventListener(
"draw-tools-access-changed",
onDrawToolsAccessChanged
);

window.removeEventListener(
"pagehide",
onPageHide
);

window.removeEventListener(
"chart-candles-loaded",
onChartCandlesLoaded
);

if(
chartAlertsPullTimer
){
window.clearTimeout(
chartAlertsPullTimer
);
chartAlertsPullTimer =
0;
}

cancelPendingRedraws();

teardownChartPanRedraw?.();
teardownDesktopPriceScaleDrag?.();
stopChartPanRedraw();
endPriceScaleDragRedraw();
cancelPriceScalePaint();

if(
priceScaleApplyPatchRestore
){
priceScaleApplyPatchRestore();
}

chart.unsubscribeClick(clickHandler);
chart.unsubscribeCrosshairMove(crosshairHandler);

if(
rangeHandlerChartSub
){
chart.timeScale().unsubscribeVisibleLogicalRangeChange(
rangeHandlerChartSub
);
rangeHandlerChartSub =
null;
}

if(
rangeHandlerCoordSub
){
coordChart.timeScale().unsubscribeVisibleLogicalRangeChange(
rangeHandlerCoordSub
);
rangeHandlerCoordSub =
null;
}

if(
rangeHandlerPriceSub
){
try{
chart.priceScale(
"right"
).unsubscribeVisibleLogicalRangeChange(
rangeHandler
);
}catch{
/* ignore */
}
rangeHandlerPriceSub =
false;
}

if(chartApplyPatchRestore){

chartApplyPatchRestore();

}

releaseFibPortals();

if(
drawPriceAlerts
){

window.removeEventListener(
"price-alerts-changed",
onPriceAlertsChanged
);

}

canvas.__plaqueEl?.remove();
canvas.remove();

chartRulerLabelEl?.remove();
chartRulerLabelEl = null;

}

};

}
