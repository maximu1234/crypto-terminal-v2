/**
 * Локальный HTTP для site-bundle — надёжнее custom protocol для /css, /js (type=module).
 * Порт фиксированный / сохранённый: localStorage (сессия) привязан к origin.
 */
const http =
require(
"http"
);
const https =
require(
"https"
);
const fs =
require(
"fs"
);
const path =
require(
"path"
);
const {
app
} =
require(
"electron"
);
const {
net
} =
require(
"electron"
);
const {
resolveBundleFile,
getMime
} =
require(
"./site-protocol.cjs"
);
const {
dominanceHttpResult
} =
require(
"./dominance-local.cjs"
);
const {
getRelayHttpsAgent
} =
require(
"./app-proxy-socks-relay.cjs"
);
const {
getSystemProxyAgent
} =
require(
"./system-proxy-agent.cjs"
);

const DEFAULT_LOCAL_SITE_PORT =
47391;
const BINGX_API_BASE =
"https://open-api.bingx.com";
const MOEX_ISS_BASE =
"https://iss.moex.com";

function isPublicBingxPath(
raw
){

if(
typeof raw !==
"string" ||
raw.includes(
".."
) ||
raw.includes(
"\\"
)
){
return false;
}

const pathname =
raw.split(
"?"
)[
0
];

return pathname.startsWith(
"/openApi/swap/v2/quote/"
) ||
pathname.startsWith(
"/openApi/swap/v3/quote/"
) ||
pathname ===
"/openApi/swap/v2/server/time" ||
pathname.startsWith(
"/openApi/spot/v1/ticker/"
);

}

function isPublicMoexIssPath(
raw
){

if(
typeof raw !==
"string" ||
raw.includes(
".."
) ||
raw.includes(
"\\"
)
){
return false;
}

const pathname =
raw.split(
"?"
)[
0
];

if(
pathname ===
"/iss.json" ||
pathname ===
"/iss/index.json" ||
pathname ===
"/iss/engines.json"
){
return true;
}

if(
!pathname.startsWith(
"/iss/engines/"
)
){
return false;
}

if(
pathname.includes(
"/orderbook"
) ||
pathname.includes(
"/trades"
)
){
return false;
}

return (
pathname.includes(
"/securities"
) ||
pathname.includes(
"/candles"
) ||
pathname.includes(
"/candleborders"
) ||
pathname.endsWith(
".json"
)
);

}
const PORT_FILE =
"local-site-port.json";

function portConfigPath(){

return path.join(
app.getPath(
"userData"
),
PORT_FILE
);

}

function readSavedPort(){

try{
const port =
Number(
JSON.parse(
fs.readFileSync(
portConfigPath(),
"utf8"
)
)?.port
);

if(
Number.isInteger(
port
) &&
port >
0 &&
port <
65536
){
return port;
}
}catch{
/* ignore */
}

return null;

}

function writeSavedPort(
port
){

try{
fs.mkdirSync(
path.dirname(
portConfigPath()
),
{
recursive:
true
}
);
fs.writeFileSync(
portConfigPath(),
JSON.stringify(
{
port
}
)
);
}catch{
/* ignore */
}

}

function readRequestBody(
req
){

return new Promise(
(
resolve,
reject
)=>{

const chunks =
[];

req.on(
"data",
chunk=>{
chunks.push(
chunk
);
}
);

req.on(
"end",
()=>{
resolve(
Buffer.concat(
chunks
)
);
}
);

req.on(
"error",
reject
);

}
);

}

