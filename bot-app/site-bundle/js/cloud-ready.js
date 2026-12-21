/**
 * Cloud/auth boot wait. Lives outside auth-ui so alert registry
 * can wait for login without importing the settings UI module.
 */
import {
isCloudLoggedIn
} from "./cloud-sync.js?v=b6f1dbde";

import {
readAlertTokenSync
} from "./alert-auth-cache.js?v=5e90d574";

let initPromise =
null;

export function ensureCloudReady(){

if(
!initPromise
){
initPromise =
Promise.race([
import(
"./auth-ui.js?v=d5cd6481"
).then(
m=>
m.startAuthUiInit()
),
new Promise(
resolve=>{
setTimeout(
()=>{

if(
!isCloudLoggedIn() &&
!readAlertTokenSync()?.user
){
console.warn(
"[Multichart] cloud init timeout — страница продолжит без ожидания"
);
}else{
/* cloud sync continues in background */
}

resolve();
},
8000
);
}
)
]);
}

return initPromise;

}
