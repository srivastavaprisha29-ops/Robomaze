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