async function serveBingxProxy(
reqUrl,
res
){

const apiPath =
reqUrl.searchParams.get(
"path"
) ||
"";

if(
!isPublicBingxPath(
apiPath
)
){
res.writeHead(
400,
{
"Content-Type":
"application/json; charset=utf-8",
"Access-Control-Allow-Origin":
"*"
}
);
res.end(
JSON.stringify({
code:
-1,
msg:
"invalid path"
})
);
return;
}

const upstream =
await net.fetch(
`${BINGX_API_BASE}${apiPath}`,
{
headers:{
Accept:
"application/json",
"User-Agent":
"Multichart-Desktop/1.0"
}
}
);

const buf =
Buffer.from(
await upstream.arrayBuffer()
);

res.writeHead(
upstream.status,
{
"Content-Type":
upstream.headers.get(
"content-type"
) ||
"application/json",
"Access-Control-Allow-Origin":
"*",
"Cache-Control":
"no-cache"
}
);
res.end(
buf
);

}

function isTlsCertError(
err
){

const code =
String(
err?.code ||
""
);
const message =
String(
err?.message ||
""
);

return code ===
"SELF_SIGNED_CERT_IN_CHAIN" ||
code ===
"UNABLE_TO_VERIFY_LEAF_SIGNATURE" ||
code ===
"DEPTH_ZERO_SELF_SIGNED_CERT" ||
code ===
"ERR_TLS_CERT_ALTNAME_INVALID" ||
code ===
"CERT_HAS_EXPIRED" ||
/certificate|altname/i.test(
message
);

}

function httpsGetBuffer(
url,
timeoutMs,
insecure
){

return new Promise(
(
resolve,
reject
)=>{

const parsed =
new URL(
url
);
const agent =
getRelayHttpsAgent() ||
getSystemProxyAgent();
const req =
https.request(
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
"GET",
agent:
agent ||
undefined,
rejectUnauthorized:
insecure
? false
: undefined,
headers:{
Accept:
"application/json",
"User-Agent":
"Multichart-Desktop/1.0"
}
},
upstream=>{

const chunks =
[];

upstream.on(
"data",
chunk=>{
chunks.push(
chunk
);
}
);

upstream.on(
"end",
()=>{
resolve({
status:
upstream.statusCode ||
502,
contentType:
upstream.headers[
"content-type"
] ||
"application/json",
body:
Buffer.concat(
chunks
)
});
}
);

}
);

req.setTimeout(
timeoutMs,
()=>{
req.destroy(
new Error(
"MOEX timeout"
)
);
}
);

req.on(
"error",
reject
);
req.end();

}
);

}

async function serveMoexProxy(
reqUrl,
res
){

const apiPath =
reqUrl.searchParams.get(
"path"
) ||
"";

if(
!isPublicMoexIssPath(
apiPath
)
){
res.writeHead(
400,
{
"Content-Type":
"application/json; charset=utf-8",
"Access-Control-Allow-Origin":
"*"
}
);
res.end(
JSON.stringify({
code:
-1,
msg:
"invalid path"
})
);
return;
}

const upstreamUrl =
`${MOEX_ISS_BASE}${apiPath}`;
let upstream;

try{
upstream =
await httpsGetBuffer(
upstreamUrl,
20000,
false
);
}catch(
err
){

if(
!isTlsCertError(
err
)
){
throw err;
}

upstream =
await httpsGetBuffer(
upstreamUrl,
20000,
true
);
const text =
upstream.body.toString(
"utf8"
).trim();

if(
!text.startsWith(
"{"
) &&
!text.startsWith(
"["
)
){
throw new Error(
"MOEX ответил не JSON"
);
}

}

res.writeHead(
upstream.status,
{
"Content-Type":
upstream.contentType,
"Access-Control-Allow-Origin":
"*",
"Cache-Control":
"no-cache"
}
);
res.end(
upstream.body
);

}

async function serveDominance(
res
){

const result =
await dominanceHttpResult();

if(
res.headersSent
){
return;
}

res.writeHead(
result.status,
{
"Content-Type":
"application/json; charset=utf-8",
"Access-Control-Allow-Origin":
"*",
"Cache-Control":
result.cacheControl
}
);
res.end(
result.body
);

}

