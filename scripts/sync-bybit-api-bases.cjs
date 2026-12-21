#!/usr/bin/env node
/**
 * Worker Railway видит только alert-worker/.
 * Копия shared/bybit-api-bases.json → alert-worker/bybit-api-bases.json.
 * Запуск: node scripts/sync-bybit-api-bases.cjs
 * Проверка без записи: node scripts/sync-bybit-api-bases.cjs --check
 */
const fs =
require(
"fs"
);
const path =
require(
"path"
);

const ROOT =
path.join(
__dirname,
".."
);
const SRC =
path.join(
ROOT,
"shared",
"bybit-api-bases.json"
);
const DEST =
path.join(
ROOT,
"alert-worker",
"bybit-api-bases.json"
);

const src =
fs.readFileSync(
SRC,
"utf8"
);
const dest =
fs.existsSync(
DEST
)
? fs.readFileSync(
DEST,
"utf8"
)
: "";

if(
process.argv.includes(
"--check"
)
){
if(
src !==
dest
){
console.error(
"alert-worker/bybit-api-bases.json differs from shared/bybit-api-bases.json"
);
process.exit(
1
);
}
console.log(
"bybit-api-bases OK"
);
process.exit(
0
);
}

if(
src !==
dest
){
fs.writeFileSync(
DEST,
src
);
console.log(
"copied shared/bybit-api-bases.json → alert-worker/bybit-api-bases.json"
);
}else{
console.log(
"bybit-api-bases already in sync"
);
}
