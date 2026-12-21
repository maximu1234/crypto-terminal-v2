/**
 * Style bar, fib/rect settings panels, color/width popovers.
 * Phase 4 split from drawings/init.js.
 */
import {
mountTvColorPicker,
parseDrawColor
} from "../draw-color-palette.js?v=e2a8aa69";

import {
isCoarseTouchViewport
} from "../chart-import.js?v=7dc02ddf";

import {
STROKE,
FIB_TOOL_DEFAULTS_VERSION,
RECT_DEFAULT_FILL_OPACITY,
RECT_TOOL_DEFAULTS_VERSION
} from "./constants.js?v=c47ce407";

import {
migrateFibToolDefaults,
migrateFibExtToolDefaults,
ensureFibLevelsVisible,
getFibRows,
isFibType,
isFibExtType,
FIB_EXT_TOOL_DEFAULTS_VERSION,
resolveFibTrendLineColor
} from "./fib-spec.js?v=43350118";

import {
setFibPanelCommitHook,
closeAllFibLineStyleMenus,
closeAllFibLineWidthMenus
} from "./fib-portals.js?v=23b3ccb9";

import {
openChromeSurface,
closeChromeSurface
} from "../chrome-motion.js?v=bb1d8933";

import {
isPositionType,
positionEntryPrice
} from "./position.js?v=ef75c433";

import {
isTextTool,
TEXT_SIZE_OPTIONS,
clampTextFontSize,
TEXT_DEFAULT_SIZE
} from "./text.js?v=441520b6";

import {
parseMoneyInput,
calcPositionVolumeUsd
} from "../position-sizing.js?v=6752880f";

import {
applyPositionVolumeFromDrawing
} from "../trade-volume-presets.js?v=a120f519";

import {
stashDrawingStopsFromDrawing,
clearDrawingStopsPending,
hasDrawingStopsPending
} from "../trade-auto-stops.js?v=3aee329b";

import {
touchShapeRevision
} from "../drawings-storage.js?v=3f961bf0";

import {
applyStyleSnapshotToShape,
buildFactoryDefaultSnapshot,
collectTemplateApplyTargets,
extractStyleSnapshot,
isTemplateEligibleType,
listTemplatesForType,
mergeStyleSnapshot,
saveNamedTemplate,
deleteTemplateAtIndex
} from "./draw-templates.js?v=06464ded";

import {
isFvpType,
copyFvpStyleToShape,
createFvpToolDefaults,
FVP_TOOL_DEFAULTS_VERSION
} from "./fixed-volume-profile.js?v=ae8ed8f6";

import {
fvpSettingsHtml,
fillFvpSettingsPanel,
readFvpSettingsPanel,
bindFvpSettingsPanel,
closeFvpColorMenu
} from "./fixed-volume-profile-settings.js?v=e2660433";

import {
rectSettingsHtml,
fillRectSettingsPanel as fillRectSettingsPanelDom,
readRectSettingsPanel,
bindRectSettingsPanel
} from "./draw-rect-settings.js?v=4c2b26ad";

import {
fibSettingsHtml,
mountFibLevelRows,
fillFibSettingsPanel as fillFibSettingsPanelDom,
readFibSettingsPanel,
bindFibSettingsPanel,
setFibLevelColorButton,
mergeFibLevelsAfterGlobalChange
} from "./draw-fib-settings.js?v=5a8a2107";

import {
CHANNEL_DEFAULT_COLOR,
CHANNEL_TOOL_DEFAULTS_VERSION,
ensureChannelLevelsVisible
} from "./channel-spec.js?v=5e41db1c";

import {
channelSettingsHtml,
mountChannelLevelRows,
fillChannelSettingsPanel as fillChannelSettingsPanelDom,
readChannelSettingsPanel,
bindChannelSettingsPanel
} from "./draw-channel-settings.js?v=18db463f";

import {
ELLIOTT_TOOL_DEFAULTS_VERSION,
createElliottToolDefaults,
isElliottType,
isPattern12Draw,
migrateElliottToolDefaults,
normalizePattern12TpFlags,
normalizePattern12TpLevels
} from "./elliott-spec.js?v=3e4f3a47";

import {
elliottSettingsHtml,
fillElliottSettingsPanel as fillElliottSettingsPanelDom,
readElliottSettingsPanel,
bindElliottSettingsPanel,
syncElliottSettingsColor
} from "./draw-elliott-settings.js?v=32308e9f";

import {
hasCoordSettings
} from "./draw-coords.js?v=12eb21f3";

import {
bindCoordSettingsPanel,
bindDrawSettingsTabs,
coordSettingsHtml,
drawSettingsTabsHtml,
fillCoordSettingsPanel,
isCoordInputFocused
} from "./draw-coord-settings.js?v=6a49fe81";

