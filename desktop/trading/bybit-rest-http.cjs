/**
 * Bybit REST v5 — signed requests from main process only.
 */
const crypto =
require(
"crypto"
);
const {
net
} =
require(
"electron"
);
const https =
require(
"https"
);
const {
URL
} =
require(
"url"
);
const {
getRendererProxySession
} =
require(
"../app-session.cjs"
);
const {
getRelayHttpsAgent,
setRelayAgentCreatedHandler
} =
require(
"../app-proxy-socks-relay.cjs"
);
const {
shouldProxyBybitRestUrl
} =
require(
"../app-proxy-config.cjs"
);
const {
getCredentials
} =
require(
"./credentials.cjs"
);

const RECV_WINDOW =
"20000";

const REQUEST_TIMEOUT_MS =
12000;
const PROXY_FAILOVER_TIMEOUT_MS =
800;
const PROXY_KEEPALIVE_MS =
12000;

/** Last signed-REST host that answered through SOCKS (mainnet). */
let lastGoodApiBase =
"";
let lastGoodApiBaseTestnet =
"";

const TIME_SYNC_MAX_AGE_MS =
5 *
60 *
1000;

/** serverNow - localNow, applied to signed timestamps */
let timeOffsetMs =
0;
let timeSyncedAt =
0;
/** @type {Promise<void>|null} */
let timeSyncInflight =
null;

function signedNowMs(){

return Date.now() +
timeOffsetMs;

}

function isTimestampRecvWindowError(
data
){

if(
!data
){
return false;
}

if(
data.retCode ===
10002
){
return true;
}

const msg =
String(
data.retMsg ||
""
).toLowerCase();

return (
msg.includes(
"timestamp"
) ||
msg.includes(
"recv_window"
)
);

}

async function syncBybitServerTime(
testnet
){

await ensureProxyApiBase(
testnet
);

const localBefore =
Date.now();
const bases =
orderedApiBases(
testnet
);

for(
const base of bases
){
const url =
`${base}/v5/market/time`;
const isLastBase =
base ===
bases[
bases.length -
1
];

try{
const response =
await fetchWithTimeout(
url,
{
method:
"GET",
timeoutMs:
timeoutMsForApiHost(
url,
base,
isLastBase
)
}
);
const localAfter =
Date.now();
const data =
parseBybitBody(
await response.text()
);
const serverTime =
Number(
data?.result?.timeSecond
) *
1000 ||
Number(
data?.result?.timeNano
) /
1e6 ||
Number(
data?.time
);

if(
data?.retCode ===
0 &&
Number.isFinite(
serverTime
) &&
serverTime >
0
){
const localMid =
localBefore +
Math.floor(
(
localAfter -
localBefore
) /
2
);

timeOffsetMs =
Math.round(
serverTime -
localMid
);
timeSyncedAt =
Date.now();
rememberGoodApiBase(
testnet,
base
);
return;
}

}catch{
/* try next base */
}

}

}

async function ensureBybitTimeSync(
testnet,
force =
false
){

if(
!force &&
timeSyncedAt > 0 &&
Date.now() -
timeSyncedAt <
TIME_SYNC_MAX_AGE_MS
){
return;
}

if(
timeSyncInflight
){
return timeSyncInflight;
}

timeSyncInflight =
syncBybitServerTime(
testnet
).finally(
()=>{
timeSyncInflight =
null;
}
);

return timeSyncInflight;

}

function apiBases(
testnet
){

if(
testnet
){
return [
"https://api-testnet.bybit.com"
];
}

return [
"https://api.bybit.com",
"https://api.bytick.com"
];

}

function orderedApiBases(
testnet
){

const bases =
apiBases(
testnet
);

if(
testnet
){
const lastGood =
lastGoodApiBaseTestnet;

if(
lastGood &&
bases.includes(
lastGood
)
){
return [
lastGood,
...bases.filter(
base=>
base !==
lastGood
)
];
}

return bases;
}

const proxyOn =
!!getRelayHttpsAgent();
const ordered =
proxyOn
? [
"https://api.bytick.com",
"https://api.bybit.com"
]
: [
...bases
];
const lastGood =
lastGoodApiBase;

if(
lastGood &&
ordered.includes(
lastGood
)
){
return [
lastGood,
...ordered.filter(
base=>
base !==
lastGood
)
];
}

return ordered;

}

function rememberGoodApiBase(
testnet,
base
){

const value =
String(
base ||
""
);

if(
testnet
){
lastGoodApiBaseTestnet =
value;
return;
}

lastGoodApiBase =
value;

}

