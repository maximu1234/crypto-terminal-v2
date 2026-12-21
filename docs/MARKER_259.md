# Метка 259 — алерт с «Плюс» на Терминале, Mac/Windows 1.2.36 и Algo Bot 1.0.184

**Тег:** `metka-259`  
**Desktop (Mac):** `desktop-v1.2.36`  
**Desktop (Windows):** `desktop-win-v1.2.36`  
**Algo Bot:** `algo-bot-v1.0.184` / `algo-bot-win-v1.0.184`  
**Откат:** `metka-258` / `desktop-v1.2.35`

## Что вошло

- Алерт с кнопки «Плюс» на Терминале снова записывается и рисуется на графике: `js/alerts.js` импортирует `normalizeAlertTf` из `js/alert-tf.js` и больше не падает при создании алерта.
- Lite-бандл Algo Bot синхронизирован с текущим графом Multichart.

## Версии

- Web: `v0.259`
- Desktop Mac: `v1.2.36` (редакции f и m)
- Desktop Windows: `v1.2.36` (редакции f и m)
- Algo Bot: `v1.0.184` (Mac и Windows)
