/**
 * RSI — панель под графиком; не учитывается в лимите индикаторов.
 * Настройки: период, перекупленность / перепроданность, таймфрейм (как Supertrend).
 *
 * Опциональные host-хуки только для Алго RSI Touch Flip:
 * getRsiPaneSettings / commitRsiPaneSettings. Терминал и остальные
 * страницы их не передают — enable/persist идут в settingsStore как раньше.
 */
import {
formatHtfTfLegend,
htfTfSelectHtml,
normalizeHtfTf
} from "./htf-project.js?v=df7207b3";

import {
syncPaneViewportAfterData
} from "./indicator-pane-viewport.js?v=219514e1";

import {
openIndicatorColorPicker,
previewColorHex,
isValidDrawColor
} from "./indicator-color-picker-ui.js?v=755ce025";

export const RSI_PANE_ID =
"rsi";

export function defaultRsiPaneSettings(){

return {
period:
14,
overbought:
70,
oversold:
30,
tf:
"",
colorLines:
false,
lineColor:
""
};

}

function clampInt(
value,
min,
max,
fallback
){

const n =
Math.round(
Number(
value
)
);

if(
!Number.isFinite(
n
)
){
return fallback;
}

return Math.min(
max,
Math.max(
min,
n
)
);

}

export function normalizeRsiPaneSettings(
raw
){

const base =
defaultRsiPaneSettings();
const next =
{
period:
clampInt(
raw?.period,
2,
999,
base.period
),
overbought:
clampInt(
raw?.overbought,
1,
99,
base.overbought
),
oversold:
clampInt(
raw?.oversold,
1,
99,
base.oversold
),
tf:
normalizeHtfTf(
raw?.tf
),
colorLines:
raw?.colorLines ===
true,
lineColor:
isValidDrawColor(
raw?.lineColor
)
? previewColorHex(
raw.lineColor
)
: ""
};

if(
next.oversold >=
next.overbought
){
next.oversold =
Math.max(
1,
next.overbought -
1
);
}

return next;

}

const RSI_PANE_STORAGE_KEY =
"chart_indicators_v1";

/** Цвет и режим линии RSI, сохранённые на Терминале. */
export function readStoredRsiPaneSettings(){

try{

const raw =
localStorage.getItem(
RSI_PANE_STORAGE_KEY
);
const prefs =
raw
? JSON.parse(
raw
)
: null;

return normalizeRsiPaneSettings(
prefs?.settings_rsi
);

}catch{

return defaultRsiPaneSettings();

}

}

