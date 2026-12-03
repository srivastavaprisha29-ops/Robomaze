import {achievements} from './achievements.mjs';
import {createProgression} from './progression.mjs';
const panel=document.querySelector('#player-stats');
const modes=[['maze','RoboMaze','Highest level',''],['dance','Robo Dance','Longest active session',' s'],['punch','Robo Punch','Peak power','%'],['punch-pro','Robo Punch Pro','Peak power','%'],['wars','Robo Wars','Best match score',' rounds']];
function render(){
 const data=createProgression({getItem:k=>localStorage.getItem(k)}).snapshot();
 const list=document.querySelector('#player-achievements');
 list.replaceChildren(...achievements(data).map(a=>{const li=document.createElement('li');li.textContent=(a.unlocked?'Unlocked: ':'Locked: ')+a.name+' — '+a.description+' ('+Math.floor(a.progress*100)+'%)';return li;}));
 panel.replaceChildren(...modes.map(([key,name,label,unit])=>{
 const row=document.createElement('li');const r=data[key];
 row.textContent=name+' — '+label+': '+(r?r.best+unit:'Not recorded')+' · Recorded events: '+(r?.plays??0);return row;
 }));
}
render();window.addEventListener('pageshow',render);window.addEventListener('storage',render);window.addEventListener('robomaze:progress',render);
document.querySelector('#profile-refresh').addEventListener('click',render);
