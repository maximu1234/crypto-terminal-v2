/**
 * Слушатель ставится до рисунков и горячих клавиш Терминала.
 * Пока стакан закрыт, событие проходит дальше.
 */
let downHandler = null;
let upHandler = null;
let blurHandler = null;
let installed = false;

export function installTerminalDomKeyGuard() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  window.addEventListener("keydown", (event) => {
    if (!downHandler?.(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener("keyup", (event) => {
    if (!upHandler?.(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  window.addEventListener("blur", () => {
    blurHandler?.();
  });
}

export function setTerminalDomKeyHandlers(handlers) {
  downHandler = handlers?.down || null;
  upHandler = handlers?.up || null;
  blurHandler = handlers?.blur || null;
}