import {
fillStyleUI,
updateStyleBar,
applyStyleFromUI,
persistStyleSnapshotToTarget
} from "./draw-style-fill.js?v=d5843536";
import {
applyElliottSettingsFromPanel,
commitFibPanelToShape,
ensureFibSettingsPanel,
flushFibPanelForType,
commitChannelPanelToShape,
applyRectSettingsFromPanel,
ensureChannelSettingsPanel,
ensureRectSettingsPanel,
ensureElliottSettingsPanel,
openRectColorMenu,
openElliottChannelColorMenu,
openChannelColorMenu
} from "./draw-style-panels.js?v=2e6e7cc6";
import {
styleCtx,
isStyleBarContextActive,
isTradeVolumeUiActive,
ensureChromePortal,
portalDrawChrome,
syncDrawChromeLayout,
activeFibType,
fibDefaultsVersionFor,
migrateActiveFibDefaults,
getFibEditShape,
resolveFibStyleTarget,
rememberFibSettingsTarget,
isFibContext,
isRectContext,
isFvpContext,
isChannelContext,
isElliottContext,
candlesForCoords,
tfForCoords,
getCoordEditShape,
isCoordContext,
isCoordSettingsOpen,
canApplyCoordPanel,
persistCoordChange,
syncCoordSettingsIfIdle,
composeSettingsHtml,
attachCoordUi,
pinCoordSettingsShape,
typeShowsSettingsBtn,
settingsOpenMatchesType,
ensureCoordSettingsPanel,
resetSettingsPanelListeners,
settingsPopoverHasPanel,
isFibSettingsOpen,
isRectSettingsOpen,
isFvpSettingsOpen,
isChannelSettingsOpen,
isElliottSettingsOpen,
getFvpEditShape,
getRectEditShape,
fillRectSettingsPanel,
readRectPanelFromDOM,
canApplyRectPanel,
canApplyFvpPanel,
ensureFvpSettingsPanel,
fillFvpSettingsFromContext,
applyFvpSettingsFromPanel,
getChannelEditShape,
canApplyChannelPanel,
fillChannelSettingsPanel,
readChannelPanelFromDOM,
scheduleChannelApplyImmediate,
scheduleChannelApplyDebounced,
getElliottEditType,
getElliottEditShape,
canApplyElliottPanel,
fillElliottSettingsFromContext,
canApplyFibPanel,
readFibDefaultsForStyle,
getStyleTargetType,
applyFibSettingsFromPanel,
closeFibColorMenu,
openFibColorMenu,
ensureFibColorMenuPortal,
scheduleFibApplyImmediate,
scheduleFibApplyDebounced,
readFibPanelFromDOM,
applyFibGlobalColorFromToolbar,
applyFibGlobalWidthFromToolbar,
fillFibSettingsPanel,
readStyleFromUI,
updateColorStripe,
setActiveWidth,
setActiveTextSize,
resolvePositionRiskTarget,
getPositionEntryVolumeUsd,
applyPositionRiskUsd,
submitPositionVolumeApply,
validatePositionDrawingStops,
resolveTradeSymbol,
syncPositionApplyStopsArmed,
submitPositionVolumeApplyWithStops,
isUnrelatedFormFieldFocused,
isEnterKey,
isPositionApplyEnterHotkey,
onPositionApplyEnterHotkey,
isPositionRiskInputFocused,
captureCurrentStyleSnapshot,
applyDefaultStyleToTarget,
applyNamedTemplate
} from "./draw-style-controls.js?v=5a7e81f8";
export function createDrawStyleBar(
deps
){

const {
getAlive,
isActive,
getTool,
getSelectedId,
setSelectedId,
getSelectedIds = ()=>{
const id =
getSelectedId();
return id
? [
id
]
: [];
},
getSelected,
getPlacement,
getDrawings,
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
syncChartTouchPan,
saveDrawings,
redraw,
saveToolDefaults,
saveGlobalStyle,
baseDefaultStyle,
loadUserPrefs,
saveUserPrefs,
getToolDefaults,
touchShapeRevision: touchShapeRevisionDep,
deleteSelected,
flushDeferredFibSettingsSync,
getDesktopEdit,
getSymbol,
getCandles = ()=>
[],
getTf = ()=>
"",
getStyleDelegate = null
} =
deps;

const styleHost = {};

styleHost.activeFibType = (...args) => activeFibType(styleHost, ...args);
styleHost.applyDefaultStyleToTarget = (...args) => applyDefaultStyleToTarget(styleHost, ...args);
styleHost.applyElliottSettingsFromPanel = (...args) => applyElliottSettingsFromPanel(styleHost, ...args);
styleHost.applyFibGlobalColorFromToolbar = (...args) => applyFibGlobalColorFromToolbar(styleHost, ...args);
styleHost.applyFibGlobalWidthFromToolbar = (...args) => applyFibGlobalWidthFromToolbar(styleHost, ...args);
styleHost.applyFibSettingsFromPanel = (...args) => applyFibSettingsFromPanel(styleHost, ...args);
styleHost.applyFvpSettingsFromPanel = (...args) => applyFvpSettingsFromPanel(styleHost, ...args);
styleHost.applyNamedTemplate = (...args) => applyNamedTemplate(styleHost, ...args);
styleHost.applyPositionRiskUsd = (...args) => applyPositionRiskUsd(styleHost, ...args);
styleHost.applyRectSettingsFromPanel = (...args) => applyRectSettingsFromPanel(styleHost, ...args);
styleHost.applyStyleFromUI = (...args) => applyStyleFromUI(styleHost, ...args);
styleHost.attachCoordUi = (...args) => attachCoordUi(styleHost, ...args);
styleHost.canApplyChannelPanel = (...args) => canApplyChannelPanel(styleHost, ...args);
styleHost.canApplyCoordPanel = (...args) => canApplyCoordPanel(styleHost, ...args);
styleHost.canApplyElliottPanel = (...args) => canApplyElliottPanel(styleHost, ...args);
styleHost.canApplyFibPanel = (...args) => canApplyFibPanel(styleHost, ...args);
styleHost.canApplyFvpPanel = (...args) => canApplyFvpPanel(styleHost, ...args);
styleHost.canApplyRectPanel = (...args) => canApplyRectPanel(styleHost, ...args);
styleHost.candlesForCoords = (...args) => candlesForCoords(styleHost, ...args);
styleHost.captureCurrentStyleSnapshot = (...args) => captureCurrentStyleSnapshot(styleHost, ...args);
styleHost.closeFibColorMenu = (...args) => closeFibColorMenu(styleHost, ...args);
styleHost.commitChannelPanelToShape = (...args) => commitChannelPanelToShape(styleHost, ...args);
styleHost.commitFibPanelToShape = (...args) => commitFibPanelToShape(styleHost, ...args);
styleHost.composeSettingsHtml = (...args) => composeSettingsHtml(styleHost, ...args);
styleHost.ensureChannelSettingsPanel = (...args) => ensureChannelSettingsPanel(styleHost, ...args);
styleHost.ensureChromePortal = (...args) => ensureChromePortal(styleHost, ...args);
styleHost.ensureCoordSettingsPanel = (...args) => ensureCoordSettingsPanel(styleHost, ...args);
styleHost.ensureElliottSettingsPanel = (...args) => ensureElliottSettingsPanel(styleHost, ...args);
styleHost.ensureFibColorMenuPortal = (...args) => ensureFibColorMenuPortal(styleHost, ...args);
styleHost.ensureFibSettingsPanel = (...args) => ensureFibSettingsPanel(styleHost, ...args);
styleHost.ensureFvpSettingsPanel = (...args) => ensureFvpSettingsPanel(styleHost, ...args);
styleHost.ensureRectSettingsPanel = (...args) => ensureRectSettingsPanel(styleHost, ...args);
styleHost.fibDefaultsVersionFor = (...args) => fibDefaultsVersionFor(styleHost, ...args);
styleHost.fillChannelSettingsPanel = (...args) => fillChannelSettingsPanel(styleHost, ...args);
styleHost.fillElliottSettingsFromContext = (...args) => fillElliottSettingsFromContext(styleHost, ...args);
styleHost.fillFibSettingsPanel = (...args) => fillFibSettingsPanel(styleHost, ...args);
styleHost.fillFvpSettingsFromContext = (...args) => fillFvpSettingsFromContext(styleHost, ...args);
styleHost.fillRectSettingsPanel = (...args) => fillRectSettingsPanel(styleHost, ...args);
styleHost.fillStyleUI = (...args) => fillStyleUI(styleHost, ...args);
styleHost.flushFibPanelForType = (...args) => flushFibPanelForType(styleHost, ...args);
styleHost.getChannelEditShape = (...args) => getChannelEditShape(styleHost, ...args);
styleHost.getCoordEditShape = (...args) => getCoordEditShape(styleHost, ...args);
styleHost.getElliottEditShape = (...args) => getElliottEditShape(styleHost, ...args);
styleHost.getElliottEditType = (...args) => getElliottEditType(styleHost, ...args);
styleHost.getFibEditShape = (...args) => getFibEditShape(styleHost, ...args);
styleHost.getFvpEditShape = (...args) => getFvpEditShape(styleHost, ...args);
styleHost.getPositionEntryVolumeUsd = (...args) => getPositionEntryVolumeUsd(styleHost, ...args);
styleHost.getRectEditShape = (...args) => getRectEditShape(styleHost, ...args);
styleHost.getStyleTargetType = (...args) => getStyleTargetType(styleHost, ...args);
styleHost.isChannelContext = (...args) => isChannelContext(styleHost, ...args);
styleHost.isChannelSettingsOpen = (...args) => isChannelSettingsOpen(styleHost, ...args);
styleHost.isCoordContext = (...args) => isCoordContext(styleHost, ...args);
styleHost.isCoordSettingsOpen = (...args) => isCoordSettingsOpen(styleHost, ...args);
styleHost.isElliottContext = (...args) => isElliottContext(styleHost, ...args);
styleHost.isElliottSettingsOpen = (...args) => isElliottSettingsOpen(styleHost, ...args);
styleHost.isEnterKey = (...args) => isEnterKey(styleHost, ...args);
styleHost.isFibContext = (...args) => isFibContext(styleHost, ...args);
styleHost.isFibSettingsOpen = (...args) => isFibSettingsOpen(styleHost, ...args);
styleHost.isFvpContext = (...args) => isFvpContext(styleHost, ...args);
styleHost.isFvpSettingsOpen = (...args) => isFvpSettingsOpen(styleHost, ...args);
styleHost.isPositionApplyEnterHotkey = (...args) => isPositionApplyEnterHotkey(styleHost, ...args);
styleHost.isPositionRiskInputFocused = (...args) => isPositionRiskInputFocused(styleHost, ...args);
styleHost.isRectContext = (...args) => isRectContext(styleHost, ...args);
styleHost.isRectSettingsOpen = (...args) => isRectSettingsOpen(styleHost, ...args);
styleHost.isStyleBarContextActive = (...args) => isStyleBarContextActive(styleHost, ...args);
styleHost.isTradeVolumeUiActive = (...args) => isTradeVolumeUiActive(styleHost, ...args);
styleHost.isUnrelatedFormFieldFocused = (...args) => isUnrelatedFormFieldFocused(styleHost, ...args);
styleHost.migrateActiveFibDefaults = (...args) => migrateActiveFibDefaults(styleHost, ...args);
styleHost.onPositionApplyEnterHotkey = (...args) => onPositionApplyEnterHotkey(styleHost, ...args);
styleHost.openChannelColorMenu = (...args) => openChannelColorMenu(styleHost, ...args);
styleHost.openElliottChannelColorMenu = (...args) => openElliottChannelColorMenu(styleHost, ...args);
styleHost.openFibColorMenu = (...args) => openFibColorMenu(styleHost, ...args);
styleHost.openRectColorMenu = (...args) => openRectColorMenu(styleHost, ...args);
styleHost.persistCoordChange = (...args) => persistCoordChange(styleHost, ...args);
styleHost.persistStyleSnapshotToTarget = (...args) => persistStyleSnapshotToTarget(styleHost, ...args);
styleHost.pinCoordSettingsShape = (...args) => pinCoordSettingsShape(styleHost, ...args);
styleHost.portalDrawChrome = (...args) => portalDrawChrome(styleHost, ...args);
styleHost.readChannelPanelFromDOM = (...args) => readChannelPanelFromDOM(styleHost, ...args);
styleHost.readFibDefaultsForStyle = (...args) => readFibDefaultsForStyle(styleHost, ...args);
styleHost.readFibPanelFromDOM = (...args) => readFibPanelFromDOM(styleHost, ...args);
styleHost.readRectPanelFromDOM = (...args) => readRectPanelFromDOM(styleHost, ...args);
styleHost.readStyleFromUI = (...args) => readStyleFromUI(styleHost, ...args);
styleHost.rememberFibSettingsTarget = (...args) => rememberFibSettingsTarget(styleHost, ...args);
styleHost.resetSettingsPanelListeners = (...args) => resetSettingsPanelListeners(styleHost, ...args);
styleHost.resolveFibStyleTarget = (...args) => resolveFibStyleTarget(styleHost, ...args);
styleHost.resolvePositionRiskTarget = (...args) => resolvePositionRiskTarget(styleHost, ...args);
styleHost.resolveTradeSymbol = (...args) => resolveTradeSymbol(styleHost, ...args);
styleHost.scheduleChannelApplyDebounced = (...args) => scheduleChannelApplyDebounced(styleHost, ...args);
styleHost.scheduleChannelApplyImmediate = (...args) => scheduleChannelApplyImmediate(styleHost, ...args);
styleHost.scheduleFibApplyDebounced = (...args) => scheduleFibApplyDebounced(styleHost, ...args);
styleHost.scheduleFibApplyImmediate = (...args) => scheduleFibApplyImmediate(styleHost, ...args);
styleHost.setActiveTextSize = (...args) => setActiveTextSize(styleHost, ...args);
styleHost.setActiveWidth = (...args) => setActiveWidth(styleHost, ...args);
styleHost.settingsOpenMatchesType = (...args) => settingsOpenMatchesType(styleHost, ...args);
styleHost.settingsPopoverHasPanel = (...args) => settingsPopoverHasPanel(styleHost, ...args);
styleHost.styleCtx = (...args) => styleCtx(styleHost, ...args);
styleHost.submitPositionVolumeApply = (...args) => submitPositionVolumeApply(styleHost, ...args);
styleHost.submitPositionVolumeApplyWithStops = (...args) => submitPositionVolumeApplyWithStops(styleHost, ...args);
styleHost.syncCoordSettingsIfIdle = (...args) => syncCoordSettingsIfIdle(styleHost, ...args);
styleHost.syncDrawChromeLayout = (...args) => syncDrawChromeLayout(styleHost, ...args);
styleHost.syncPositionApplyStopsArmed = (...args) => syncPositionApplyStopsArmed(styleHost, ...args);
styleHost.tfForCoords = (...args) => tfForCoords(styleHost, ...args);
styleHost.typeShowsSettingsBtn = (...args) => typeShowsSettingsBtn(styleHost, ...args);
styleHost.updateColorStripe = (...args) => updateColorStripe(styleHost, ...args);
styleHost.updateStyleBar = (...args) => updateStyleBar(styleHost, ...args);
styleHost.validatePositionDrawingStops = (...args) => validatePositionDrawingStops(styleHost, ...args);
Object.defineProperty(styleHost, "CHANNEL_DEFAULT_COLOR", {enumerable:true, configurable:true, get(){ return CHANNEL_DEFAULT_COLOR; }});
Object.defineProperty(styleHost, "CHANNEL_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return CHANNEL_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "ELLIOTT_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return ELLIOTT_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "FIB_EXT_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return FIB_EXT_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "FIB_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return FIB_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "FVP_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return FVP_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "RECT_DEFAULT_FILL_OPACITY", {enumerable:true, configurable:true, get(){ return RECT_DEFAULT_FILL_OPACITY; }});
Object.defineProperty(styleHost, "RECT_TOOL_DEFAULTS_VERSION", {enumerable:true, configurable:true, get(){ return RECT_TOOL_DEFAULTS_VERSION; }});
Object.defineProperty(styleHost, "STROKE", {enumerable:true, configurable:true, get(){ return STROKE; }});
Object.defineProperty(styleHost, "TEXT_DEFAULT_SIZE", {enumerable:true, configurable:true, get(){ return TEXT_DEFAULT_SIZE; }});
Object.defineProperty(styleHost, "applyPositionVolumeFromDrawing", {enumerable:true, configurable:true, get(){ return applyPositionVolumeFromDrawing; }});
Object.defineProperty(styleHost, "applyStyleSnapshotToShape", {enumerable:true, configurable:true, get(){ return applyStyleSnapshotToShape; }});
Object.defineProperty(styleHost, "baseDefaultStyle", {enumerable:true, configurable:true, get(){ return baseDefaultStyle; }});
Object.defineProperty(styleHost, "bindChannelSettingsPanel", {enumerable:true, configurable:true, get(){ return bindChannelSettingsPanel; }});
Object.defineProperty(styleHost, "bindCoordSettingsPanel", {enumerable:true, configurable:true, get(){ return bindCoordSettingsPanel; }});
Object.defineProperty(styleHost, "bindDrawSettingsTabs", {enumerable:true, configurable:true, get(){ return bindDrawSettingsTabs; }});
Object.defineProperty(styleHost, "bindElliottSettingsPanel", {enumerable:true, configurable:true, get(){ return bindElliottSettingsPanel; }});
Object.defineProperty(styleHost, "bindFibSettingsPanel", {enumerable:true, configurable:true, get(){ return bindFibSettingsPanel; }});
Object.defineProperty(styleHost, "bindFvpSettingsPanel", {enumerable:true, configurable:true, get(){ return bindFvpSettingsPanel; }});
Object.defineProperty(styleHost, "bindRectSettingsPanel", {enumerable:true, configurable:true, get(){ return bindRectSettingsPanel; }});
Object.defineProperty(styleHost, "buildFactoryDefaultSnapshot", {enumerable:true, configurable:true, get(){ return buildFactoryDefaultSnapshot; }});
Object.defineProperty(styleHost, "calcPositionVolumeUsd", {enumerable:true, configurable:true, get(){ return calcPositionVolumeUsd; }});
Object.defineProperty(styleHost, "channelSettingsHtml", {enumerable:true, configurable:true, get(){ return channelSettingsHtml; }});
Object.defineProperty(styleHost, "clampTextFontSize", {enumerable:true, configurable:true, get(){ return clampTextFontSize; }});
Object.defineProperty(styleHost, "clearDrawingStopsPending", {enumerable:true, configurable:true, get(){ return clearDrawingStopsPending; }});
Object.defineProperty(styleHost, "closePopovers", {enumerable:true, configurable:true, get(){ return closePopovers; }});
Object.defineProperty(styleHost, "collectTemplateApplyTargets", {enumerable:true, configurable:true, get(){ return collectTemplateApplyTargets; }});
Object.defineProperty(styleHost, "colorBtn", {enumerable:true, configurable:true, get(){ return colorBtn; }});
Object.defineProperty(styleHost, "colorPopover", {enumerable:true, configurable:true, get(){ return colorPopover; }});
Object.defineProperty(styleHost, "colorStripe", {enumerable:true, configurable:true, get(){ return colorStripe; }});
Object.defineProperty(styleHost, "coordSettingsHtml", {enumerable:true, configurable:true, get(){ return coordSettingsHtml; }});
Object.defineProperty(styleHost, "copyFvpStyleToShape", {enumerable:true, configurable:true, get(){ return copyFvpStyleToShape; }});
Object.defineProperty(styleHost, "createElliottToolDefaults", {enumerable:true, configurable:true, get(){ return createElliottToolDefaults; }});
Object.defineProperty(styleHost, "createFvpToolDefaults", {enumerable:true, configurable:true, get(){ return createFvpToolDefaults; }});
Object.defineProperty(styleHost, "deleteOneBtn", {enumerable:true, configurable:true, get(){ return deleteOneBtn; }});
Object.defineProperty(styleHost, "deleteSelected", {enumerable:true, configurable:true, get(){ return deleteSelected; }});
Object.defineProperty(styleHost, "drawSettingsTabsHtml", {enumerable:true, configurable:true, get(){ return drawSettingsTabsHtml; }});
Object.defineProperty(styleHost, "elliottSettingsHtml", {enumerable:true, configurable:true, get(){ return elliottSettingsHtml; }});
Object.defineProperty(styleHost, "ensureChannelLevelsVisible", {enumerable:true, configurable:true, get(){ return ensureChannelLevelsVisible; }});
Object.defineProperty(styleHost, "ensureFibLevelsVisible", {enumerable:true, configurable:true, get(){ return ensureFibLevelsVisible; }});
Object.defineProperty(styleHost, "extractStyleSnapshot", {enumerable:true, configurable:true, get(){ return extractStyleSnapshot; }});
Object.defineProperty(styleHost, "fibSettingsHtml", {enumerable:true, configurable:true, get(){ return fibSettingsHtml; }});
Object.defineProperty(styleHost, "fillChannelSettingsPanelDom", {enumerable:true, configurable:true, get(){ return fillChannelSettingsPanelDom; }});
Object.defineProperty(styleHost, "fillCoordSettingsPanel", {enumerable:true, configurable:true, get(){ return fillCoordSettingsPanel; }});
Object.defineProperty(styleHost, "fillElliottSettingsPanelDom", {enumerable:true, configurable:true, get(){ return fillElliottSettingsPanelDom; }});
Object.defineProperty(styleHost, "fillFibSettingsPanelDom", {enumerable:true, configurable:true, get(){ return fillFibSettingsPanelDom; }});
Object.defineProperty(styleHost, "fillFvpSettingsPanel", {enumerable:true, configurable:true, get(){ return fillFvpSettingsPanel; }});
Object.defineProperty(styleHost, "fillRectSettingsPanelDom", {enumerable:true, configurable:true, get(){ return fillRectSettingsPanelDom; }});
Object.defineProperty(styleHost, "fvpSettingsHtml", {enumerable:true, configurable:true, get(){ return fvpSettingsHtml; }});
Object.defineProperty(styleHost, "getAlive", {enumerable:true, configurable:true, get(){ return getAlive; }});
Object.defineProperty(styleHost, "getCandles", {enumerable:true, configurable:true, get(){ return getCandles; }});
Object.defineProperty(styleHost, "getDesktopEdit", {enumerable:true, configurable:true, get(){ return getDesktopEdit; }});
Object.defineProperty(styleHost, "getDrawings", {enumerable:true, configurable:true, get(){ return getDrawings; }});
Object.defineProperty(styleHost, "getFibRows", {enumerable:true, configurable:true, get(){ return getFibRows; }});
Object.defineProperty(styleHost, "getPlacement", {enumerable:true, configurable:true, get(){ return getPlacement; }});
Object.defineProperty(styleHost, "getSelected", {enumerable:true, configurable:true, get(){ return getSelected; }});
Object.defineProperty(styleHost, "getSelectedId", {enumerable:true, configurable:true, get(){ return getSelectedId; }});
Object.defineProperty(styleHost, "getSelectedIds", {enumerable:true, configurable:true, get(){ return getSelectedIds; }});
Object.defineProperty(styleHost, "getStyleDelegate", {enumerable:true, configurable:true, get(){ return getStyleDelegate; }});
Object.defineProperty(styleHost, "getSymbol", {enumerable:true, configurable:true, get(){ return getSymbol; }});
Object.defineProperty(styleHost, "getTf", {enumerable:true, configurable:true, get(){ return getTf; }});
Object.defineProperty(styleHost, "getTool", {enumerable:true, configurable:true, get(){ return getTool; }});
Object.defineProperty(styleHost, "getToolDefaults", {enumerable:true, configurable:true, get(){ return getToolDefaults; }});
Object.defineProperty(styleHost, "hasCoordSettings", {enumerable:true, configurable:true, get(){ return hasCoordSettings; }});
Object.defineProperty(styleHost, "hasDrawingStopsPending", {enumerable:true, configurable:true, get(){ return hasDrawingStopsPending; }});
Object.defineProperty(styleHost, "isActive", {enumerable:true, configurable:true, get(){ return isActive; }});
Object.defineProperty(styleHost, "isCoarseTouchViewport", {enumerable:true, configurable:true, get(){ return isCoarseTouchViewport; }});
Object.defineProperty(styleHost, "isCoordInputFocused", {enumerable:true, configurable:true, get(){ return isCoordInputFocused; }});
Object.defineProperty(styleHost, "isElliottType", {enumerable:true, configurable:true, get(){ return isElliottType; }});
Object.defineProperty(styleHost, "isFibExtType", {enumerable:true, configurable:true, get(){ return isFibExtType; }});
Object.defineProperty(styleHost, "isFibType", {enumerable:true, configurable:true, get(){ return isFibType; }});
Object.defineProperty(styleHost, "isFvpType", {enumerable:true, configurable:true, get(){ return isFvpType; }});
Object.defineProperty(styleHost, "isPattern12Draw", {enumerable:true, configurable:true, get(){ return isPattern12Draw; }});
Object.defineProperty(styleHost, "isPositionType", {enumerable:true, configurable:true, get(){ return isPositionType; }});
Object.defineProperty(styleHost, "isTemplateEligibleType", {enumerable:true, configurable:true, get(){ return isTemplateEligibleType; }});
Object.defineProperty(styleHost, "isTextTool", {enumerable:true, configurable:true, get(){ return isTextTool; }});
Object.defineProperty(styleHost, "listTemplatesForType", {enumerable:true, configurable:true, get(){ return listTemplatesForType; }});
Object.defineProperty(styleHost, "loadUserPrefs", {enumerable:true, configurable:true, get(){ return loadUserPrefs; }});
Object.defineProperty(styleHost, "lockBtn", {enumerable:true, configurable:true, get(){ return lockBtn; }});
Object.defineProperty(styleHost, "mergeFibLevelsAfterGlobalChange", {enumerable:true, configurable:true, get(){ return mergeFibLevelsAfterGlobalChange; }});
Object.defineProperty(styleHost, "mergeStyleSnapshot", {enumerable:true, configurable:true, get(){ return mergeStyleSnapshot; }});
Object.defineProperty(styleHost, "migrateElliottToolDefaults", {enumerable:true, configurable:true, get(){ return migrateElliottToolDefaults; }});
Object.defineProperty(styleHost, "migrateFibExtToolDefaults", {enumerable:true, configurable:true, get(){ return migrateFibExtToolDefaults; }});
Object.defineProperty(styleHost, "migrateFibToolDefaults", {enumerable:true, configurable:true, get(){ return migrateFibToolDefaults; }});
Object.defineProperty(styleHost, "mountChannelLevelRows", {enumerable:true, configurable:true, get(){ return mountChannelLevelRows; }});
Object.defineProperty(styleHost, "mountFibLevelRows", {enumerable:true, configurable:true, get(){ return mountFibLevelRows; }});
Object.defineProperty(styleHost, "mountTvColorPicker", {enumerable:true, configurable:true, get(){ return mountTvColorPicker; }});
Object.defineProperty(styleHost, "normalizePattern12TpFlags", {enumerable:true, configurable:true, get(){ return normalizePattern12TpFlags; }});
Object.defineProperty(styleHost, "normalizePattern12TpLevels", {enumerable:true, configurable:true, get(){ return normalizePattern12TpLevels; }});
Object.defineProperty(styleHost, "parseDrawColor", {enumerable:true, configurable:true, get(){ return parseDrawColor; }});
Object.defineProperty(styleHost, "parseMoneyInput", {enumerable:true, configurable:true, get(){ return parseMoneyInput; }});
Object.defineProperty(styleHost, "positionEntryPrice", {enumerable:true, configurable:true, get(){ return positionEntryPrice; }});
Object.defineProperty(styleHost, "positionPopover", {enumerable:true, configurable:true, get(){ return positionPopover; }});
Object.defineProperty(styleHost, "positionRiskInput", {enumerable:true, configurable:true, get(){ return positionRiskInput; }});
Object.defineProperty(styleHost, "positionRiskWrap", {enumerable:true, configurable:true, get(){ return positionRiskWrap; }});
Object.defineProperty(styleHost, "readChannelSettingsPanel", {enumerable:true, configurable:true, get(){ return readChannelSettingsPanel; }});
Object.defineProperty(styleHost, "readElliottSettingsPanel", {enumerable:true, configurable:true, get(){ return readElliottSettingsPanel; }});
Object.defineProperty(styleHost, "readFibSettingsPanel", {enumerable:true, configurable:true, get(){ return readFibSettingsPanel; }});
Object.defineProperty(styleHost, "readFvpSettingsPanel", {enumerable:true, configurable:true, get(){ return readFvpSettingsPanel; }});
Object.defineProperty(styleHost, "readRectSettingsPanel", {enumerable:true, configurable:true, get(){ return readRectSettingsPanel; }});
Object.defineProperty(styleHost, "rectSettingsHtml", {enumerable:true, configurable:true, get(){ return rectSettingsHtml; }});
Object.defineProperty(styleHost, "redraw", {enumerable:true, configurable:true, get(){ return redraw; }});
Object.defineProperty(styleHost, "resolveFibTrendLineColor", {enumerable:true, configurable:true, get(){ return resolveFibTrendLineColor; }});
Object.defineProperty(styleHost, "saveDrawings", {enumerable:true, configurable:true, get(){ return saveDrawings; }});
Object.defineProperty(styleHost, "saveGlobalStyle", {enumerable:true, configurable:true, get(){ return saveGlobalStyle; }});
Object.defineProperty(styleHost, "saveToolDefaults", {enumerable:true, configurable:true, get(){ return saveToolDefaults; }});
Object.defineProperty(styleHost, "saveUserPrefs", {enumerable:true, configurable:true, get(){ return saveUserPrefs; }});
Object.defineProperty(styleHost, "setFibLevelColorButton", {enumerable:true, configurable:true, get(){ return setFibLevelColorButton; }});
Object.defineProperty(styleHost, "settingsBtn", {enumerable:true, configurable:true, get(){ return settingsBtn; }});
Object.defineProperty(styleHost, "settingsPopover", {enumerable:true, configurable:true, get(){ return settingsPopover; }});
Object.defineProperty(styleHost, "stashDrawingStopsFromDrawing", {enumerable:true, configurable:true, get(){ return stashDrawingStopsFromDrawing; }});
Object.defineProperty(styleHost, "styleBar", {enumerable:true, configurable:true, get(){ return styleBar; }});
Object.defineProperty(styleHost, "syncChartTouchPan", {enumerable:true, configurable:true, get(){ return syncChartTouchPan; }});
Object.defineProperty(styleHost, "syncElliottSettingsColor", {enumerable:true, configurable:true, get(){ return syncElliottSettingsColor; }});
Object.defineProperty(styleHost, "templateBtn", {enumerable:true, configurable:true, get(){ return templateBtn; }});
Object.defineProperty(styleHost, "templateMenu", {enumerable:true, configurable:true, get(){ return templateMenu; }});
Object.defineProperty(styleHost, "textSizeBtn", {enumerable:true, configurable:true, get(){ return textSizeBtn; }});
Object.defineProperty(styleHost, "textSizeLabel", {enumerable:true, configurable:true, get(){ return textSizeLabel; }});
Object.defineProperty(styleHost, "textSizePopover", {enumerable:true, configurable:true, get(){ return textSizePopover; }});
Object.defineProperty(styleHost, "touchShapeRevisionFn", {enumerable:true, configurable:true, get(){ return touchShapeRevisionFn; }});
Object.defineProperty(styleHost, "widthBtn", {enumerable:true, configurable:true, get(){ return widthBtn; }});
Object.defineProperty(styleHost, "widthLabel", {enumerable:true, configurable:true, get(){ return widthLabel; }});
Object.defineProperty(styleHost, "widthPopover", {enumerable:true, configurable:true, get(){ return widthPopover; }});
Object.defineProperty(styleHost, "widthPreview", {enumerable:true, configurable:true, get(){ return widthPreview; }});
Object.defineProperty(styleHost, "wrapEl", {enumerable:true, configurable:true, get(){ return wrapEl; }});

const touchShapeRevisionFn =
touchShapeRevisionDep ||
touchShapeRevision;

styleHost.fibPanelBuilt = false;
styleHost.fibPanelCoordType = "fib";
styleHost.fibPanelSyncing = false;
styleHost.fibApplyTimer = null;
styleHost.fibSettingsShapeId = null;
styleHost.fibColorMenuPortal = null;
styleHost.fibColorMenuAnchor = null;
styleHost.rectPanelBuilt = false;
styleHost.rectPanelSyncing = false;
styleHost.rectSettingsShapeId = null;
styleHost.fvpPanelBuilt = false;
styleHost.fvpPanelSyncing = false;
styleHost.fvpSettingsShapeId = null;
styleHost.channelPanelBuilt = false;
styleHost.channelPanelSyncing = false;
styleHost.channelApplyTimer = null;
styleHost.channelSettingsShapeId = null;
styleHost.elliottPanelBuilt = false;
styleHost.elliottPanelSyncing = false;
styleHost.elliottSettingsShapeId = null;
styleHost.coordsOnlyPanelBuilt = false;
styleHost.coordPanelSyncing = false;
styleHost.coordSettingsShapeId = null;
styleHost.coordSettingsType = null;
styleHost.settingsPanelAbort = null;
styleHost.activeColor = STROKE;
styleHost.chromePortal = null;
styleHost.barOffset = { x: 8, y: 8 };
let chromeLayoutObserver = null;
styleHost.positionRiskEditing =
false;
styleHost.positionRiskShapeId =
null;
styleHost.positionApplyBtn =
null;
styleHost.positionApplyStopsBtn =
null;
styleHost.templateSaveModal =
null;
let templateNameInput =
null;










































































setFibPanelCommitHook(()=>{

if(
isElliottSettingsOpen(styleHost)
){
applyElliottSettingsFromPanel(styleHost);
return;
}

if(
isRectSettingsOpen(styleHost)
){
applyRectSettingsFromPanel(styleHost);
return;
}

if(
isFvpSettingsOpen(styleHost)
){
applyFvpSettingsFromPanel(styleHost);
return;
}

rememberFibSettingsTarget(styleHost);
commitFibPanelToShape(styleHost);

});
































































function refreshTemplateMenu(){

if(
!templateMenu
){
return;
}

const type =
getStyleTargetType(styleHost);
const saved =
listTemplatesForType(
type
);

templateMenu.innerHTML =
`
<button type="button" class="draw-template-menu-item" data-action="save" role="menuitem">Save Template</button>
<button type="button" class="draw-template-menu-item" data-action="apply-default" role="menuitem">Apply Default</button>
${
saved.length
? `<div class="draw-template-menu-sep" role="separator"></div>${saved.map((item,idx)=>`
<div class="draw-template-menu-row" role="none">
<button type="button" class="draw-template-menu-item draw-template-menu-item--saved" data-action="apply-template" data-template-idx="${idx}" role="menuitem">${escapeTemplateMenuName(item.name)}</button>
${
item.builtin
? ""
: `<button type="button" class="draw-template-menu-delete" data-action="delete-template" data-template-idx="${idx}" title="Удалить" aria-label="Удалить">×</button>`
}
</div>`).join("")}`
: ""
}
`;

}

function escapeTemplateMenuName(
name
){

return String(
name || ""
).replace(
/&/g,
"&amp;"
).replace(
/</g,
"&lt;"
).replace(
/>/g,
"&gt;"
).replace(
/"/g,
"&quot;"
);

}

function closeTemplateMenu(){

closeChromeSurface(
templateMenu
);

templateBtn?.setAttribute(
"aria-expanded",
"false"
);

}

function openTemplateMenu(){

if(
!templateMenu ||
!styleBar
){
return;
}

refreshTemplateMenu();
closePopovers({
keepTemplateMenu: true
});

positionPopover(
templateMenu,
40
);
openChromeSurface(
templateMenu
);
templateBtn?.setAttribute(
"aria-expanded",
"true"
);

}

function ensureTemplateSaveModal(){

if(
styleHost.templateSaveModal
){
return styleHost.templateSaveModal;
}

const root =
document.createElement(
"div"
);

root.className =
"draw-template-save-modal hidden";
root.innerHTML =
`
<div class="draw-template-save-backdrop" data-action="close"></div>
<div class="draw-template-save-dialog" role="dialog" aria-modal="true" aria-labelledby="draw-template-save-title">
<button type="button" class="draw-template-save-close" data-action="close" aria-label="Закрыть">×</button>
<h2 class="draw-template-save-title" id="draw-template-save-title">Save drawing template</h2>
<label class="draw-template-save-label" for="draw-template-save-input">Template name</label>
<div class="draw-template-save-field">
<input type="text" class="draw-template-save-input" id="draw-template-save-input" autocomplete="off" spellcheck="false" placeholder=""/>
<button type="button" class="draw-template-save-toggle" data-action="toggle-list" aria-label="Показать сохранённые шаблоны" aria-expanded="false">▾</button>
</div>
<ul class="draw-template-save-list hidden" role="listbox"></ul>
<button type="button" class="draw-template-save-submit" data-action="save">Save</button>
</div>
`;

document.body.appendChild(
root
);
styleHost.templateSaveModal = root;
root.addEventListener(
"keydown",
e=>{
e.stopPropagation();
}
);
templateNameInput =
root.querySelector(
".draw-template-save-input"
);

root.addEventListener(
"click",
e=>{

const action =
e.target.closest(
"[data-action]"
)?.dataset.action;

if(
action ===
"close"
){
closeTemplateSaveModal();
return;
}

if(
action ===
"toggle-list"
){
toggleTemplateSaveList();
return;
}

if(
action ===
"save"
){
submitTemplateSave();
}

}
);

root.querySelector(
".draw-template-save-list"
)?.addEventListener(
"click",
e=>{

const item =
e.target.closest(
"[data-template-idx]"
);

if(
!item ||
!templateNameInput
){
return;
}

const type =
getStyleTargetType(styleHost);
const saved =
listTemplatesForType(
type
);
const entry =
saved[
Number(
item.dataset.templateIdx
)
];

templateNameInput.value =
entry?.name ||
"";
closeTemplateSaveList();
submitTemplateSave();

}
);

templateNameInput?.addEventListener(
"keydown",
e=>{

if(
e.key ===
"Enter"
){
e.preventDefault();
submitTemplateSave();
}

if(
e.key ===
"Escape"
){
e.preventDefault();
closeTemplateSaveModal();
}

}
);

root.addEventListener(
"keydown",
e=>{

if(
styleHost.templateSaveModal?.classList.contains(
"hidden"
)
){
return;
}

if(
e.key !==
"Enter" &&
e.code !==
"Enter" &&
e.code !==
"NumpadEnter"
){
return;
}

if(
e.target.closest(
".draw-template-save-list"
)
){
return;
}

e.preventDefault();
submitTemplateSave();

},
true
);

return root;

}

function refreshTemplateSaveList(){

const listEl =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-list"
);

if(
!listEl
){
return;
}

const type =
getStyleTargetType(styleHost);
const saved =
listTemplatesForType(
type
);

listEl.innerHTML =
saved.length
? saved.map((item,idx)=>`
<li><button type="button" class="draw-template-save-list-item" data-template-idx="${idx}" role="option">${escapeTemplateMenuName(item.name)}</button></li>`).join("")
: `<li class="draw-template-save-list-empty">Нет сохранённых шаблонов</li>`;

}

function openTemplateSaveList(){

const listEl =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-list"
);
const toggle =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-toggle"
);

