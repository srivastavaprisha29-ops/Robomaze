import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgression} from '../progression.mjs';
function storage(){let value=null;return {fail:false,getItem(){return value},setItem(k,v){if(this.fail)throw Error('quota');value=v}};}
test('stale instances preserve different modes',()=>{const s=storage(),a=createProgression(s),b=createProgression(s);a.record('maze',6);b.record('punch',100);assert.deepEqual(a.snapshot(),{maze:{best:6,plays:1},punch:{best:100,plays:1}});});
test('same mode sequential writes preserve best and count',()=>{const s=storage(),a=createProgression(s),b=createProgression(s);a.record('maze',6);b.record('maze',2);a.record('maze',3);assert.deepEqual(b.snapshot().maze,{best:6,plays:3});});
test('failed writes survive another instance save and retry',()=>{const s=storage(),a=createProgression(s),b=createProgression(s);s.fail=true;assert.equal(a.record('maze',6).persisted,false);s.fail=false;b.record('maze',2);a.record('maze',3);assert.deepEqual(b.snapshot().maze,{best:6,plays:3});});
