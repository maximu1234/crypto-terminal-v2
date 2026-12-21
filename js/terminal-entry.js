/**
 * @module terminal-page
 * Canonical entry for `/terminal.html` (Терминал).
 *
 * Implementation lives in `terminal.js`.
 * Entry for the Terminal page.
 */
import {
jsUrl
} from "./asset-manifest.js?v=2c1d7858";

await import(
jsUrl(
"terminal.js"
)
);