refreshTemplateSaveList();
listEl?.classList.remove(
"hidden"
);
toggle?.setAttribute(
"aria-expanded",
"true"
);
toggle &&
(toggle.textContent = "▴");

}

function closeTemplateSaveList(){

const listEl =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-list"
);
const toggle =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-toggle"
);

listEl?.classList.add(
"hidden"
);
toggle?.setAttribute(
"aria-expanded",
"false"
);
toggle &&
(toggle.textContent = "▾");

}

function toggleTemplateSaveList(){

const listEl =
styleHost.templateSaveModal?.querySelector(
".draw-template-save-list"
);

if(
listEl?.classList.contains(
"hidden"
)
){
openTemplateSaveList();
}else{
closeTemplateSaveList();
}

}

function openTemplateSaveModal(){

const type =
getStyleTargetType(styleHost);

if(
!isTemplateEligibleType(
type
)
){
return;
}

closeTemplateMenu();
closePopovers();

const modal =
ensureTemplateSaveModal();
portalDrawChrome(styleHost);

refreshTemplateSaveList();
closeTemplateSaveList();

if(
templateNameInput
){
templateNameInput.value = "";
}

modal.classList.remove(
"hidden"
);
openChromeSurface(
modal
);

requestAnimationFrame(()=>{
templateNameInput?.focus();
});

}

