/**
 * Plot and price-scale geometry. Leaf module: factory and crosshair both import this.
 */
import {
CHART_TIME_SCALE_HEIGHT,
effectiveChartPriceScaleWidth
} from "./chart-options.js?v=39a91135";

function readChartScaleStripWidthPx(
chartEl
){

const wrap =
chartEl?.closest?.(
"#chart-wrap"
);

if(
wrap
){

const raw =
getComputedStyle(
wrap
).getPropertyValue(
"--chart-scale-width"
);

const n =
parseFloat(
raw
);

if(
Number.isFinite(
n
) &&
n >
0
){
return n;
}

}

return effectiveChartPriceScaleWidth();

}

export function chartPlotMetrics(
chartEl,
chart
){

const chartR =
chartEl.getBoundingClientRect();

let scaleW =
readChartScaleStripWidthPx(
chartEl
);

try{
scaleW =
chart?.priceScale?.(
"right"
)?.width?.() ||
scaleW;
}catch{
/* ignore */
}

scaleW =
Math.max(
40,
Math.min(
Math.round(
scaleW
),
Math.round(
chartR.width * 0.35
)
)
);

const plotW =
Math.max(
0,
chartR.width - scaleW
);

return {
chartR,
scaleW,
plotW
};

}

function readChartTimeScaleHeightPx(
chartEl
){

const wrap =
chartEl?.closest?.(
"#chart-wrap"
);

if(
wrap
){

const raw =
getComputedStyle(
wrap
).getPropertyValue(
"--chart-time-scale-height"
);

const n =
parseFloat(
raw
);

if(
Number.isFinite(
n
) &&
n >=
0
){
return n;
}

}

return CHART_TIME_SCALE_HEIGHT;

}

/** Курсор над правой ценовой шкалой (не нижняя ось времени). */
export function isClientOnChartPriceScale(
chartEl,
chart,
clientX,
clientY
){

if(
!chartEl ||
clientX ==
null ||
clientY ==
null
){
return false;
}

const {
chartR,
scaleW
} =
chartPlotMetrics(
chartEl,
chart
);

const scaleVisible =
chart?.timeScale?.().options?.().visible;
const timeH =
scaleVisible === false
? 0
: readChartTimeScaleHeightPx(
chartEl
);

if(
clientY <
chartR.top ||
clientY >
chartR.bottom - timeH
){
return false;
}

return clientX >=
chartR.right - scaleW - 0.5 &&
clientX <=
chartR.right + 0.5;

}