function timeoutMsForApiHost(
url,
base,
isLastBase
){

if(
isLastBase ||
!shouldProxyBybitRestUrl(
url
)
){
return REQUEST_TIMEOUT_MS;
}

if(
base &&
(
base ===
lastGoodApiBase ||
base ===
lastGoodApiBaseTestnet
)
){
return REQUEST_TIMEOUT_MS;
}

return PROXY_FAILOVER_TIMEOUT_MS;

}

let proxyWarmInflight =
null;
let proxyKeepaliveTimer =
null;

function scheduleProxyKeepalive(){

if(
proxyKeepaliveTimer ||
!getRelayHttpsAgent()
){
return;
}

proxyKeepaliveTimer =
setInterval(
()=>{

if(
!getRelayHttpsAgent()
){
clearInterval(
proxyKeepaliveTimer
);
proxyKeepaliveTimer =
null;
lastGoodApiBase =
"";
return;
}

void warmProxyApiSockets();

},
PROXY_KEEPALIVE_MS
);

if(
typeof proxyKeepaliveTimer.unref ===
"function"
){
proxyKeepaliveTimer.unref();
}

}

async function warmProxyApiSockets(){

if(
!getRelayHttpsAgent()
){
return;
}

if(
proxyWarmInflight
){
return proxyWarmInflight;
}

proxyWarmInflight =
(
async()=>{

const bases =
orderedApiBases(
false
);

for(
const base of bases
){
const url =
`${base}/v5/market/time`;
const isLastBase =
base ===
bases[
bases.length -
1
];

try{
const response =
await fetchWithTimeout(
url,
{
method:
"GET",
timeoutMs:
timeoutMsForApiHost(
url,
base,
isLastBase
)
}
);
const data =
parseBybitBody(
await response.text()
);

if(
data?.retCode ===
0
){
rememberGoodApiBase(
false,
base
);
return;
}
}catch{
/* next host */
}

}

}
)().finally(
()=>{
proxyWarmInflight =
null;
}
);

return proxyWarmInflight;

}

function ensureProxyApiBase(
testnet
){

if(
testnet ||
!getRelayHttpsAgent()
){
return Promise.resolve();
}

scheduleProxyKeepalive();
void warmProxyApiSockets();
return Promise.resolve();

}

setRelayAgentCreatedHandler(
()=>{
scheduleProxyKeepalive();
void warmProxyApiSockets();
}
);

function signPayload(
secret,
payload
){

return crypto
.createHmac(
"sha256",
secret
)
.update(
payload
)
.digest(
"hex"
);

}

function formatFetchError(
err,
testnet =
false
){

const raw =
[
err?.message,
err?.cause?.message,
err?.cause?.code
].filter(
Boolean
).join(
" "
);

if(
err?.code ===
"timeout" ||
/AbortError|TIMED_OUT|timeout/i.test(
raw
)
){
return testnet
? "Testnet API не отвечает (таймаут). api-testnet.bybit.com часто недоступен — VPN или Mainnet-ключи."
: "Bybit API не отвечает (таймаут). Проверьте сеть или VPN.";
}

if(
/ERR_NAME_NOT_RESOLVED|ENOTFOUND|ERR_CONNECTION_REFUSED/i.test(
raw
)
){
return testnet
? "Testnet API недоступен (сеть/DNS). Попробуйте VPN или ключи Mainnet."
: "Bybit API недоступен (сеть/DNS).";
}

const parts =
[
err?.message ||
"fetch failed"
];

const cause =
err?.cause?.message ||
err?.cause?.code;

if(
cause &&
!parts[
0
].includes(
cause
)
){
parts.push(
cause
);
}

return parts.join(
" · "
);

}

async function fetchViaRelayAgent(
url,
options,
agent
){

const parsed =
new URL(
url
);
const requestOptions =
{
protocol:
"https:",
hostname:
parsed.hostname,
port:
parsed.port ||
443,
path:
parsed.pathname +
parsed.search,
method:
(
options &&
options.method
) ||
"GET",
headers:
(
options &&
options.headers
) ||
{},
agent,
signal:
options &&
options.signal
};

return new Promise(
(
resolve,
reject
)=>{

const req =
https.request(
requestOptions,
res=>{

const chunks =
[];

res.on(
"data",
chunk=>
chunks.push(
chunk
)
);

res.on(
"end",
()=>{

resolve(
new Response(
Buffer.concat(
chunks
),
{
status:
res.statusCode ||
0,
statusText:
res.statusMessage ||
"",
headers:
res.headers
}
)
);

}
);

}
);

req.on(
"error",
reject
);

const abortSignal =
options &&
options.signal;

if(
abortSignal
){

const onAbort =
()=>{
req.destroy();
};

if(
abortSignal.aborted
){
onAbort();
}else{
abortSignal.addEventListener(
"abort",
onAbort,
{
once:
true
}
);
}

}

if(
options &&
options.body
){
req.write(
options.body
);
}

req.end();

}
);

}