function closeTemplateSaveModal(){

closeChromeSurface(
styleHost.templateSaveModal
);
closeTemplateSaveList();

}

function submitTemplateSave(){

const type =
getStyleTargetType(styleHost);
const name =
templateNameInput?.value ||
"";

if(
!isTemplateEligibleType(
type
) ||
!String(
name
).trim()
){
templateNameInput?.focus();
return;
}

const snapshot =
captureCurrentStyleSnapshot(styleHost);

if(
!snapshot
){
return;
}

saveNamedTemplate(
type,
name,
snapshot
);
refreshTemplateMenu();
closeTemplateSaveModal();

}

function initTemplateUi(){

templateBtn?.addEventListener(
"click",
e=>{

e.stopPropagation();

const type =
getStyleTargetType(styleHost);

if(
!isTemplateEligibleType(
type
)
){
return;
}

const open =
templateMenu?.classList.contains(
"hidden"
);

closePopovers();

if(
open
){
openTemplateMenu();
}else{
closeTemplateMenu();
}

}
);

templateMenu?.addEventListener(
"click",
e=>{

const btn =
e.target.closest(
"[data-action]"
);

if(
!btn
){
return;
}

e.stopPropagation();

const action =
btn.dataset.action;

if(
action ===
"save"
){
closeTemplateMenu();
openTemplateSaveModal();
return;
}

if(
action ===
"apply-default"
){
closeTemplateMenu();
applyDefaultStyleToTarget(styleHost);
return;
}

if(
action ===
"apply-template"
){
closeTemplateMenu();
applyNamedTemplate(styleHost, 
btn.dataset.templateIdx
);
return;
}

if(
action ===
"delete-template"
){
e.preventDefault();
deleteTemplateAtIndex(
getStyleTargetType(styleHost),
btn.dataset.templateIdx
);
refreshTemplateMenu();
}

}
);

templateMenu?.addEventListener(
"mousedown",
e=>{
e.stopPropagation();
}
);

}