export function createRsiPaneIndicator(
getHost,
settingsStore
){

let enabled =
false;
let settings =
defaultRsiPaneSettings();

function readSettings(){

settings =
normalizeRsiPaneSettings(
settingsStore?.read?.(
RSI_PANE_ID,
defaultRsiPaneSettings()
) ||
defaultRsiPaneSettings()
);

}

function persistSettings(
patch
){

const next =
normalizeRsiPaneSettings(
patch
);
const commit =
getHost?.()?.commitRsiPaneSettings;

if(
typeof commit ===
"function" &&
commit(
next
) ===
true
){
settings =
next;
/* Хост (Алго: бот RSI Touch Flip) сам хранит период/уровни,
   но внешний вид линии должен пережить уход со страницы. */
settingsStore?.write?.(
RSI_PANE_ID,
{
colorLines:
next.colorLines ===
true,
lineColor:
next.lineColor ||
""
}
);
return;
}

settings =
normalizeRsiPaneSettings(
settingsStore?.write?.(
RSI_PANE_ID,
next
) ||
next
);

}

function readLiveOrStoredSettings(){

const live =
getHost?.()?.getRsiPaneSettings?.();

if(
live &&
typeof live ===
"object" &&
Number.isFinite(
Number(
live.period
)
)
){
settings =
normalizeRsiPaneSettings(
live
);
return;
}

readSettings();

}

function notifyHost(){

getHost?.()?.onRsiSettingsChange?.(
{
...settings
}
);

}

function getLegendText(){

const live =
getHost?.()?.getRsiPaneSettings?.();
const shown =
live &&
typeof live ===
"object" &&
Number.isFinite(
Number(
live.period
)
)
? normalizeRsiPaneSettings(
live
)
: settings;

return `RSI ${shown.period} close${formatHtfTfLegend(
shown.tf
)}`;

}

function wrapEl(){

return document.getElementById(
"rsi-wrap"
);

}

function applyVisibility(){

const wrap =
wrapEl();

wrap?.classList.toggle(
"indicator-pane-hidden",
!enabled
);

getHost?.()?.setRsiPaneActive?.(
enabled
);

}

function enable(){

if(
enabled
){
return;
}

readSettings();
enabled =
true;
applyVisibility();
notifyHost();

}

function disable(){

enabled =
false;
applyVisibility();

}

function applySettings(
stored
){

settings =
normalizeRsiPaneSettings(
stored ||
settings
);
notifyHost();

}

function syncViewport(
ctx
){

if(
!enabled
){
return;
}

const chart =
getHost?.()?.rsiChart;

if(
!chart ||
!ctx?.mainChart
){
return;
}

/* Copy main viewport — do not recompute barSpacing from RSI pane width. */
syncPaneViewportAfterData(
getHost,
chart
);

getHost?.()?.layoutRsiBand?.();

}

function onResize(
width
){

if(
!enabled
){
return;
}

const chart =
getHost?.()?.rsiChart;

const paneHeight =
wrapEl()?.getBoundingClientRect().height ||
0;

if(
!chart ||
paneHeight <
2
){
return;
}

chart.applyOptions(
{
width,
height:
paneHeight
}
);

getHost?.()?.layoutRsiBand?.();

}

function populateSettingsDialog(
root
){

readLiveOrStoredSettings();

root.innerHTML =
`
<div class="ind-rsi-settings">
<label class="chart-indicator-settings-field">
<span class="chart-indicator-settings-field-label">Длина</span>
<input type="number" class="chart-indicator-settings-input" min="2" max="999" step="1" data-key="period" value="${settings.period}" inputmode="numeric"/>
</label>
<label class="chart-indicator-settings-field">
<span class="chart-indicator-settings-field-label">Перекупленность</span>
<input type="number" class="chart-indicator-settings-input" min="1" max="99" step="1" data-key="overbought" value="${settings.overbought}" inputmode="numeric"/>
</label>
<label class="chart-indicator-settings-field">
<span class="chart-indicator-settings-field-label">Перепроданность</span>
<input type="number" class="chart-indicator-settings-input" min="1" max="99" step="1" data-key="oversold" value="${settings.oversold}" inputmode="numeric"/>
</label>
${htfTfSelectHtml(
settings.tf
)}
<div class="ind-rsi-color-row">
<span>Цвет линии</span>
<button type="button" class="ind-ribbon-settings-color" data-rsi-line-color data-color="${settings.lineColor || "#b2b5be"}" style="--line-color:${previewColorHex(settings.lineColor || "#b2b5be")}" title="Цвет линии">
<span class="ind-ribbon-settings-color-preview"></span>
</button>
</div>
<label class="chart-indicator-settings-check">
<input type="checkbox" data-key="colorLines"${settings.colorLines ? " checked" : ""}/> Линии цветом
</label>
</div>
<div class="chart-indicator-settings-reset-row">
<button type="button" class="chart-indicator-settings-reset">Сбросить в дефолт</button>
</div>
`;

function commit(){

const next =
{
...settings
};

root.querySelectorAll(
"[data-key]"
).forEach(
el=>{

const key =
el.dataset.key;

if(
el.tagName ===
"SELECT"
){
next[
key
] =
el.value;
return;
}

if(
el.type ===
"checkbox"
){
next[
key
] =
el.checked ===
true;
return;
}

const n =
Number(
el.value
);

if(
Number.isFinite(
n
)
){
next[
key
] =
n;
}

}
);

persistSettings(
next
);
applySettings(
settings
);

}

root.querySelectorAll(
"input, select"
).forEach(
el=>{
el.addEventListener(
"change",
commit
);
}
);

const colorBtn =
root.querySelector(
"[data-rsi-line-color]"
);

colorBtn?.addEventListener(
"click",
event=>{
event.preventDefault();
event.stopPropagation();

openIndicatorColorPicker(
{
anchorEl:
colorBtn,
color:
colorBtn.dataset.color ||
"#b2b5be",
onChange(
color
){

const hex =
previewColorHex(
color
);

settings.lineColor =
hex;
settings.colorLines =
false;
colorBtn.dataset.color =
hex;
colorBtn.style.setProperty(
"--line-color",
hex
);

const box =
root.querySelector(
'[data-key="colorLines"]'
);

if(
box
){
box.checked =
false;
}

persistSettings(
{
...settings
}
);
applySettings(
settings
);

}
}
);

}
);

root.querySelector(
".chart-indicator-settings-reset"
)?.addEventListener(
"click",
()=>{

persistSettings(
defaultRsiPaneSettings()
);
applySettings(
settings
);
populateSettingsDialog(
root
);

}
);

}

return {
id:
RSI_PANE_ID,
label:
"RSI",
legendLabel:
"RSI 14 close",
settingsDialogTitle:
"RSI",
settingsDialogClass:
"chart-indicator-settings-dialog--compact",
exemptFromLimit:
true,
defaultEnabled:
true,
supportsSettingsDialog:
true,
getLegendLabel:
getLegendText,
getSettings:()=>
({
...settings
}),
populateSettingsDialog,
applySettings,
enable,
disable,
isEnabled:()=>
enabled,
getChart:()=>
enabled
? getHost?.()?.rsiChart
: null,
syncViewport,
onResize,
destroy:()=>{
disable();
}
};

}
