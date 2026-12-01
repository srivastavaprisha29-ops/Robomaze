import test from 'node:test';
import assert from 'node:assert/strict';
import {createFlickDetector} from '../flick.mjs';
function pose(open){
 const p=Array.from({length:21},()=>({x:.5,y:.5,z:0}));
 p[0].y=.6;p[8].x=open?.6:.5;p[12].x=open?.6:.5;return p;
}
test('flick exposes normalized speed and duration',()=>{
 const d=createFlickDetector();d(pose(false),0,1);
 const hit=d(pose(true),50,1).hit;
 assert.ok(hit);assert.ok(Math.abs(hit.speed-20)<1e-8);assert.equal(hit.durationMs,50);
});
test('stale or reversed time cannot produce a hit',()=>{
 for(const t of [0,-1,250]){
 const d=createFlickDetector();d(pose(false),0,1);assert.equal(d(pose(true),t,1).hit,undefined);
 }
});
test('new hit requires open release before rearming',()=>{
 const d=createFlickDetector();d(pose(false),0,1);assert.ok(d(pose(true),50,1).hit);
 d(pose(false),240,1);assert.equal(d(pose(false),250,1).armed,false);
 d(pose(true),260,1);assert.equal(d(pose(false),270,1).armed,true);
});
