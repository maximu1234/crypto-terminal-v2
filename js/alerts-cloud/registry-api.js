/**
 * Small registry API so alerts.js and registry-sync.js do not import
 * each other. alerts.js binds the live functions at module load.
 */

const api =
{};

export function bindAlertsRegistryApi(
next
){

Object.assign(
api,
next ||
{}
);

}

function call(
name,
args
){

const fn =
api[name];

if(
typeof fn !==
"function"
){
throw new Error(
`alerts registry API is not bound: ${name}`
);
}

return fn(
...args
);

}

export function markAlertCloudSynced(
...args
){

return call(
"markAlertCloudSynced",
args
);

}

export function markAlertCloudId(
...args
){

return call(
"markAlertCloudId",
args
);

}

export function stripAlertFlagsNotInRegistry(
...args
){

return call(
"stripAlertFlagsNotInRegistry",
args
);

}

export function getActiveAlerts(
...args
){

return call(
"getActiveAlerts",
args
);

}

export function countAlertsOnChart(
...args
){

return call(
"countAlertsOnChart",
args
);

}

export function saveAlertsFromCloudMerge(
...args
){

return call(
"saveAlertsFromCloudMerge",
args
);

}

export function alertEntryKey(
...args
){

return call(
"alertEntryKey",
args
);

}

export function loadAllAlerts(
...args
){

return call(
"loadAllAlerts",
args
);

}

export function isAlertDeleted(
...args
){

return call(
"isAlertDeleted",
args
);

}

export function forgetAlertDeleted(
...args
){

return call(
"forgetAlertDeleted",
args
);

}

export function applyRemoteAlertRemoved(
...args
){

return call(
"applyRemoteAlertRemoved",
args
);

}

export function mergeAlertHistoryFromCloudEvents(
...args
){

return call(
"mergeAlertHistoryFromCloudEvents",
args
);

}
