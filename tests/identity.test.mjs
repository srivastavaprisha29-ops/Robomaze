import test from 'node:test';
import assert from 'node:assert/strict';
import {createThumbWar} from '../thumb-war.mjs';
const hand=x=>Array.from({length:21},(_,i)=>({x,y:i===0?.65:i===4?.4:.5}));
test('detector order reversal preserves player identity',()=>{
 const w=createThumbWar();
 const a=hand(.65),b=hand(.35);
 w.update([a,b],0,1);
 assert.equal(w.update([b,a],30,1).hands[0],a);
});
test('overlapping wrists suppress scoring',()=>{
 const w=createThumbWar();
 w.update([hand(.65),hand(.35)],0,1);
 const r=w.update([hand(.51),hand(.49)],30,1);
 assert.equal(r.phase,'ambiguous');assert.equal(r.winner,undefined);
});
test('long gap requires relinking before scoring',()=>{
 const w=createThumbWar();
 w.update([hand(.65),hand(.35)],0,1);
 assert.equal(w.update([hand(.65),hand(.35)],800,1).phase,'relink');
});
test('implausible displacement requires relinking',()=>{
 const w=createThumbWar();
 w.update([hand(.65),hand(.35)],0,1);
 assert.equal(w.update([hand(.95),hand(.05)],30,1).phase,'relink');
});
