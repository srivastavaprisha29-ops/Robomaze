import test from 'node:test';
import assert from 'node:assert/strict';
import {usableHand} from '../camera.mjs';
import {benchmarkGestures} from '../gesture-benchmark.mjs';
const hand=(x=.5)=>Array.from({length:21},(_,i)=>({x,y:i===0?.6:.5,z:0}));
test('reject clipped palm and collapsed geometry',()=>{
  assert.equal(usableHand(hand()),true);
  assert.equal(usableHand(hand(1.1)),false);
  assert.equal(usableHand(hand().map(p=>({...p,y:.5}))),false);
});
test('benchmark distinguishes neutral success from missed gesture',()=>{
  const frames=Array.from({length:30},(_,i)=>({time:i*20,points:hand()}));
  const result=benchmarkGestures([{id:'neutral',expected:null,onset:300,frames},{id:'miss',expected:'right',onset:300,frames}]);
  assert.equal(result.accuracy,.5);
  assert.equal(result.recall,0);
  assert.equal(result.falseActivationRate,0);
  assert.equal(result.p95LatencyMs,null);
});
test('benchmark recognizes a sustained intentional gesture',()=>{
  const frames=Array.from({length:40},(_,i)=>({time:i*20,points:hand(i<15?.5:.35)}));
  const result=benchmarkGestures([{id:'right',expected:'right',onset:300,frames}]);
  assert.equal(result.accuracy,1);
  assert.equal(result.tp,1);
  assert.ok(result.p95LatencyMs>=0);
});
