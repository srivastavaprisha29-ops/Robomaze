const $=id=>document.getElementById(id);
const video=$('video'), status=$('status'), trials=[];
let stream=null, tracker=null, frame=0, active=null, generation=0, lastVideo=-1;
function stop(){
  generation++; cancelAnimationFrame(frame); active=null;
  stream?.getTracks().forEach(t=>t.stop()); stream=null;
  tracker?.close(); tracker=null; video.srcObject=null;
  $('record').disabled=true; $('enable').disabled=false; $('label').disabled=false;
  status.textContent='Camera off; unfinished trial discarded.';
}
$('stop').onclick=stop;
window.addEventListener('pagehide',stop);
$('enable').onclick=async()=>{
  const token=++generation; $('enable').disabled=true;
  try{
    const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},frameRate:{ideal:60}},audio:false});
    if(token!==generation){s.getTracks().forEach(t=>t.stop());return;}
    stream=s; video.srcObject=s; await video.play();
    const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
    const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs');
    const files=await FilesetResolver.forVisionTasks(base+'/wasm');
    const model=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:1});
    if(token!==generation){model.close();return;}
    tracker=model; lastVideo=-1; $('record').disabled=false; status.textContent='Ready';
    frame=requestAnimationFrame(tick);
  }catch(e){if(token===generation){stop();status.textContent='Camera/model unavailable: '+e.message;}}
};
$('record').onclick=()=>{
  if(!tracker||active)return;
  active={id:crypto.randomUUID(),expected:$('label').value==='neutral'?null:$('label').value,onset:null,aspect:video.videoWidth/video.videoHeight,frames:[],start:performance.now()};
  $('record').disabled=true; $('label').disabled=true;
};
function tick(now){
  if(!tracker)return;
  try{
    if(active){
      const elapsed=now-active.start;
      if(active.onset===null&&elapsed>=800){active.onset=elapsed;status.textContent=active.expected?'Move '+active.expected+' now':'Stay neutral';}
      else if(active.onset===null)status.textContent='Hold still — preparing';
      if(video.readyState>=2&&video.currentTime!==lastVideo){
        lastVideo=video.currentTime;
        const points=tracker.detectForVideo(video,now).landmarks[0]??null;
        active.frames.push({time:elapsed,points});
      }
      if(active.onset!==null&&elapsed-active.onset>=1500){
        const {start,...trial}=active;
        if(trial.frames.length>=3)trials.push(trial);
        active=null; $('record').disabled=false; $('label').disabled=false; $('save').disabled=!trials.length;
        status.textContent=trials.length+' trials saved locally. Onset is prompt time, not measured movement onset.';
      }
    }
    frame=requestAnimationFrame(tick);
  }catch(e){stop();status.textContent='Recording failed: '+e.message;}
}
$('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,onsetType:'prompt',trials},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='robomaze-gestures.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
