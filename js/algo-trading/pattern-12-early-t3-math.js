/**
 * Индикатор АлгоТрейдинг: порт Pine «1-2 EARLY T3» (точка 3 с RSI 5 / 52-48).
 * Расчёт сцены — js/algo-trading/pattern-12-math.js.
 * Здесь только настройки Early T3. Оригинал js/indicators/pattern-12* не трогаем.
 */
import {
buildEarlyT3SwingLogForTest,
buildRsiSwingLogForTest,
computePattern12Scene,
plus1BarExtremeForTest,
scanCompletePatternsForTest,
scanLngChainsAfterPt12ForTest
} from "./pattern-12-math.js?v=b3d87156";

export {
buildEarlyT3SwingLogForTest,
buildRsiSwingLogForTest,
computePattern12Scene,
plus1BarExtremeForTest,
scanCompletePatternsForTest,
scanLngChainsAfterPt12ForTest
};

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

export const PATTERN_12_EARLY_T3_ID =
"pattern-12-early-t3";

export function defaultPattern12Settings(){

return {
patternMode:
"both",
decLowsBeforePt1:
1,
ascHighsBeforePt1:
1,
waveAMode:
"both",
lngWaveCMode:
"1",
shtWaveCMode:
"1",
rsiOverbought:
70,
rsiOversold:
30,
lngRsiLength:
14,
lngRsiOverbought:
70,
lngRsiOversold:
30,
lngShowFractals:
false,
lngShowRsiSwingLines:
false,
lngMicRsiLength:
7,
lngMicRsiOverbought:
70,
lngMicRsiOversold:
30,
lngShowMicFractals:
false,
lngShowMicRsiSwingLines:
false,
shtRsiLength:
14,
shtRsiOverbought:
70,
shtRsiOversold:
30,
shtShowFractals:
false,
shtShowRsiSwingLines:
false,
shtMicRsiLength:
7,
shtMicRsiOverbought:
70,
shtMicRsiOversold:
30,
shtShowMicFractals:
false,
shtShowMicRsiSwingLines:
false,
earlyT3RsiLen:
5,
earlyT3OB:
52,
earlyT3OS:
48,
onePt34Per12:
false,
showPt1Badges:
false,
showPt2Badges:
false,
showPt3Badges:
false,
showLngPt4Dot:
true,
showLngPt4Mark:
true,
lngPt4LineBars:
100,
showShtPt4Dot:
true,
showShtPt4Mark:
true,
shtPt4LineBars:
100,
showPatternLines:
false,
/* TEMP: свеча confirm макро-свинга (убрать после отладки). */
showMacroConfirmMarks:
false,
requirePt3ConfirmBeforePt4:
false,
tempFastPt4:
false,
tempFastPt4Bars:
2,
earlyPt3Confirm:
true,
reverseLogic:
false
};

}

