export function summarizeFrames(intervals){
 const sorted=intervals.filter(v=>Number.isFinite(v)&&v>0).sort((a,b)=>a-b);
 if(!sorted.length)return {p50:null,p95:null,p99:null,slowRate:null,samples:0};
 const q=p=>sorted[Math.ceil(p*sorted.length)-1];
 return {p50:q(.5),p95:q(.95),p99:q(.99),slowRate:sorted.filter(v=>v>1000/30).length/sorted.length,samples:sorted.length};
}
export function createFrameMonitor(){
 let last=null,elapsed=0,count=0,slow=0,fast=0,quality='high',fps=null;
 const intervals=[];let metrics=summarizeFrames(intervals);
 return {metrics:()=>({...metrics}),sample(now){if(!Number.isFinite(now)||last===null||now<=last||now-last>250){last=Number.isFinite(now)?now:null;elapsed=count=slow=fast=0;fps=null;intervals.length=0;metrics=summarizeFrames(intervals);return {fps,quality};}
 intervals.push(now-last);if(intervals.length>600)intervals.shift();
 elapsed+=now-last;last=now;count++;
 if(elapsed>=1000){fps=count*1000/elapsed;elapsed=count=0;metrics=summarizeFrames(intervals);
 slow=fps<45?slow+1:0;fast=fps>=55?fast+1:0;
 if(slow>=2)quality='low';if(fast>=5)quality='high';
 }return {fps,quality};}};
}
export function mountFrameMonitor(canvas){
 const monitor=createFrameMonitor();const output=document.createElement('span');output.className='hint';output.classList.add('arcade-performance');
 const stage=canvas.closest('.play-view-stage');
 (stage?.parentElement ?? canvas.parentElement).after(output);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 return now=>{const s=monitor.sample(now);const quality=reduced.matches?'low':s.quality;const label=(s.fps===null?'Measuring FPS':Math.round(s.fps)+' FPS')+' · '+quality+' graphics';const m=monitor.metrics();const detail=m.p95===null?'': ' · p95 '+m.p95.toFixed(1)+' ms · slow '+(m.slowRate*100).toFixed(1)+'%';if(output.textContent!==label+detail)output.textContent=label+detail;return quality;};
}
