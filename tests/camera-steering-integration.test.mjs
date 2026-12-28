import test from 'node:test';
import assert from 'node:assert/strict';
import {handCamera} from '../camera.mjs';
import {syntheticHand} from '../tools/steering-comparison.mjs';

// Exercise the actual camera loop with a deterministic detector and video
// callback, rather than pretending synthetic landmarks are a physical webcam.
for(const videoFrameAPI of [true,false]){
 test(`camera loop ${videoFrameAPI?'with a silent video-frame API':'without video-frame API'}: calibrates, drives, brakes, resets, and cancels`,async()=>{
  const originals=new Map();
  const install=(key,value)=>{originals.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});};
  let pending=null, nextId=0, cancelled=0, stopped=0, inferred=0;
  let mediaTime=0, clock=1000, watchdog=null, points=syntheticHand(), blocked=false, videoRequests=0;
  const states=[], statuses=[], movements=[], readouts=[], metrics=[];
  const request=cb=>{assert.equal(pending,null);pending={cb,id:++nextId};return nextId;};
  const cancel=id=>{if(pending?.id===id){cancelled++;pending=null;}};
  const video={readyState:2,videoWidth:640,videoHeight:640,currentTime:0,async play(){},pause(){},srcObject:null};
  if(videoFrameAPI){video.requestVideoFrameCallback=()=>{videoRequests++;return 999;};video.cancelVideoFrameCallback=()=>{};}
  const track=new EventTarget();track.stop=()=>stopped++;
  const doc=new EventTarget();doc.hidden=false;doc.createElement=()=>({getContext:()=>null});
  install('navigator',{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[track],getVideoTracks:()=>[track]})}});
  install('document',doc);install('requestAnimationFrame',request);install('cancelAnimationFrame',cancel);
  install('performance',{now:()=>clock});
  install('setInterval',cb=>{watchdog=cb;return 1;});install('clearInterval',()=>{watchdog=null;});
  const camera=handCamera({video,status:s=>statuses.push(s),state:s=>states.push(s),mode:()=> 'adaptive',hand:()=>{},
   canMove:()=>!blocked,atJunction:()=>false,steeringState:s=>readouts.push(s),onMetrics:m=>metrics.push(m),
   direction:move=>{movements.push(move);return true;},createTracker:async()=>({detectForVideo(){inferred++;return {landmarks:points?[points]:[],handedness:[[{categoryName:'Right',score:.9}]]};}})});
  function frame(newFrame=true){
   clock+=29;
   assert.ok(pending);const callback=pending.cb;pending=null;
   if(newFrame)mediaTime+=.033;
   video.currentTime=mediaTime;
   callback(performance.now());
  }
  try{
   await camera.start();assert.equal(states.at(-1),'live');
   for(let i=0;i<9;i++)frame();
   assert.equal(readouts.at(-1).calibrated,true);assert.equal(videoRequests,0);
   const n=inferred;frame(false);assert.equal(inferred,n);
   blocked=true;points=syntheticHand(1,0);
   for(let i=0;i<4;i++)frame();
   assert.equal(movements.length,0);assert.match(statuses.at(-1),/Wall ahead/);
   blocked=false;frame();assert.deepEqual(movements,['right']);
   points=syntheticHand(0,0);frame();const count=movements.length;
   for(let i=0;i<5;i++)frame();assert.equal(movements.length,count);
   assert.ok(camera.diagnostics.frameToMoveP95Ms>=0);assert.ok(metrics.some(x=>x?.fps>0));
   points=null;frame();assert.equal(readouts.at(-1),null);
   points=syntheticHand();for(let i=0;i<9;i++)frame();assert.equal(readouts.at(-1).calibrated,true);
   clock+=430;assert.ok(watchdog);watchdog();assert.equal(readouts.at(-1),null);assert.match(statuses.at(-1),/paused/);
   points=syntheticHand();for(let i=0;i<9;i++)frame();assert.equal(readouts.at(-1).calibrated,true);
   camera.stop();assert.equal(pending,null);assert.equal(stopped,1);assert.equal(cancelled,1);assert.equal(states.at(-1),'off');assert.equal(metrics.at(-1),null);assert.equal(watchdog,null);
  }finally{
   if(camera.active)camera.stop();
   for(const [key,descriptor] of originals){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}
  }
 });
}
