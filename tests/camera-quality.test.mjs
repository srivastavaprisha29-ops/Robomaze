import test from 'node:test';
import assert from 'node:assert/strict';
import {createCameraDiagnostics,acquireCamera} from '../camera-quality.mjs';
test('frame diagnostics estimate processed FPS and stalls',()=>{
 const d=createCameraDiagnostics();
 for(let i=0;i<=60;i++)d.sample(i*1000/60);
 assert.ok(Math.abs(d.snapshot(1000).fps-60)<.001);
 assert.equal(d.snapshot(1400).stalled,true);
 d.sample(1500);assert.equal(d.snapshot(1500).gaps,1);
});
test('capture falls back on constraint failure',async()=>{
 let calls=0;
 const result=await acquireCamera({getUserMedia:async c=>{calls++;if(calls===1)throw Object.assign(new Error(),{name:'OverconstrainedError'});return c;}});
 assert.equal(calls,2);assert.equal(result.video.frameRate.ideal,30);
});
test('permission denial is not retried',async()=>{
 let calls=0;
 await assert.rejects(acquireCamera({getUserMedia:async()=>{calls++;throw Object.assign(new Error(),{name:'NotAllowedError'});}}),{name:'NotAllowedError'});
 assert.equal(calls,1);
});
