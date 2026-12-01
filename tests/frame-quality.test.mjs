import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameMonitor} from '../frame-quality.mjs';
test('sustained slow frames reduce quality and sustained fast frames restore it',()=>{const m=createFrameMonitor();let t=0,s=m.sample(t);for(let i=0;i<90;i++)s=m.sample(t+=33);assert.equal(s.quality,'low');for(let i=0;i<400;i++)s=m.sample(t+=16);assert.equal(s.quality,'high');});
test('long suspension does not count as a slow frame',()=>{const m=createFrameMonitor();m.sample(0);assert.equal(m.sample(5000).fps,null);assert.equal(m.sample(5016).quality,'high');});
