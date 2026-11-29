# Perf: chrome ≠ chart (OpenMarket-style)

Инициатива ускорения ощущения UI (панели, boot, меньше лишних redraw)
**без** смены стека на Vue и **без** замедления свечей / алертов.

## Откатная метка

Тег `metka-181` и `docs/MARKER_181.md` сняты по просьбе. Коммит той базы
остаётся в истории: `e88cbde` (MOEX read-only + drawing lock / Save Template
fix, веб `v0.181`, desktop `v1.1.80`). Отдельной метки на него больше нет.

## Решения продукта (зафиксировано)

- Страницы v1: **Терминал** и **Скринер**.
- Плавность v1: **coins panel**, **стакан**, **настройки**; затем полный
  аудит всех панелей/окон по приложению.
- **Алерты / cloud sync не откладывать** (скорость появления и снятия —
  основа торговли).
- IndexedDB для рисунков — **фаза 5** (memory + IDB; cross-tab BroadcastChannel).
- Feature-flag в Системных не нужен.

## Критический путь (не трогать / не await-ить лишнее)

```
exchange context → market-api → candles fetch → chart paint
alerts registry / monitor / cloud (как сейчас по срочности)
```

Запрещено на критическом пути свечей:

- ждать анимации панелей;
- ждать lazy-модулей UI chrome;
- синхронный heavy localStorage на pan/zoom.

## Фазы

| Фаза | Содержание | След. metka | Статус |
|------|------------|-------------|--------|
| 0 | Baseline + ограждения + этот документ | — / prep | done |
| 1 | Chrome ≠ chart: scheduler + skip no-op resize + settings overlay pause | **182** | done |
| 2 | Motion: coins panel, стакан, настройки | **183** | done |
| 2b | Полный аудит всех «плавных» chrome-элементов | **185–186** | done (app-wide + flyouts/exchange) |
| 3 | Boot skeleton (Terminal + Screener) | **184** | done |
| 4 | Lazy **только** не-алерты (favorites idle; alerts immediate) | **185** | done |
| 1b | Skip drawing sync during coins/book layout drag | **186** | done |
| 5 | IndexedDB drawings (KV; LS dual-write removed → BroadcastChannel) | **193** | done |
| 6 | CDN hash содержимого. `sync-asset-versions` пишет короткий sha256 файла и его импортов | по профилю | hash есть, повторный sync стабилен |
| 7 | Pattern 1-2 скан считает попадания в worker | по профилю | done для скана |

## Smoke после каждой фазы

- Терминал: cold load → BTC/USDT; смена тикера; TF; pan/zoom.
- Скринер: 9 виджетов; пагинация.
- Алерты: создать / сработать / убрать — без видимой задержки vs 181.
- Настройки: открыть/закрыть — график не должен мигать без смены layout.
- Desktop: `bundle:sync` + smoke `.app` при desktop-релизе.

## Фаза 1 — код

- `js/chart-redraw-scheduler.js` — coalesced paint + filter chrome reasons.
- `js/chart-layout-gate.js` — `beginChromeOverlay` / `endChromeOverlay`.
- `js/drawings/draw-redraw-loop.js` — через scheduler; `scheduleRedraw(reason)`.
- `js/terminal/terminal-chart-layout.js` — skip resize при тех же W×H; pause под overlay настроек.
- `js/app-settings-window.js` — overlay pause.
- `js/screener.js` — rAF coalesce ResizeObserver; skip `applyOptions` при том же размере.