function createRequestHandler({
bundleRoot,
remoteApiOrigin
}){

return (
req,
res
)=>{

void (
async()=>{

try{
const reqUrl =
new URL(
req.url ||
"/",
"http://127.0.0.1"
);

if(
reqUrl.pathname ===
"/api/bingx"
){
await serveBingxProxy(
reqUrl,
res
);
return;
}

if(
reqUrl.pathname ===
"/api/moex"
){
await serveMoexProxy(
reqUrl,
res
);
return;
}

if(
reqUrl.pathname ===
"/api/dominance"
){
await serveDominance(
res
);
return;
}

if(
reqUrl.pathname.startsWith(
"/api/"
)
){

const remote =
`${String(
remoteApiOrigin
).replace(
/\/$/,
""
)}${reqUrl.pathname}${reqUrl.search}`;
const body =
req.method !==
"GET" &&
req.method !==
"HEAD"
? await readRequestBody(
req
)
: undefined;
const headers =
{
...req.headers
};
delete headers.host;
delete headers.connection;
const upstream =
await net.fetch(
remote,
{
method:
req.method,
headers,
body
}
);
const outHeaders =
Object.fromEntries(
upstream.headers.entries()
);
outHeaders[
"Access-Control-Allow-Origin"
] =
"*";
res.writeHead(
upstream.status,
outHeaders
);
const buf =
Buffer.from(
await upstream.arrayBuffer()
);
res.end(
buf
);
return;
}

const filePath =
resolveBundleFile(
bundleRoot,
reqUrl.pathname
);

if(
!filePath
){
res.writeHead(
404,
{
"Content-Type":
"text/plain; charset=utf-8"
}
);
res.end(
`Not Found: ${reqUrl.pathname}`
);
return;
}

res.writeHead(
200,
{
"Content-Type":
getMime(
filePath
),
"Access-Control-Allow-Origin":
"*",
"Cross-Origin-Resource-Policy":
"cross-origin",
"Cache-Control":
"no-cache"
}
);
fs.createReadStream(
filePath
).pipe(
res
);

}catch(
err
){
if(
!res.headersSent
){
res.writeHead(
500,
{
"Content-Type":
"text/plain; charset=utf-8"
}
);
}
res.end(
String(
err?.message ||
err
)
);
}

}
)();

};

}

function listenServer(
server,
port
){

return new Promise(
(
resolve,
reject
)=>{

const onError =
err=>{
server.off(
"listening",
onListening
);
reject(
err
);
};

const onListening =
()=>{
server.off(
"error",
onError
);
resolve(
server.address()
);
};

server.once(
"error",
onError
);
server.once(
"listening",
onListening
);
server.listen(
port,
"127.0.0.1"
);

}
);

}

function startLocalSiteServer({
bundleRoot,
remoteApiOrigin
}){

const savedPort =
readSavedPort();
const portCandidates =
[];

if(
savedPort !=
null
){
portCandidates.push(
savedPort
);
}

if(
!portCandidates.includes(
DEFAULT_LOCAL_SITE_PORT
)
){
portCandidates.push(
DEFAULT_LOCAL_SITE_PORT
);
}

portCandidates.push(
0
);

return (
async()=>{

for(
const port of portCandidates
){

const server =
http.createServer(
createRequestHandler(
{
bundleRoot,
remoteApiOrigin
}
)
);

try{
const addr =
await listenServer(
server,
port
);
const actualPort =
typeof addr ===
"object" &&
addr?.port
? addr.port
: port;

writeSavedPort(
actualPort
);

const origin =
`http://127.0.0.1:${actualPort}`;

return {
origin,
close:()=>
new Promise(
resolveClose=>{
server.close(
()=>{
resolveClose();
}
);
}
)
};
}catch(
err
){

if(
err?.code ===
"EADDRINUSE"
){
try{
server.close();
}catch{
/* ignore */
}
continue;
}

throw err;

}

}

throw new Error(
"local site server: could not bind"
);

}
)();

}

module.exports =
{
startLocalSiteServer,
DEFAULT_LOCAL_SITE_PORT
};