function closePopovers(
opts = {}
){

const fibSettingsWasOpen =
isFibSettingsOpen(styleHost);
const fvpSettingsWasOpen =
isFvpSettingsOpen(styleHost);
const channelSettingsWasOpen =
isChannelSettingsOpen(styleHost);

if(
fibSettingsWasOpen
){
commitFibPanelToShape(styleHost);
}

if(
fvpSettingsWasOpen
){
applyFvpSettingsFromPanel(styleHost);
}

if(
channelSettingsWasOpen
){
commitChannelPanelToShape(styleHost);
}

colorPopover?.classList.add("hidden");
widthPopover?.classList.add("hidden");
textSizePopover?.classList.add("hidden");
settingsPopover?.classList.add("hidden");
closeAllFibLineStyleMenus();
closeAllFibLineWidthMenus();
closeFibColorMenu(styleHost);
closeFvpColorMenu();

if(
!opts.keepTemplateMenu
){
closeTemplateMenu();
}

if(fibSettingsWasOpen){
styleHost.fibSettingsShapeId = null;
flushDeferredFibSettingsSync();
}

styleHost.coordSettingsShapeId =
null;

if(
channelSettingsWasOpen
){
styleHost.channelSettingsShapeId = null;

if(
styleHost.channelApplyTimer
){
clearTimeout(
styleHost.channelApplyTimer
);
styleHost.channelApplyTimer =
null;
}

}

}

