import test from 'node:test';
import assert from 'node:assert/strict';
import {createMazeGesturePipeline,mazeRepeatInterval,mazeTurnAvailable} from '../mechanics.mjs';
const hand=(x=.5,y=.5)=>Array.from({length:21},(_,i)=>({x,y:y+(i===0?.1:0),z:0}));
test('adaptive interval decreases with displacement and stays bounded',()=>{
 assert.equal(mazeRepeatInterval(.32),150);
 assert.equal(mazeRepeatInterval(.9),70);
 assert.ok(mazeRepeatInterval(.65)<mazeRepeatInterval(.42));
 assert.equal(mazeRepeatInterval(10),70);
 assert.equal(mazeRepeatInterval(-1),150);
 assert.equal(mazeRepeatInterval(NaN),100);
 assert.equal(mazeRepeatInterval(1,true),150);
});
test('perpendicular open passages are turn opportunities in all directions',()=>{
 const vertical=[[1,0,1],[1,0,1],[1,0,1]];
 const horizontal=[[1,1,1],[0,0,0],[1,1,1]];
 assert.equal(mazeTurnAvailable(vertical,1,1,'up'),false);
 assert.equal(mazeTurnAvailable(vertical,1,1,'down'),false);
 assert.equal(mazeTurnAvailable(horizontal,1,1,'left'),false);
 assert.equal(mazeTurnAvailable(horizontal,1,1,'right'),false);
 for(const direction of ['up','down','left','right']){
  assert.equal(mazeTurnAvailable([[1,0,1],[0,0,0],[1,0,1]],1,1,direction),true);
 }
 assert.equal(mazeTurnAvailable([[1,1,1],[1,0,0],[1,0,1]],1,1,'right'),true);
 assert.equal(mazeTurnAvailable(undefined,1,1,'right'),false);
});
test('junction brake affects repeats but does not delay a newly confirmed turn',()=>{
 const {gesture}=createMazeGesturePipeline(), ctx={strength:1,junction:true};
 gesture.update('right',0,'adaptive',ctx);
 assert.equal(gesture.update('right',24,'adaptive',ctx).move,'right');
 assert.equal(gesture.update('right',94,'adaptive',ctx).move,undefined);
 gesture.update('up',95,'adaptive',ctx);
 assert.equal(gesture.update('up',119,'adaptive',ctx).move,'up');
});
test('fixed-speed and step modes ignore adaptive speed context',()=>{
 const {gesture}=createMazeGesturePipeline(), ctx={strength:1,junction:true};
 gesture.update('right',0,'repeat',ctx);
 assert.equal(gesture.update('right',24,'repeat',ctx).move,'right');
 assert.equal(gesture.update('right',123,'repeat',ctx).move,undefined);
 assert.equal(gesture.update('right',124,'repeat',ctx).move,'right');
 gesture.reset();
 gesture.update('right',0,'step',ctx);
 assert.equal(gesture.update('right',24,'step',ctx).move,'right');
 assert.equal(gesture.update('right',250,'step',ctx).move,undefined);
});
function simulate(shift,junction=false){
 const {filter,steering,gesture}=createMazeGesturePipeline(), events=[];
 for(let time=0;time<=1400;time+=20){
  const points=time<300||time>=1200?hand():hand(.5-shift);
  const command=steering.update(filter(points,time),1,time,points);
  if(!steering.calibrated){gesture.reset();continue;}
  const {move}=gesture.update(command,time,'adaptive',{strength:steering.strength,junction});
  if(move)events.push({move,time});
 }
 return events;
}
test('small intentional shifts steer and bigger shifts produce more moves',()=>{
 const small=simulate(.037),large=simulate(.10);
 assert.ok(small.length>0);
 assert.ok(large.length>small.length);
 assert.ok(large.every(e=>e.move==='right'&&e.time<1200));
 assert.ok(small.every(e=>e.move==='right'&&e.time<1200));
});
test('adaptive junction braking reduces repeats, without disabling steering',()=>{
 const normal=simulate(.10),turn=simulate(.10,true);
 assert.ok(turn.length>0&&turn.length<normal.length);
 assert.equal(turn[0].time,normal[0].time);
 assert.ok(turn.every(e=>e.time<1200));
});
test('tiny movement within the dead zone does not produce motion',()=>{
 assert.deepEqual(simulate(.012),[]);
});
