import {createMazeGesturePipeline} from '../mechanics.mjs';
import {pathToFileURL} from 'node:url';

// Deterministic synthetic hand geometry, not captured webcam data.
const shape=[[0,.1],[-.035,.063],[-.06,.03],[-.08,0],[-.095,-.025],[-.04,0],[-.04,-.04],[-.04,-.075],[-.04,-.105],[0,0],[0,-.055],[0,-.09],[0,-.135],[.035,0],[.035,-.045],[.035,-.075],[.035,-.11],[.07,.02],[.07,-.015],[.07,-.04],[.07,-.068]];
export function syntheticHand(dx=0,dy=0,aspect=1,palmScale=1,noise=0,time=0){
 return shape.map(([x,y],i)=>({x:.5+(x*palmScale-dx*.1*palmScale+noise*Math.sin(time*.17+i))/aspect,y:.5+y*palmScale+dy*.1*palmScale+noise*Math.cos(time*.13+i),z:0}));
}
const dirs={right:[1,0],left:[-1,0],up:[0,-1],down:[0,1]};
export function replay({dt=20,aspect=1,pose,mode='step',duration=1200,responsive=true}){
 const {filter,steering,gesture}=createMazeGesturePipeline({responsive});
 const events=[];
 for(let time=0;time<=duration;time+=dt){
  const p=pose(time);
  if(!p){filter(null,time);steering.reset();gesture.reset();continue;}
  const command=steering.update(filter(p,time),aspect,time,p);
  if(!steering.calibrated){gesture.reset();continue;}
  const {move}=gesture.update(command,time,mode,{strength:steering.strength});
  if(move)events.push({time,move});
 }
 return events;
}
const percentile=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.ceil(a.length*p)-1]:null;
export function runComparison(){
 const trials=[];
 for(const dt of [16,20,33,50])for(const aspect of [1,4/3,16/9])for(const scale of [.7,1.2])for(const strength of [.42,.65,1])for(const ramp of [40,90])for(const [expected,[dx,dy]] of Object.entries(dirs)){
  const onset=300, end=800;
  const pose=t=>{const f=t<end?Math.max(0,Math.min(1,(t-onset)/ramp))*strength:0;return syntheticHand(dx*f,dy*f,aspect,scale,.001,t)};
  trials.push({dt,aspect,pose,expected,onset,end});
 }
 const safety=[];
 for(const dt of [16,20,33,50])for(const aspect of [1,16/9]){
  safety.push({dt,aspect,pose:t=>syntheticHand(Math.sin(t)*.06,Math.cos(t)*.06,aspect,1,.002,t)});
  for(const [dx,dy] of Object.values(dirs)){
   // A single-frame spurious displacement must never trigger a move.
   const spike=Math.ceil(300/dt)*dt;
   safety.push({dt,aspect,pose:t=>syntheticHand(t===spike?dx:0,t===spike?dy:0,aspect,1,.001,t)});
  }
 }
 function summarize(responsive){
  const delays=[];let correct=0,wrong=0,missed=0,neutralFalse=0;
  for(const trial of trials){const e=replay({...trial,responsive});if(e.length===1&&e[0].move===trial.expected&&e[0].time>=trial.onset&&e[0].time<trial.end){correct++;delays.push(e[0].time-trial.onset);}else if(!e.length)missed++;else wrong++;}
  for(const trial of safety)if(replay({...trial,responsive}).length)neutralFalse++;
  return {correct,wrong,missed,neutralFalse,p50Ms:percentile(delays,.5),p95Ms:percentile(delays,.95),maxMs:percentile(delays,1)};
 }
 return {synthetic:true,positiveTrials:trials.length,neutralAndSpikeTrials:safety.length,baseline:summarize(false),responsive:summarize(true)};
}
if(import.meta.url===pathToFileURL(process.argv[1]??'.').href) console.log(JSON.stringify(runComparison(),null,2));
