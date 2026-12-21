/**
 * Bybit symbol helpers shared by REST trading and history.
 */
function stripSymbolSuffix(
symbol
){

return String(
symbol ||
""
).replace(
/\.P$/i,
""
).trim().toUpperCase();

}

function displayTicker(
symbol
){

const base =
stripSymbolSuffix(
symbol
);

if(
/USDT$/i.test(
base
)
){
return `${base}.P`;
}

return base;

}

module.exports = {
stripSymbolSuffix,
displayTicker
};
