"use strict";

function decimalsFromStep(stepStr) {
  const s = String(stepStr || "");
  const dot = s.indexOf(".");
  return dot === -1 ? 0 : s.length - dot - 1;
}

function formatQtyValue(qty, decimals) {
  return Number(qty).toFixed(Math.max(0, decimals));
}

function qtyFromVolumeUsdt(
volumeUsdt,
price,
rules =
null
){

const vol =
Number(
volumeUsdt
);
const p =
Number(
price
);

if(
!Number.isFinite(
vol
) ||
vol <=
0 ||
!Number.isFinite(
p
) ||
p <=
0
){
return null;
}

const raw =
vol /
p;
const step =
Number(
rules?.qtyStep
);
const minQty =
Number(
rules?.minOrderQty
);

if(
Number.isFinite(
step
) &&
step >
0
){
const min =
Number.isFinite(
minQty
) &&
minQty >
0
? minQty
: step;
const decimals =
decimalsFromStep(
rules.qtyStep
);
const floorQty =
Math.floor(
(
raw +
1e-12
) /
step
) *
step;
const maxQty =
Number(
rules?.maxOrderQty
);
const minNotional =
Number(
rules?.minNotionalValue
);

if(
!(
floorQty >
0
) ||
floorQty +
1e-12 <
min
){
return null;
}

if(
Number.isFinite(
maxQty
) &&
maxQty >
0 &&
floorQty >
maxQty
){
return null;
}

if(
Number.isFinite(
minNotional
) &&
minNotional >
0 &&
floorQty *
p +
1e-9 <
minNotional
){
return null;
}

return formatQtyValue(
floorQty,
decimals
);
}

if(
raw >=
1000
){
return raw.toFixed(
0
);
}

if(
raw >=
100
){
return raw.toFixed(
1
);
}

if(
raw >=
10
){
return raw.toFixed(
2
);
}

if(
raw >=
1
){
return raw.toFixed(
3
);
}

return raw.toFixed(
6
);
}


module.exports = { qtyFromVolumeUsdt };
