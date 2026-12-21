/** Обрезка суффикса .P для общих файлов Терминала. */
export function stripTerminalSymbol(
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
