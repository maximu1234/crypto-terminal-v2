/**
 * After Multichart rotates JWT, push the fresh session to a LAN Algo Bot.
 * Loaded from site-boot so cloud-sync stays free of algo imports.
 */
import {
isAlgoBotLiteShell
} from "../page-routes.js?v=1eaaaf64";

const AUTH_REFRESH_EVENT =
"multichart-auth-session-refreshed";

let lastWarnKey =
"";
let lastWarnAt =
0;
let listening =
false;

function warnOnce(
key,
msg
){

const now =
Date.now();

if(
lastWarnKey ===
key &&
now -
lastWarnAt <
120000
){
return;
}

lastWarnKey =
key;
lastWarnAt =
now;
console.warn(
msg
);

}

export async function maybeAutoPushSessionToLanBot(){

if(
isAlgoBotLiteShell()
){
return;
}

if(
typeof window ===
"undefined" ||
!window.cryptoTerminalDesktop?.isDesktop
){
return;
}

try{
const {
pushAuthSessionToRemoteBot,
readLanRemoteConn,
isMultichartRemoteControlHost
} =
await import(
"./bot-remote-client.js?v=4d802bf0"
);

if(
!isMultichartRemoteControlHost()
){
return;
}

const lan =
readLanRemoteConn();

if(
!lan?.host ||
!lan?.token
){
return;
}

const res =
await pushAuthSessionToRemoteBot(
lan
);

if(
res?.ok
){
warnOnce(
"lan-session-auto",
"[auth] Session auto-pushed to LAN Algo Bot after refresh"
);
}
}catch(
err
){
warnOnce(
"lan-session-auto-fail",
`[auth] LAN session auto-push skipped: ${err?.message || err}`
);
}

}

export function bootLanSessionPushListener(){

if(
listening ||
typeof window ===
"undefined"
){
return;
}

listening =
true;

window.addEventListener(
AUTH_REFRESH_EVENT,
()=>{
void maybeAutoPushSessionToLanBot();
}
);

}
