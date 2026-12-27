import test from 'node:test';
import assert from 'node:assert/strict';
import {createMazeGesturePipeline} from '../mechanics.mjs';

const hand=(x=.5,y=.5)=>Array.from({length:21},(_,i)=>({x,y:y+(i===0?.1:0),z:0}));

test('live steering offset is finite, follows direction and clears on loss',()=>{
  const {filter,steering}=createMazeGesturePipeline();
  for(let now=0;now<=260;now+=20) steering.update(filter(hand(),now),1,now,hand());
  assert.equal(steering.calibrated,true);
  let command=null;
  for(let now=280;now<=420;now+=20)
    command=steering.update(filter(hand(.42),now),1,now,hand(.42));
  assert.equal(command,'right');
  assert.ok(steering.offset.x>0);
  assert.ok(Math.abs(steering.offset.y)<.05);
  steering.update(null,1,440,null);
  assert.deepEqual(steering.offset,{x:0,y:0});
  assert.equal(steering.calibrated,false);
});

test('tracking offset only reports measured motion, without issuing commands',()=>{
  const {filter,steering}=createMazeGesturePipeline();
  for(let now=0;now<=260;now+=20) steering.update(filter(hand(),now),1,now,hand());
  const neutral=steering.update(filter(hand(.497),280),1,280,hand(.497));
  assert.equal(neutral,null);
  assert.ok(Number.isFinite(steering.offset.x));
  assert.ok(Math.abs(steering.offset.x)<.1);
});
