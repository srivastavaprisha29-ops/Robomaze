import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameGate,createControlMetrics} from '../camera-quality.mjs';
import {createMazeGesturePipeline} from '../mechanics.mjs';
import {runComparison, replay, syntheticHand} from '../tools/steering-comparison.mjs';

test('responsive steering improves synthetic latency without losing accepted trials or increasing false movements',()=>{
 const r=runComparison();
 assert.equal(r.baseline.correct,r.positiveTrials);
 assert.equal(r.responsive.correct,r.positiveTrials);
 assert.equal(r.responsive.neutralFalse,0);
 assert.equal(r.responsive.missed,0);
 assert.equal(r.responsive.wrong,0);
 assert.ok(r.responsive.p50Ms<=r.baseline.p50Ms*.85);
 assert.ok(r.responsive.maxMs<=r.baseline.maxMs);
 assert.ok(r.responsive.p95Ms<=r.baseline.p95Ms);
});

test('the new frame gate accepts near-cadence fresh frames but never duplicates or queues them',()=>{
 const gate=createFrameGate();
 assert.equal(gate.accept(0,0,35),true);
 assert.equal(gate.accept(32,0,35),false);
 assert.equal(gate.accept(33,1,35),true);
 assert.equal(gate.accept(48,2,35),false);
 assert.equal(gate.accept(66,3,35),true);
 assert.equal(gate.accept(1000,99,35),true);
 assert.equal(gate.accept(1000,100,35),false);
});

test('wall commands do not consume repeat timing or require step release',()=>{
 for(const mode of ['adaptive','repeat','step']){
  const {gesture}=createMazeGesturePipeline();
  gesture.update('right',0,mode,{blocked:true});
  assert.equal(gesture.update('right',20,mode,{blocked:true}).phase,'blocked');
  assert.equal(gesture.update('right',21,mode,{blocked:false}).move,'right');
  assert.equal(gesture.update('right',22,mode,{blocked:false}).move,undefined);
 }
});

test('trackers halt on return, turn and loss on different sampling rates',()=>{
 for(const dt of [16,20,33,50]){
  const events=replay({dt,mode:'adaptive',duration:1600,pose:t=>t<300?syntheticHand():t<650?syntheticHand(1):t<1000?syntheticHand(0,-1):t<1200?syntheticHand():null});
  assert.ok(events.some(e=>e.move==='right'));
  assert.ok(events.some(e=>e.move==='up'));
  assert.ok(events.every(e=>e.time<650||e.move!=='right'));
  assert.ok(events.every(e=>e.time<1000));
 }
});

test('rolling timing metrics exclude invalid observations, cap sample counts and reset',()=>{
 const m=createControlMetrics(3);
 for(const n of [100,10,20,30,NaN,-1])m.inference(n);
 assert.deepEqual(m.snapshot(),{inferenceP95Ms:30,frameToMoveP95Ms:null,inferenceSamples:3,moveSamples:0});
 m.move(17);assert.equal(m.snapshot().frameToMoveP95Ms,17);
 m.reset();assert.equal(m.snapshot().moveSamples,0);assert.equal(m.snapshot().inferenceP95Ms,null);
});
