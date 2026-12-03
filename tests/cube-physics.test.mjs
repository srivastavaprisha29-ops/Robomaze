import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceBody} from '../pro-cube.mjs';
for(const [axis,sign,face] of [[0,-1,4],[0,1,5],[1,-1,2],[1,1,3],[2,-1,0],[2,1,1]]){
 test('wall face '+face,()=>{
  const p=[0,0,0],v=[0,0,0];v[axis]=sign*20;
  const hit=advanceBody(p,v,.05);
  assert.equal(hit.face,face);assert.equal(hit.normal[axis],-sign);
  assert.ok(v[axis]*sign<0);assert.ok(Math.abs(p[axis])<.83);
 });
}
test('corner reflects both axes',()=>{
 const p=[0,0,0],v=[20,20,0];advanceBody(p,v,.05);
 assert.ok(v[0]<0&&v[1]<0);assert.ok(p.every(x=>Math.abs(x)<=.83));
});
test('fast motion stays inside cube',()=>{
 const p=[0,0,0],v=[1000,200,-300];advanceBody(p,v,.1);
 assert.ok(p.every(x=>Math.abs(x)<=.83));
});
test('invalid time does not mutate body',()=>{
 const p=[0,0,0],v=[1,0,0];assert.equal(advanceBody(p,v,NaN),null);assert.deepEqual(p,[0,0,0]);
});
