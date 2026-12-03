import test from 'node:test';
import assert from 'node:assert/strict';
import {createMatch} from '../match.mjs';
test('history records only accepted rounds',()=>{const m=createMatch();m.award(0,'camera');m.award(1,'manual');m.next();m.award(1,'local');assert.deepEqual(m.snapshot().history.map(r=>r.source),['camera','local']);});
test('history snapshots cannot mutate match',()=>{const m=createMatch();m.award(0,'camera');m.snapshot().history[0].player=1;assert.equal(m.snapshot().history[0].player,0);});
test('new match clears history',()=>{const m=createMatch();m.award(0);assert.deepEqual(m.reset().history,[]);});