function positionPopover(popover, offsetY = 40){

if(!popover || !styleBar){
return;
}

const barR =
styleBar.getBoundingClientRect();

popover.style.position = "fixed";
popover.style.left = `${barR.left}px`;
popover.style.top = `${barR.top + offsetY}px`;
popover.style.zIndex = "10051";

}

function initStylePopovers(){

initTemplateUi();

function stopDrawUiKeydownBubble(
el
){

el?.addEventListener(
"keydown",
e=>{
e.stopPropagation();
}
);

}

stopDrawUiKeydownBubble(
colorPopover
);
stopDrawUiKeydownBubble(
widthPopover
);
stopDrawUiKeydownBubble(
textSizePopover
);
stopDrawUiKeydownBubble(
settingsPopover
);

if(colorPopover){
colorPopover.classList.add("tv-color-popover");
}

colorBtn?.addEventListener("click", e=>{

e.stopPropagation();

const open =
colorPopover?.classList.contains("hidden");

closePopovers();

if(open && colorPopover){

mountTvColorPicker(
colorPopover,
{
activeColor: styleHost.activeColor || STROKE,
onChange: color=>{

updateColorStripe(styleHost, color);
applyStyleFromUI(styleHost, "color");

},
onSelect: color=>{

updateColorStripe(styleHost, color);
applyStyleFromUI(styleHost, "color");
colorPopover.classList.add("hidden");

}
}
);

positionPopover(colorPopover, 40);
openChromeSurface(
colorPopover
);
}

});

widthBtn?.addEventListener("click", e=>{

e.stopPropagation();

const open =
widthPopover?.classList.contains("hidden");

closePopovers();

if(open){
positionPopover(widthPopover, 40);
openChromeSurface(
widthPopover
);
}

});

function ensureTextSizeOptions(){

if(
!textSizePopover ||
textSizePopover.querySelector(
".text-size-option"
)
){
return;
}

TEXT_SIZE_OPTIONS.forEach(
size=>{

const btn =
document.createElement(
"button"
);

btn.type =
"button";
btn.className =
"text-size-option";
btn.dataset.size =
String(
size
);
btn.textContent =
String(
size
);
textSizePopover.appendChild(
btn
);

}
);

}

ensureTextSizeOptions();

textSizeBtn?.addEventListener("click", e=>{

e.stopPropagation();

const open =
textSizePopover?.classList.contains("hidden");

closePopovers();

if(
open &&
textSizePopover
){
positionPopover(textSizePopover, 40);
textSizePopover.classList.remove("hidden");
openChromeSurface(
textSizePopover
);
}

});

textSizePopover?.querySelectorAll(".text-size-option").forEach(btn=>{

btn.addEventListener("click", e=>{

e.stopPropagation();
setActiveTextSize(styleHost, 
Number(
btn.dataset.size
)
);
applyStyleFromUI(styleHost, "fontSize");
textSizePopover.classList.add("hidden");

});

});

widthPopover?.querySelectorAll(".width-option").forEach(btn=>{

btn.addEventListener("click", e=>{

e.stopPropagation();
setActiveWidth(styleHost, Number(btn.dataset.width));
applyStyleFromUI(styleHost, "width");
widthPopover?.classList.add("hidden");

});

});

settingsBtn?.addEventListener("click", e=>{

e.stopPropagation();

const fibCtx =
isFibContext(styleHost);
const rectCtx =
isRectContext(styleHost);
const fvpCtx =
isFvpContext(styleHost);
const channelCtx =
isChannelContext(styleHost);
const elliottCtx =
isElliottContext(styleHost);
const coordCtx =
isCoordContext(styleHost);

if(
!fibCtx &&
!rectCtx &&
!fvpCtx &&
!channelCtx &&
!elliottCtx &&
!coordCtx
){
return;
}

const open =
settingsPopover?.classList.contains("hidden");

closePopovers();

if(open){

if(
fvpCtx
){

styleHost.fvpSettingsShapeId =
getSelected()?.id ||
null;
fillFvpSettingsFromContext(styleHost);

}else if(
rectCtx
){

styleHost.rectSettingsShapeId =
getSelected()?.id ||
null;
pinCoordSettingsShape(styleHost);

const rectShape =
getRectEditShape(styleHost);

fillRectSettingsPanel(styleHost, 
rectShape ||
baseDefaultStyle(
"rectangle"
)
);

}else if(
channelCtx
){

styleHost.channelSettingsShapeId =
getSelected()?.id ||
null;
pinCoordSettingsShape(styleHost);

const channelShape =
getChannelEditShape(styleHost);

fillChannelSettingsPanel(styleHost, 
channelShape ||
baseDefaultStyle(
"channel"
)
);

}else if(
elliottCtx
){

styleHost.elliottSettingsShapeId =
getSelected()?.id ||
null;
fillElliottSettingsFromContext(styleHost);

}else if(
fibCtx
){

rememberFibSettingsTarget(styleHost);
pinCoordSettingsShape(styleHost);

const fibShape =
getFibEditShape(styleHost);

if(
fibShape
){
fillFibSettingsPanel(styleHost, 
getFibRows(
fibShape
),
fibShape.fibShowTrendLine,
fibShape.color,
fibShape.lineWidth,
fibShape.fibTrendLineColor,
fibShape.fibShowLabels
);
}else{

const style =
baseDefaultStyle(
activeFibType(styleHost)
);

fillFibSettingsPanel(styleHost, 
style.fibLevels,
style.fibShowTrendLine,
style.color,
style.lineWidth,
style.fibTrendLineColor,
style.fibShowLabels
);

}

}else if(
coordCtx
){

pinCoordSettingsShape(styleHost);

const coordShape =
styleCtx(styleHost).getSelected?.() ||
getSelected();

if(
coordShape &&
hasCoordSettings(
coordShape.type
)
){
ensureCoordSettingsPanel(styleHost, 
coordShape.type
);
syncCoordSettingsIfIdle(styleHost);
}

}

positionPopover(settingsPopover, 40);
openChromeSurface(
settingsPopover
);
}

});

deleteOneBtn?.addEventListener("pointerdown", e=>{

if(
e.pointerType === "mouse" &&
e.button !== 0
){
return;
}

if(
!e.isPrimary
){
return;
}

e.preventDefault();
e.stopPropagation();
styleCtx(styleHost).deleteSelected?.();

});

lockBtn?.addEventListener("mousedown", e=>{
e.stopPropagation();
});

lockBtn?.addEventListener("click", e=>{

e.stopPropagation();
e.preventDefault();

const {
getSelected: selectedForLock,
getSelectedIds: selectedIdsForLock,
getDrawings: drawingsForLock
} =
styleCtx(styleHost);

const lockIdList =
selectedIdsForLock?.() ||
[];
const targets =
[];

if(
lockIdList.length &&
drawingsForLock
){

for(
const id of lockIdList
){

const shape =
drawingsForLock().find(
d=>
d.id ===
id
);

if(
shape
){
targets.push(
shape
);
}

}

}

if(
!targets.length
){

const sel =
selectedForLock?.() ||
getSelected();

if(
sel
){
targets.push(
sel
);
}

}

if(
!targets.length
){
return;
}

const nextLocked =
!targets.every(
s=>
!!s.locked
);

for(
const shape of targets
){
shape.locked =
nextLocked;
}

styleCtx(styleHost).saveDrawings?.();
updateStyleBar(styleHost);
styleCtx(styleHost).redraw?.();

});

positionRiskInput?.addEventListener(
"mousedown",
e=>{
e.stopPropagation();
}
);

positionRiskInput?.addEventListener(
"focusin",
()=>{

styleHost.positionRiskEditing =
true;

const sel =
getSelected();
const selId =
getSelectedId?.() ??
sel?.id;

if(
sel &&
isPositionType(
sel.type
) &&
selId
){
styleHost.positionRiskShapeId =
selId;
getDesktopEdit?.()?.pinDrawingSelection?.(
selId
);
}

}
);

positionRiskInput?.addEventListener(
"keydown",
e=>{

if(
!isEnterKey(styleHost, 
e
)
){
return;
}

e.preventDefault();
e.stopPropagation();

submitPositionVolumeApply(styleHost);
positionRiskInput?.blur();

}
);

positionRiskInput?.addEventListener(
"focusout",
()=>{

applyPositionRiskUsd(styleHost);
styleHost.positionRiskEditing =
false;
styleHost.positionRiskShapeId =
null;
getDesktopEdit?.()?.releaseDrawingSelectionPin?.();

}
);

positionRiskInput?.addEventListener(
"click",
e=>{
e.stopPropagation();
}
);

positionRiskInput?.addEventListener(
"input",
()=>{
applyPositionRiskUsd(styleHost);
}
);

positionRiskInput?.addEventListener(
"change",
()=>{
applyPositionRiskUsd(styleHost);
}
);

positionRiskWrap?.addEventListener(
"mousedown",
e=>{
e.stopPropagation();
}
);

positionRiskInput?.setAttribute?.(
"enterkeyhint",
"go"
);

positionRiskWrap?.addEventListener(
"submit",
e=>{

e.preventDefault();
e.stopPropagation();

submitPositionVolumeApply(styleHost);
positionRiskInput?.blur();

}
);

if(
positionRiskWrap &&
!styleHost.positionApplyBtn
){
styleHost.positionApplyBtn =
document.createElement("button");
styleHost.positionApplyBtn.type =
"button";
styleHost.positionApplyBtn.className =
"draw-position-risk-apply hidden";
styleHost.positionApplyBtn.textContent =
"Применить";
positionRiskWrap.appendChild(
styleHost.positionApplyBtn
);

styleHost.positionApplyBtn.addEventListener(
"mousedown",
e=>{
e.stopPropagation();
}
);

styleHost.positionApplyBtn.addEventListener(
"click",
e=>{

e.preventDefault();
e.stopPropagation();

submitPositionVolumeApply(styleHost);

}
);
}

if(
positionRiskWrap &&
!styleHost.positionApplyStopsBtn
){
styleHost.positionApplyStopsBtn =
document.createElement("button");
styleHost.positionApplyStopsBtn.type =
"button";
styleHost.positionApplyStopsBtn.className =
"draw-position-risk-apply draw-position-risk-apply--stops hidden";
styleHost.positionApplyStopsBtn.textContent =
"Применить + СЛ и ТП";
styleHost.positionApplyStopsBtn.title =
"Объём + СЛ/ТП с объекта на следующее открытие (авто-СЛ/ТП пропускаются)";
positionRiskWrap.appendChild(
styleHost.positionApplyStopsBtn
);

styleHost.positionApplyStopsBtn.addEventListener(
"mousedown",
e=>{
e.stopPropagation();
}
);

styleHost.positionApplyStopsBtn.addEventListener(
"click",
e=>{

e.preventDefault();
e.stopPropagation();

submitPositionVolumeApplyWithStops(styleHost);

}
);
}

window.addEventListener(
"trade-drawing-stops-pending",
()=>{
syncPositionApplyStopsArmed(styleHost);
}
);

document.addEventListener(
"keydown",
styleHost.onPositionApplyEnterHotkey,
true
);

}

