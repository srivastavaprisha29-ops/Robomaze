import {levels} from './mechanics.mjs';
const definitions=[
 ['maze-master','Maze Master','Clear the final maze','maze',levels.length],
 ['dance-machine','Dance Machine','Record 120 active seconds','dance',120],
 ['overdrive','Overdrive','Reach 100% punch power','punch',100],
 ['cube-crusher','Cube Crusher','Reach 100% 3D punch power','punch-pro',100],
 ['arena-champion','Arena Champion','Record three round wins in a completed match','wars',3]
];
export function achievements(records={}){
 const items=definitions.map(([id,name,description,mode,target])=>{
 const value=records[mode]?.best;
 const progress=Number.isFinite(value)?Math.max(0,Math.min(1,value/target)):0;
 return {id,name,description,progress,unlocked:progress===1};
 });
 const progress=items.filter(a=>a.unlocked).length/items.length;
 return [...items,{id:'arcade-legend',name:'Arcade Legend',description:'Unlock all five mode achievements',progress,unlocked:progress===1}];
}
