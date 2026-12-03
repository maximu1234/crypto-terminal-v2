/**
 * @module terminal-page
 * Canonical entry for `/terminal.html` (Терминал).
 *
 * Implementation lives in `terminal.js`.
 * Entry for the Terminal page.
 */
import {
jsUrl
} from "./asset-manifest.js?v=3e5323de";

await import(
jsUrl(
"terminal.js"
)
);
