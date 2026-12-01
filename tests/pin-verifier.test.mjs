import test from 'node:test';
import assert from 'node:assert/strict';
import {createPinVerifier} from '../thumb-war.mjs';
test('continuous samples award victory only after 1200 ms',()=>{
 const v=createPinVerifier();
 for(let t=0;t<1200;t+=100)assert.equal(v.update(0,t).winner,null);
 assert.equal(v.update(0,1200).winner,0);
});
test('missing samples reset pin',()=>{
 const v=createPinVerifier();v.update(0,0);v.update(0,100);
 assert.equal(v.update(0,300).progress,0);
});
test('contested or lost contact resets pin',()=>{
 const v=createPinVerifier();v.update(0,0);v.update(0,100);v.update(null,120);
 assert.equal(v.update(0,150).progress,0);
});
test('switching player or reversing time resets pin',()=>{
 const v=createPinVerifier();v.update(0,0);v.update(0,100);
 assert.equal(v.update(1,120).progress,0);assert.equal(v.update(1,110).progress,0);
});