async function fetchWithTimeout(
url,
options
){

const timeoutMsRaw =
Number(
options?.timeoutMs
);
const timeoutMs =
Number.isFinite(
timeoutMsRaw
) &&
timeoutMsRaw >
0
? timeoutMsRaw
: REQUEST_TIMEOUT_MS;
const {
timeoutMs:
_ignoredTimeoutMs,
...fetchOptions
} =
options ||
{};

const controller =
new AbortController();
const timer =
setTimeout(
()=>{
controller.abort();
},
timeoutMs
);

const requestOptions =
{
...fetchOptions,
signal:
controller.signal
};

try{
const agent =
shouldProxyBybitRestUrl(
url
)
? getRelayHttpsAgent()
: undefined;

if(
agent
){
return await fetchViaRelayAgent(
url,
requestOptions,
agent
);
}

return await net.fetch(
url,
{
...requestOptions,
session:
getRendererProxySession()
}
);
}catch(
err
){

if(
err?.name ===
"AbortError"
){
const timeoutErr =
new Error(
"timeout"
);
timeoutErr.code =
"timeout";
throw timeoutErr;
}

throw err;

}finally{
clearTimeout(
timer
);
}

}

function authHint(
testnet
){

return testnet
? "Ключ не принят (Testnet). Проверьте key/secret на testnet.bybit.com и права «Read»."
: "Ключ не принят (Mainnet). Если ключи с testnet.bybit.com — включите Testnet и сохраните снова.";

}

function parseBybitBody(
text
){

if(
!text?.trim()
){
return null;
}

try{
return JSON.parse(
text
);
}catch{
return null;
}

}

function formatApiError(
data,
{
testnet,
httpStatus
} = {}
){

const msg =
data?.retMsg ||
(
data?.retCode != null
? `Bybit error ${data.retCode}`
: null
);

if(
data?.retCode ===
10003 ||
httpStatus ===
401
){
return authHint(
testnet
);
}

return msg ||
(
httpStatus
? `Bybit HTTP ${httpStatus}`
: "Bybit API error"
);

}

async function privateGet(
path,
query,
isRetry =
false
){

const creds =
getCredentials();

if(
!creds
){
return {
ok:
false,
message:
"API keys not configured"
};
}

await ensureBybitTimeSync(
creds.testnet,
isRetry
);
await ensureProxyApiBase(
creds.testnet
);

const params =
new URLSearchParams(
query
);
const queryString =
params.toString();
const timestamp =
String(
signedNowMs()
);
const signBase =
`${timestamp}${creds.apiKey}${RECV_WINDOW}${queryString}`;
const sign =
signPayload(
creds.apiSecret,
signBase
);
const headers =
{
"X-BAPI-API-KEY":
creds.apiKey,
"X-BAPI-SIGN":
sign,
"X-BAPI-TIMESTAMP":
timestamp,
"X-BAPI-RECV-WINDOW":
RECV_WINDOW
};

let lastNetworkError =
null;
let lastAuthError =
null;
const getBases =
orderedApiBases(
creds.testnet
);

for(
const base of getBases
){
const url =
`${base}${path}?${queryString}`;
const isLastBase =
base ===
getBases[
getBases.length -
1
];

try{
const response =
await fetchWithTimeout(
url,
{
method:
"GET",
headers,
timeoutMs:
timeoutMsForApiHost(
url,
base,
isLastBase
)
}
);

const rawText =
await response.text();
const data =
parseBybitBody(
rawText
);

if(
data
){
rememberGoodApiBase(
creds.testnet,
base
);
}

if(
!data
){
const authLike =
response.status ===
401 ||
response.status ===
403;

if(
authLike
){
lastAuthError =
authHint(
creds.testnet
);
continue;
}

return {
ok:
false,
message:
formatApiError(
null,
{
testnet:
creds.testnet,
httpStatus:
response.status
}
)
};
}

if(
data.retCode !==
0
){

if(
data.retCode ===
10003
){
lastAuthError =
authHint(
creds.testnet
);
continue;
}

if(
!isRetry &&
isTimestampRecvWindowError(
data
)
){
return privateGet(
path,
query,
true
);
}

return {
ok:
false,
message:
formatApiError(
data,
{
testnet:
creds.testnet,
httpStatus:
response.status
}
),
retCode:
data.retCode
};
}

return {
ok:
true,
data
};
}catch(
err
){
lastNetworkError =
err;

if(
base ===
lastGoodApiBase ||
base ===
lastGoodApiBaseTestnet
){
rememberGoodApiBase(
creds.testnet,
""
);
}

}

}

if(
lastAuthError
){
return {
ok:
false,
message:
lastAuthError
};
}

return {
ok:
false,
message:
formatFetchError(
lastNetworkError,
creds.testnet
)
};

}


