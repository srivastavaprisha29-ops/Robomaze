import {createSkinSelection} from './skins.mjs';
import {createProgression} from './progression.mjs';
export function mountSkinPicker(canvas){
 const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
 const picker=document.createElement('select');picker.setAttribute('aria-label','Arcade color theme');
 picker.className='arcade-theme-picker';
 const stage=canvas.closest('.play-view-stage');
 (stage?.parentElement ?? canvas.parentElement).after(picker);
 let selection;
 function refresh(){
 selection=createSkinSelection(storage,createProgression(storage).snapshot());
 picker.replaceChildren(...selection.options.map(s=>{const o=new Option(s.name+(s.unlocked?'':' (locked)'),s.id);o.disabled=!s.unlocked;return o;}));
 picker.value=selection.current().id;apply();
 }
 function apply(){canvas.style.filter='hue-rotate('+selection.current().hue+'deg)';}
 picker.addEventListener('focus',refresh);
 picker.addEventListener('change',()=>{selection.select(picker.value);apply();});
 window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);window.addEventListener('robomaze:progress',refresh);
 refresh();
 return {refresh};
}
