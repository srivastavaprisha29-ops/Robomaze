export function createCameraDiagnostics(windowMs=2000){
 let times=[], gaps=0, last=null;
 return {
  sample(now){
   if(!Number.isFinite(now))return;
   if(last!==null&&now<=last)return;
   if(last!==null&&now-last>200)gaps++;
   last=now; times.push(now);
   while(times.length>1&&times[0]<now-windowMs)times.shift();
  },
  snapshot(now){
   const elapsed=times.at(-1)-times[0];
   const fps=times.length>1&&elapsed>0?(times.length-1)*1000/elapsed:null;
   return {fps,gaps,stalled:last!==null&&now-last>350,samples:times.length};
  }
 };
}
export async function acquireCamera(mediaDevices){
 const profiles=[{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:60}},{facingMode:'user',width:{ideal:480},frameRate:{ideal:30}},true];
 for(let i=0;i<profiles.length;i++){
  try{return await mediaDevices.getUserMedia({video:profiles[i],audio:false});}
  catch(e){if(!['OverconstrainedError','NotReadableError'].includes(e.name)||i===profiles.length-1)throw e;}
 }
}

export function assessLighting(rgba){
 if(!rgba.length||rgba.length%4) return null;
 let sum=0,dark=0,bright=0,n=rgba.length/4;
 for(let i=0;i<rgba.length;i+=4){
  const y=.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2];
  sum+=y;dark+=Number(y<35);bright+=Number(y>235);
 }
 return {mean:sum/n,darkFraction:dark/n,brightFraction:bright/n,quality:dark/n>.65?'low-light':bright/n>.65?'overexposed':'normal'};
}
export function createHandednessStabilizer(required=3){
 let current=null,candidate=null,count=0;
 return {update(category){
  const label=category?.categoryName;
  if(!['Left','Right'].includes(label)||!(category.score>=.7)){candidate=null;count=0;return current;}
  if(label!==candidate){candidate=label;count=0;}
  if(++count>=required)current=label;
  return current;
 },reset(){current=candidate=null;count=0;}};
}

export function createAdaptiveCadence(){
 let average=null,interval=15,slow=0,fast=0;
 return {sample(ms){
  if(!Number.isFinite(ms)||ms<0)return interval;
  average=average===null?ms:.85*average+.15*ms;
  if(average>interval*.8){slow++;fast=0;}
  else if(average<interval*.4){fast++;slow=0;}
  else {slow=fast=0;}
  if(slow>=8){interval=Math.min(50,interval+5);slow=0;}
  if(fast>=60){interval=Math.max(15,interval-5);fast=0;}
  return interval;
 },get interval(){return interval;}};
}