async function publicMarketGet(
path,
query
){

const creds =
getCredentials();
const testnet =
creds?.testnet ??
false;
const params =
new URLSearchParams(
query
);
const queryString =
params.toString();
const urlPath =
queryString
? `${path}?${queryString}`
: path;

const bases =
orderedApiBases(
testnet
);

for(
const base of bases
){
const url =
`${base}${urlPath}`;
const isLastBase =
base ===
bases[
bases.length -
1
];

try{
const response =
await fetchWithTimeout(
url,
{
method:
"GET",
timeoutMs:
timeoutMsForApiHost(
url,
base,
isLastBase
)
}
);

const rawText =
await response.text();
const data =
parseBybitBody(
rawText
);

if(
data?.retCode ===
0
){
rememberGoodApiBase(
testnet,
base
);
return {
ok:
true,
data
};
}
}catch{
/* try next base */
}

}

return {
ok:
false,
message:
"Instrument info unavailable"
};

}

async function privatePost(
path,
body,
isRetry =
false
){

const creds =
getCredentials();

if(
!creds
){
return {
ok:
false,
message:
"API keys not configured"
};
}

await ensureBybitTimeSync(
creds.testnet,
isRetry
);
await ensureProxyApiBase(
creds.testnet
);

const bodyStr =
JSON.stringify(
body ||
{}
);
const timestamp =
String(
signedNowMs()
);
const signBase =
`${timestamp}${creds.apiKey}${RECV_WINDOW}${bodyStr}`;
const sign =
signPayload(
creds.apiSecret,
signBase
);
const headers =
{
"Content-Type":
"application/json",
"X-BAPI-API-KEY":
creds.apiKey,
"X-BAPI-SIGN":
sign,
"X-BAPI-TIMESTAMP":
timestamp,
"X-BAPI-RECV-WINDOW":
RECV_WINDOW
};

let lastNetworkError =
null;
let lastAuthError =
null;
const postBases =
orderedApiBases(
creds.testnet
);

for(
const base of postBases
){
const url =
`${base}${path}`;
const isLastBase =
base ===
postBases[
postBases.length -
1
];

try{
const response =
await fetchWithTimeout(
url,
{
method:
"POST",
headers,
body:
bodyStr,
timeoutMs:
timeoutMsForApiHost(
url,
base,
isLastBase
)
}
);

const rawText =
await response.text();
const data =
parseBybitBody(
rawText
);

if(
data
){
rememberGoodApiBase(
creds.testnet,
base
);
}

if(
!data
){
const authLike =
response.status ===
401 ||
response.status ===
403;

if(
authLike
){
lastAuthError =
authHint(
creds.testnet
);
continue;
}

return {
ok:
false,
message:
formatApiError(
null,
{
testnet:
creds.testnet,
httpStatus:
response.status
}
)
};
}

if(
data.retCode !==
0
){

if(
data.retCode ===
10003
){
lastAuthError =
authHint(
creds.testnet
);
continue;
}

if(
!isRetry &&
isTimestampRecvWindowError(
data
)
){
return privatePost(
path,
body,
true
);
}

return {
ok:
false,
message:
formatApiError(
data,
{
testnet:
creds.testnet,
httpStatus:
response.status
}
),
retCode:
data.retCode
};
}

return {
ok:
true,
data
};
}catch(
err
){
lastNetworkError =
err;

if(
base ===
lastGoodApiBase ||
base ===
lastGoodApiBaseTestnet
){
rememberGoodApiBase(
creds.testnet,
""
);
}

}

}

if(
lastAuthError
){
return {
ok:
false,
message:
lastAuthError
};
}

return {
ok:
false,
message:
formatFetchError(
lastNetworkError,
creds.testnet
)
};

}

module.exports = {
privateGet,
privatePost,
publicMarketGet,
apiBases,
fetchWithTimeout,
parseBybitBody
};
