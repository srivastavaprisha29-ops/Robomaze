import test from 'node:test';
import assert from 'node:assert/strict';
import {createProgression} from '../progression.mjs';
test('best score survives reload',()=>{const m=new Map();const s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};const p=createProgression(s);p.record('maze',10);p.record('maze',4);assert.deepEqual(createProgression(s).snapshot().maze,{best:10,plays:2});});
test('storage failures retain session progress',()=>{const p=createProgression({getItem(){throw Error()},setItem(){throw Error()}});assert.equal(p.record('wars',2).persisted,false);assert.equal(p.snapshot().wars.best,2);});
test('invalid scores rejected',()=>{const p=createProgression(null);assert.throws(()=>p.record('maze',NaN));assert.throws(()=>p.record('unknown',1));});
