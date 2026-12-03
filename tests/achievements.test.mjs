import test from 'node:test';
import assert from 'node:assert/strict';
import {achievements} from '../achievements.mjs';
import {levels} from '../mechanics.mjs';
test('empty records unlock nothing',()=>assert.ok(achievements().every(a=>!a.unlocked)));
test('thresholds require actual recorded scores',()=>{const a=achievements({punch:{best:99},dance:{best:120}});assert.equal(a.find(x=>x.id==='overdrive').unlocked,false);assert.equal(a.find(x=>x.id==='dance-machine').unlocked,true);});
test('all mode achievements unlock arcade legend',()=>assert.ok(achievements({maze:{best:levels.length},dance:{best:120},punch:{best:100},'punch-pro':{best:100},wars:{best:3}}).every(a=>a.unlocked)));
