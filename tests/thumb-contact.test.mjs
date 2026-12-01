import test from 'node:test';
import assert from 'node:assert/strict';
import {thumbContact} from '../thumb-war.mjs';
test('contact uses closest point on segment',()=>{
 assert.equal(thumbContact({x:.5,y:.25},{x:0,y:0},{x:1,y:0},1),.25);
});
test('contact does not extend beyond thumb tip',()=>{
 assert.equal(thumbContact({x:2,y:0},{x:0,y:0},{x:1,y:0},1),1);
});
test('degenerate thumb segment cannot establish contact',()=>{
 assert.equal(thumbContact({x:0,y:0},{x:0,y:0},{x:0,y:0},1),Infinity);
});