export function normalizePattern12Settings(
raw
){

const base =
defaultPattern12Settings();
const mode =
String(
raw?.patternMode ||
""
);

const next =
{
...base,
...raw,
patternMode:
mode ===
"long" ||
mode ===
"short" ||
mode ===
"both"
? mode
: base.patternMode,
decLowsBeforePt1:
clampInt(
raw?.decLowsBeforePt1,
0,
5,
base.decLowsBeforePt1
),
ascHighsBeforePt1:
clampInt(
raw?.ascHighsBeforePt1,
0,
5,
base.ascHighsBeforePt1
),
waveAMode:
[
"1",
"2",
"both"
].includes(
raw?.waveAMode
)
? raw.waveAMode
: base.waveAMode,
lngWaveCMode:
[
"1",
"2"
].includes(
raw?.lngWaveCMode
)
? raw.lngWaveCMode
: base.lngWaveCMode,
shtWaveCMode:
[
"1",
"2"
].includes(
raw?.shtWaveCMode
)
? raw.shtWaveCMode
: base.shtWaveCMode,
rsiOverbought:
clampInt(
raw?.rsiOverbought,
1,
99,
base.rsiOverbought
),
rsiOversold:
clampInt(
raw?.rsiOversold,
1,
99,
base.rsiOversold
),
lngRsiOverbought:
clampInt(
raw?.lngRsiOverbought ??
raw?.rsiOverbought,
1,
99,
base.lngRsiOverbought
),
lngRsiOversold:
clampInt(
raw?.lngRsiOversold ??
raw?.rsiOversold,
0,
99,
base.lngRsiOversold
),
lngMicRsiOverbought:
clampInt(
raw?.lngMicRsiOverbought ??
raw?.rsiOverbought,
1,
99,
base.lngMicRsiOverbought
),
lngMicRsiOversold:
clampInt(
raw?.lngMicRsiOversold ??
raw?.rsiOversold,
0,
99,
base.lngMicRsiOversold
),
shtRsiOverbought:
clampInt(
raw?.shtRsiOverbought ??
raw?.rsiOverbought,
1,
99,
base.shtRsiOverbought
),
shtRsiOversold:
clampInt(
raw?.shtRsiOversold ??
raw?.rsiOversold,
0,
99,
base.shtRsiOversold
),
shtMicRsiOverbought:
clampInt(
raw?.shtMicRsiOverbought ??
raw?.rsiOverbought,
1,
99,
base.shtMicRsiOverbought
),
shtMicRsiOversold:
clampInt(
raw?.shtMicRsiOversold ??
raw?.rsiOversold,
0,
99,
base.shtMicRsiOversold
),
earlyT3RsiLen:
clampInt(
raw?.earlyT3RsiLen,
1,
999,
base.earlyT3RsiLen
),
earlyT3OB:
clampInt(
raw?.earlyT3OB,
1,
100,
base.earlyT3OB
),
earlyT3OS:
clampInt(
raw?.earlyT3OS,
0,
99,
base.earlyT3OS
),
onePt34Per12:
!!raw?.onePt34Per12,
lngRsiLength:
clampInt(
raw?.lngRsiLength,
1,
999,
base.lngRsiLength
),
lngMicRsiLength:
clampInt(
raw?.lngMicRsiLength,
1,
999,
base.lngMicRsiLength
),
shtRsiLength:
clampInt(
raw?.shtRsiLength,
1,
999,
base.shtRsiLength
),
shtMicRsiLength:
clampInt(
raw?.shtMicRsiLength,
1,
999,
base.shtMicRsiLength
),
lngPt4LineBars:
clampInt(
raw?.lngPt4LineBars,
4,
100,
base.lngPt4LineBars
),
shtPt4LineBars:
clampInt(
raw?.shtPt4LineBars,
4,
100,
base.shtPt4LineBars
),
lngShowFractals:
!!raw?.lngShowFractals,
lngShowRsiSwingLines:
!!raw?.lngShowRsiSwingLines,
lngShowMicFractals:
!!raw?.lngShowMicFractals,
lngShowMicRsiSwingLines:
!!raw?.lngShowMicRsiSwingLines,
shtShowFractals:
!!raw?.shtShowFractals,
shtShowRsiSwingLines:
!!raw?.shtShowRsiSwingLines,
shtShowMicFractals:
!!raw?.shtShowMicFractals,
shtShowMicRsiSwingLines:
!!raw?.shtShowMicRsiSwingLines,
showPt1Badges:
!!raw?.showPt1Badges,
showPt2Badges:
!!raw?.showPt2Badges,
showPt3Badges:
!!raw?.showPt3Badges,
showLngPt4Dot:
raw?.showLngPt4Dot !==
false,
showLngPt4Mark:
raw?.showLngPt4Mark !==
false,
showShtPt4Dot:
raw?.showShtPt4Dot !==
false,
showShtPt4Mark:
raw?.showShtPt4Mark !==
false,
showPatternLines:
!!raw?.showPatternLines,
showMacroConfirmMarks:
!!raw?.showMacroConfirmMarks,
requirePt3ConfirmBeforePt4:
!!raw?.requirePt3ConfirmBeforePt4,
tempFastPt4:
!!raw?.tempFastPt4,
tempFastPt4Bars:
clampInt(
raw?.tempFastPt4Bars,
1,
5,
base.tempFastPt4Bars
),
earlyPt3Confirm:
true,
reverseLogic:
false
};

if(
next.rsiOversold >=
next.rsiOverbought
){
next.rsiOversold =
Math.max(
1,
next.rsiOverbought -
1
);
}

return next;

}
