const modes=['maze','dance','punch','punch-pro','wars'];
export function createProgression(storage,key='robomaze.progress.v1'){
 let records={};
 try{const data=JSON.parse(storage.getItem(key));if(data?.version===1)for(const mode of modes){const r=data.records?.[mode];if(Number.isFinite(r?.best)&&r.best>=0&&Number.isSafeInteger(r.plays)&&r.plays>=0)records[mode]={best:r.best,plays:r.plays};}}catch{}
 const snapshot=()=>Object.fromEntries(Object.entries(records).map(([k,v])=>[k,{...v}]));
 return {snapshot,record(mode,score){
 if(!modes.includes(mode)||!Number.isFinite(score)||score<0)throw new RangeError('Invalid score');
 const r=records[mode]??{best:0,plays:0};
 records[mode]={best:Math.max(r.best,score),plays:Math.min(Number.MAX_SAFE_INTEGER,r.plays+1)};
 let persisted=false;try{storage.setItem(key,JSON.stringify({version:1,records}));persisted=true;}catch{}
 return { ...records[mode],persisted};
 }};
}
