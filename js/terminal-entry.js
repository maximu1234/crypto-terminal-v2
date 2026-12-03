/**
 * @module terminal-page
 * Canonical entry for `/terminal.html` (Терминал).
 *
 * Implementation lives in `terminal.js`.
 * Entry for the Terminal page.
 */
import {
jsUrl
} from "./asset-manifest.js?v=3e0ab9f8";

await import(
jsUrl(
"terminal.js"
)
);
