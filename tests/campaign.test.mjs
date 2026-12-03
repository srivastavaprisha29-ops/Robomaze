import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,makeMaze,directions} from '../mechanics.mjs';
test('campaign dimensions increase and seeds are unique',()=>{assert.equal(levels.length,6);assert.equal(new Set(levels.map(l=>l.seed)).size,levels.length);for(let i=1;i<levels.length;i++){assert.ok(levels[i].width>levels[i-1].width);assert.ok(levels[i].height>levels[i-1].height);}});
for(const level of levels)test(level.name+' is deterministic and fully reachable',()=>{const maze=makeMaze(level);assert.deepEqual(maze,makeMaze(level));const queue=[[1,1]],seen=new Set(['1,1']);for(let i=0;i<queue.length;i++){const [x,y]=queue[i];for(const [dx,dy] of Object.values(directions)){const a=x+dx,b=y+dy,k=a+','+b;if(maze[b]?.[a]===0&&!seen.has(k)){seen.add(k);queue.push([a,b]);}}}assert.ok(seen.has((level.width-2)+','+(level.height-2)));assert.equal(seen.size,maze.flat().filter(v=>v===0).length);});
