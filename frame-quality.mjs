export function createFrameMonitor(){
 let last=null,elapsed=0,count=0,slow=0,fast=0,quality='high',fps=null;
 return {sample(now){if(!Number.isFinite(now)||last===null||now<=last||now-last>250){last=Number.isFinite(now)?now:null;elapsed=count=slow=fast=0;fps=null;return {fps,quality};}
 elapsed+=now-last;last=now;count++;
 if(elapsed>=1000){fps=count*1000/elapsed;elapsed=count=0;
 slow=fps<45?slow+1:0;fast=fps>=55?fast+1:0;
 if(slow>=2)quality='low';if(fast>=5)quality='high';
 }return {fps,quality};}};
}
export function mountFrameMonitor(canvas){
 const monitor=createFrameMonitor();const output=document.createElement('span');output.className='hint';output.classList.add('arcade-performance');
 const stage=canvas.closest('.play-view-stage');
 (stage?.parentElement ?? canvas.parentElement).after(output);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 return now=>{const s=monitor.sample(now);const quality=reduced.matches?'low':s.quality;const label=(s.fps===null?'Measuring FPS':Math.round(s.fps)+' FPS')+' · '+quality+' graphics';if(output.textContent!==label)output.textContent=label;return quality;};
}
