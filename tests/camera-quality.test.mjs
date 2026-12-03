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

test('lighting detects dark, bright and normal samples',async()=>{
 const {assessLighting}=await import('../camera-quality.mjs');
 for(const [v,q] of [[10,'low-light'],[250,'overexposed'],[120,'normal']])assert.equal(assessLighting([v,v,v,255]).quality,q);
});
test('handedness requires consecutive confident labels and resets',async()=>{
 const {createHandednessStabilizer}=await import('../camera-quality.mjs');
 const s=createHandednessStabilizer();
 const left={categoryName:'Left',score:.9},right={categoryName:'Right',score:.9};
 assert.equal(s.update(left),null);s.update(left);assert.equal(s.update(left),'Left');
 assert.equal(s.update(right),'Left');s.update(right);assert.equal(s.update(right),'Right');
 s.reset();assert.equal(s.update(left),null);
});

test('adaptive cadence slows under sustained load and recovers gradually',async()=>{
 const {createAdaptiveCadence}=await import('../camera-quality.mjs');
 const c=createAdaptiveCadence();
 for(let i=0;i<100;i++)c.sample(100);
 assert.equal(c.interval,50);
 for(let i=0;i<1000;i++)c.sample(1);
 assert.equal(c.interval,15);
});
test('single slow frame does not change cadence',async()=>{
 const {createAdaptiveCadence}=await import('../camera-quality.mjs');
 const c=createAdaptiveCadence();c.sample(100);assert.equal(c.interval,15);
});