function isFibSettingsChromePointerEvent(e){

if(
!settingsPopover ||
settingsPopover.classList.contains(
"hidden"
)
){
return false;
}

return getDesktopEdit()?.isDrawChromePointerEvent?.(
e
) ??
false;

}

function initFloatingBar(){

if(!styleBar || !wrapEl){
return ()=>{};
}

const key = barPosKey;
let pos = { x: 8, y: 8 };

try{
pos = JSON.parse(localStorage.getItem(key) || "") || pos;
}catch{}

styleHost.barOffset = {
x: Number(pos.x) || 8,
y: Number(pos.y) || 8
};

syncDrawChromeLayout(styleHost);

if(
typeof ResizeObserver !==
"undefined"
){
chromeLayoutObserver =
new ResizeObserver(()=>{
syncDrawChromeLayout(styleHost);
});

chromeLayoutObserver.observe(wrapEl);
}

window.addEventListener(
"resize",
styleHost.syncDrawChromeLayout
);

window.addEventListener(
"scroll",
styleHost.syncDrawChromeLayout,
true
);

let dragging = false;
let dragStart = { x: 0, y: 0 };
let barStart = { x: 0, y: 0 };

dragHandle?.addEventListener("pointerdown", e=>{

if(
e.pointerType === "mouse" &&
e.button !== 0
){
return;
}

if(!e.isPrimary){
return;
}

e.preventDefault();
e.stopPropagation();

dragging = true;
dragStart = { x: e.clientX, y: e.clientY };

const barR =
styleBar.getBoundingClientRect();

barStart = {
x: barR.left,
y: barR.top
};

try{
dragHandle.setPointerCapture(e.pointerId);
}catch{
/* ignore */
}

});

const onBarMove = e=>{

if(!getAlive() || !dragging){
return;
}

const dx = e.clientX - dragStart.x;
const dy = e.clientY - dragStart.y;

const wrap =
wrapEl.getBoundingClientRect();
const barW =
styleBar.offsetWidth;
const barH =
styleBar.offsetHeight;

let fx =
barStart.x + dx;
let fy =
barStart.y + dy;

fx = Math.max(
wrap.left,
Math.min(
wrap.right - barW,
fx
)
);

fy = Math.max(
wrap.top,
Math.min(
wrap.bottom - barH,
fy
)
);

styleBar.style.left = `${fx}px`;
styleBar.style.top = `${fy}px`;

styleHost.barOffset = {
x: fx - wrap.left,
y: fy - wrap.top
};

syncPopoversPosition();

};

const onBarUp = ()=>{

if(!getAlive() || !dragging){
return;
}

dragging = false;

localStorage.setItem(
key,
JSON.stringify(styleHost.barOffset)
);

};

const onDocClick = e=>{

if(!getAlive() || !isStyleBarContextActive(styleHost)){
return;
}

if(isFibSettingsChromePointerEvent(e)){
return;
}

if(
styleBar?.contains(e.target) ||
positionRiskWrap?.contains(e.target) ||
colorPopover?.contains(e.target) ||
widthPopover?.contains(e.target) ||
settingsPopover?.contains(e.target) ||
templateMenu?.contains(e.target) ||
styleHost.templateSaveModal?.contains(e.target) ||
e.target.closest(".widget-draw-tools") ||
e.target.closest(".draw-tool-clear-all") ||
e.target.closest(".fib-line-style-menu--portal") ||
e.target.closest(".fib-line-width-menu--portal") ||
e.target.closest(".fib-level-color-menu") ||
e.target.closest(".tv-color-picker")
){
return;
}

closePopovers();

};

window.addEventListener("pointermove", onBarMove);
window.addEventListener("pointerup", onBarUp);
window.addEventListener("pointercancel", onBarUp);
document.addEventListener("click", onDocClick);

return ()=>{
window.removeEventListener("pointermove", onBarMove);
window.removeEventListener("pointerup", onBarUp);
window.removeEventListener("pointercancel", onBarUp);
document.removeEventListener("click", onDocClick);
};

}

