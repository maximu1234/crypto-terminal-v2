/**
 * 20000000 → "20.000.000"
 * @param {unknown} value
 * @returns {string}
 */
export function formatDotThousands(
value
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
) ||
n <
0
){
return "0";
}

return String(
n
).replace(
/\B(?=(\d{3})+(?!\d))/g,
"."
);

}

/**
 * "20.000.000" / "20 000 000" / "20000000" → number
 * @param {unknown} raw
 * @param {number} [fallback]
 * @returns {number}
 */
export function parseDotThousands(
raw,
fallback =
20_000_000
){

const digits =
String(
raw ??
""
).replace(
/[^\d]/g,
""
);

if(
!digits
){
return fallback;
}

const n =
Number(
digits
);

return Number.isFinite(
n
)
? n
: fallback;

}
