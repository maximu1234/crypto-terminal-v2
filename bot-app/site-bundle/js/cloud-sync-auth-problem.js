/**
 * Cloud auth problem banner. Algo Bot lite only.
 */
import {
isAlgoBotLiteShell
} from "./page-routes.js?v=1eaaaf64";

const AUTH_PROBLEM_KEY =
"ct_cloud_auth_problem_v1";

let cloudAuthProblem =
null;

let authRateLimitStrikes =
0;

let cloudAuthProblemBannerBound =
false;

let notifyAuth =
()=>{};

let onCloudSyncChange =
()=>{};

export function bindCloudAuthProblemUi(
hooks
){

if(
typeof hooks?.notifyAuth ===
"function"
){
notifyAuth =
hooks.notifyAuth;
}

if(
typeof hooks?.onCloudSyncChange ===
"function"
){
onCloudSyncChange =
hooks.onCloudSyncChange;
}

}

function readStoredAuthProblem(){

try{

const raw =
sessionStorage.getItem(
AUTH_PROBLEM_KEY
);

if(
!raw
){
return null;
}

const data =
JSON.parse(
raw
);

if(
!data?.message
){
return null;
}

return {
code:
String(
data.code ||
"auth"
),
message:
String(
data.message
),
at:
Number(
data.at
) ||
Date.now()
};

}catch{
return null;
}

}

cloudAuthProblem =
readStoredAuthProblem();

function writeStoredAuthProblem(
problem
){

try{

if(
!problem?.message
){
sessionStorage.removeItem(
AUTH_PROBLEM_KEY
);
return;
}

sessionStorage.setItem(
AUTH_PROBLEM_KEY,
JSON.stringify(
{
code:
problem.code ||
"auth",
message:
problem.message,
at:
problem.at ||
Date.now()
}
)
);

}catch{
/* ignore */
}

}

export function publishCloudAuthProblem(
code,
message
){

const next =
message
? {
code:
String(
code ||
"auth"
),
message:
String(
message
),
at:
Date.now()
}
: null;

cloudAuthProblem =
next;
writeStoredAuthProblem(
next
);

try{
window.dispatchEvent(
new CustomEvent(
"cloud-auth-problem",
{
detail:
next
}
)
);
}catch{
/* ignore */
}

notifyAuth();

}

export function getCloudAuthProblem(){

return cloudAuthProblem;

}

export function clearCloudAuthProblem(){

if(
!cloudAuthProblem
){
return;
}

publishCloudAuthProblem(
"",
""
);

}

function paintCloudAuthProblemBanner(){

const el =
document.getElementById(
"cloud-auth-problem-banner"
);

if(
!el
){
return;
}

const problem =
getCloudAuthProblem();

if(
!problem?.message
){
el.classList.add(
"hidden"
);
el.textContent =
"";
return;
}

el.classList.remove(
"hidden"
);
el.textContent =
problem.message;

}

export function mountCloudAuthProblemBanner(){

/* Red strip is Algo Bot only — Multichart users without remote bot must not see it. */
if(
!isAlgoBotLiteShell()
){
try{
document.getElementById(
"cloud-auth-problem-banner"
)?.remove();
}catch{
/* ignore */
}
return;
}

if(
typeof document ===
"undefined"
){
return;
}

let el =
document.getElementById(
"cloud-auth-problem-banner"
);

if(
!el
){

el =
document.createElement(
"div"
);
el.id =
"cloud-auth-problem-banner";
el.className =
"cloud-auth-problem-banner hidden";
el.setAttribute(
"role",
"alert"
);

const header =
document.querySelector(
"#header.app-page-header"
) ||
document.getElementById(
"header"
);

if(
header?.parentNode
){
header.parentNode.insertBefore(
el,
header.nextSibling
);
}else{
document.body.prepend(
el
);
}

}

paintCloudAuthProblemBanner();

if(
!cloudAuthProblemBannerBound
){
cloudAuthProblemBannerBound =
true;
window.addEventListener(
"cloud-auth-problem",
()=>{
paintCloudAuthProblemBanner();
}
);
onCloudSyncChange(
()=>{
paintCloudAuthProblemBanner();
}
);
}

}

export function getAuthRateLimitStrikes(){

return authRateLimitStrikes;

}

export function setAuthRateLimitStrikes(
value
){

authRateLimitStrikes =
Number(
value
) ||
0;

}