function syncPopoversPosition(){

positionPopover(colorPopover, 40);
positionPopover(widthPopover, 40);
positionPopover(settingsPopover, 40);

}


function mountStyleBar(){

initStylePopovers();

const teardownPositionRiskEnter =
()=>{
document.removeEventListener(
"keydown",
styleHost.onPositionApplyEnterHotkey,
true
);
};

const teardownFloatingBar =
initFloatingBar();

return ()=>{

teardownPositionRiskEnter();
teardownFloatingBar?.();

chromeLayoutObserver?.disconnect();
chromeLayoutObserver =
null;

window.removeEventListener(
"resize",
styleHost.syncDrawChromeLayout
);

window.removeEventListener(
"scroll",
styleHost.syncDrawChromeLayout,
true
);

styleHost.fibColorMenuPortal?.remove();
styleHost.fibColorMenuPortal =
null;

styleHost.chromePortal?.remove();
styleHost.chromePortal =
null;

closeTemplateSaveModal();
styleHost.templateSaveModal?.remove();
styleHost.templateSaveModal =
null;
templateNameInput =
null;

};

}

return {
mount: mountStyleBar,
portalDrawChrome: (...args) => portalDrawChrome(styleHost, ...args),
syncDrawChromeLayout: (...args) => syncDrawChromeLayout(styleHost, ...args),
updateStyleBar: (...args) => updateStyleBar(styleHost, ...args),
closePopovers,
isFibSettingsOpen: (...args) => isFibSettingsOpen(styleHost, ...args),
isRectSettingsOpen: (...args) => isRectSettingsOpen(styleHost, ...args),
isPositionRiskInputFocused: (...args) => isPositionRiskInputFocused(styleHost, ...args),
isFibSettingsChromePointerEvent,
shouldDeferExternalDrawingsSync: ()=>(
isFibSettingsOpen(styleHost) ||
isRectSettingsOpen(styleHost) ||
isFvpSettingsOpen(styleHost) ||
isChannelSettingsOpen(styleHost) ||
isElliottSettingsOpen(styleHost) ||
isCoordSettingsOpen(styleHost) ||
isPositionRiskInputFocused(styleHost) ||
isCoordInputFocused(
settingsPopover
)
),
setFibSettingsShapeId: id=>{
styleHost.fibSettingsShapeId = id;
},
getFibSettingsShapeId: ()=>styleHost.fibSettingsShapeId,
getChromePortal: ()=>styleHost.chromePortal,
getActiveColor: ()=>styleHost.activeColor,
setActiveColor: color=>{
styleHost.activeColor = color;
},
positionPopover,
fillStyleUI: (...args) => fillStyleUI(styleHost, ...args),
applyStyleFromUI: (...args) => applyStyleFromUI(styleHost, ...args)
};

}

