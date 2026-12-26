import test from 'node:test';
import assert from 'node:assert/strict';
import {createMazeGesturePipeline,createHandSteering,createLandmarkFilter,createGestureControl} from '../mechanics.mjs';

const sample=(x=.5,y=.5)=>Array.from({length:21},(_,i)=>({x,y:y+(i===0?.1:0),z:0}));
const legacy=()=>({steering:createHandSteering(),filter:createLandmarkFilter(),gesture:createGestureControl()});
const offsets={right:[-.065,0],left:[.065,0],down:[0,.065],up:[0,-.065]};
function replay(pipeline,dt,position,mode='hold',duration=1400,rawVeto=true){
 const {steering,filter,gesture}=pipeline;
 const events=[];
 for(let t=0;t<=duration;t+=dt){
  const p=position(t);
  if(!p){steering.reset();filter(null,t);gesture.reset();continue;}
  const command=steering.update(filter(p,t),1,t,rawVeto?p:undefined);
  if(!steering.calibrated){gesture.reset();continue;}
  const {move}=gesture.update(command,t,mode);
  if(move)events.push({time:t,move});
 }
 return events;
}
for(const [direction,[dx,dy]] of Object.entries(offsets)){
 test('maze '+direction+' responds sooner and repeats faster at 16, 20 and 33 ms sampling',()=>{
  for(const dt of [16,20,33]){
   const position=t=>{let ramp=t<1000?Math.min(1,Math.max(0,(t-300)/80)):0;return sample(.5+dx*ramp,.5+dy*ramp);};
   const old=replay(legacy(),dt,position,'hold',1400,false);
   const next=replay(createMazeGesturePipeline(),dt,position);
   assert.ok(next[0].time<=old[0].time-dt);
   assert.ok(next.length>old.length);
   assert.ok(next.every(e=>e.move===direction&&e.time<1000));
  }
 });
}
test('neutral jitter does not move a calibrated robot',()=>{
 const result=replay(createMazeGesturePipeline(),16,t=>sample(.5+Math.sin(t)*.008,.5+Math.cos(t)*.008));
 assert.deepEqual(result,[]);
});
test('turning does not keep repeating the old direction',()=>{
 const events=replay(createMazeGesturePipeline(),20,t=>t<300?sample():t<700?sample(.43,.5):t<1100?sample(.5,.43):sample());
 assert.ok(events.some(e=>e.move==='right'));
 assert.ok(events.some(e=>e.move==='up'));
 assert.ok(events.every(e=>e.time<700||e.move!=='right'));
 assert.ok(events.every(e=>e.time<1100));
});
test('step mode moves once per sustained shift and rearms after center',()=>{
 const events=replay(createMazeGesturePipeline(),20,t=>t<300?sample():t<750?sample(.43):t<950?sample():t<1250?sample(.57):sample(),'step');
 assert.deepEqual(events.map(e=>e.move),['right','left']);
});
test('lost hand clears motion and requires fresh neutral calibration',()=>{
 const events=replay(createMazeGesturePipeline(),20,t=>t<300?sample():t<650?sample(.43):t<900?null:sample(.43));
 assert.ok(events.length>0);
 assert.ok(events.every(e=>e.time<650));
});
test('maze hold repeat uses a 100 ms interval',()=>{
 const {gesture}=createMazeGesturePipeline();
 assert.equal(gesture.update('right',0,'hold').move,undefined);
 assert.equal(gesture.update('right',24,'hold').move,'right');
 assert.equal(gesture.update('right',123,'hold').move,undefined);
 assert.equal(gesture.update('right',124,'hold').move,'right');
});
