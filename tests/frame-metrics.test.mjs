import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeFrames,createFrameMonitor} from '../frame-quality.mjs';
test('nearest rank percentiles and slow frames',()=>{const m=summarizeFrames([...Array(95).fill(16),...Array(5).fill(50)]);assert.equal(m.p95,16);assert.equal(m.p99,50);assert.equal(m.slowRate,.05);});
test('empty and invalid samples',()=>assert.equal(summarizeFrames([NaN,0,-1]).p95,null));
test('suspension clears rolling metrics',()=>{const m=createFrameMonitor();for(let i=0;i<100;i++)m.sample(i*16);assert.equal(m.metrics().p95,16);m.sample(10000);assert.equal(m.metrics().samples,0);});
