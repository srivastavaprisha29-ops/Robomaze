import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch} from '../match.mjs';
test('best of three ends at two wins',()=>{const m=createMatch();m.award(0);m.next();assert.equal(m.award(0).winner,0);assert.deepEqual(m.award(1).scores,[2,0]);});
test('best of five ends at three wins',()=>{const m=createMatch(5);for(const p of [0,1,0,1]){assert.equal(m.award(p).winner,null);m.next();}assert.equal(m.award(1).winner,1);});
test('duplicate awards are ignored',()=>{const m=createMatch();m.award(0);assert.deepEqual(m.award(1).scores,[1,0]);});
test('reset clears match',()=>{const m=createMatch();m.award(1);assert.deepEqual(m.reset().scores,[0,0]);assert.equal(m.snapshot().round,1);});
test('invalid match format rejected',()=>assert.throws(()=>createMatch(4),RangeError));
