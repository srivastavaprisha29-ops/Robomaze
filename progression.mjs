const modes=['maze','dance','punch','punch-pro','wars'];
export function createProgression(storage,key='robomaze.progress.v1'){
 const records={},pending={};
 function refresh(){
  try{const data=JSON.parse(storage.getItem(key));if(data?.version===1)for(const mode of modes){
   const r=data.records?.[mode];if(Number.isFinite(r?.best)&&r.best>=0&&Number.isSafeInteger(r.plays)&&r.plays>=0){
    const old=records[mode]??{best:0,plays:0};
    records[mode]={best:Math.max(old.best,r.best),plays:Math.max(old.plays,r.plays)};
   }
  }}catch{}
 }
 function combined(mode){const r=records[mode]??{best:0,plays:0},p=pending[mode]??{best:0,plays:0};return {best:Math.max(r.best,p.best),plays:Math.min(Number.MAX_SAFE_INTEGER,r.plays+p.plays)};}
 function snapshot(){refresh();return Object.fromEntries(modes.filter(m=>records[m]||pending[m]).map(m=>[m,combined(m)]));}
 refresh();
 return {snapshot,record(mode,score){
  if(!modes.includes(mode)||!Number.isFinite(score)||score<0)throw new RangeError('Invalid score');
  refresh();const p=pending[mode]??{best:0,plays:0};
  pending[mode]={best:Math.max(p.best,score),plays:Math.min(Number.MAX_SAFE_INTEGER,p.plays+1)};
  const next=snapshot();let persisted=false;
  try{storage.setItem(key,JSON.stringify({version:1,records:next}));Object.assign(records,next);for(const m of modes)delete pending[m];persisted=true;}catch{}
  if(persisted&&typeof window!=='undefined')window.dispatchEvent(new Event('robomaze:progress'));
  return {...next[mode],persisted};
 }};
}
