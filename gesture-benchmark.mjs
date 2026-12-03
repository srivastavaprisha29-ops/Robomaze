import {createHandSteering,createLandmarkFilter,createGestureControl} from './mechanics.mjs';
import {usableHand} from './camera.mjs';

// Independent trials: one labeled gesture or a neutral interval per trial.
export function benchmarkGestures(trials) {
  if (!Array.isArray(trials) || !trials.length) throw Error('Nonempty trials required');
  let correct=0, tp=0, fp=0, fn=0, neutral=0, falseNeutral=0;
  const latency=[], results=[];
  for (const trial of trials) {
    if (![null,'up','down','left','right'].includes(trial.expected) || !Number.isFinite(trial.onset) || !Array.isArray(trial.frames) || !trial.frames.length) throw Error('Invalid trial');
    const steering=createHandSteering(), filter=createLandmarkFilter(), gesture=createGestureControl();
    const events=[]; let last=-Infinity;
    for (const {time,points} of trial.frames) {
      if (!Number.isFinite(time) || time<=last) throw Error('Frames must have increasing timestamps');
      last=time;
      if (!usableHand(points,trial.aspect ?? 1)) { steering.reset(); filter(null,time); gesture.reset(); continue; }
      const command=steering.update(filter(points,time),trial.aspect ?? 1,time);
      if (!steering.calibrated) {gesture.reset();continue;}
      const {move}=gesture.update(command,time,'step');
      if(move) events.push({move,time});
    }
    const match=trial.expected===null ? -1 : events.findIndex(e=>e.move===trial.expected && e.time>=trial.onset);
    const extra=events.length-(match>=0?1:0);
    fp+=extra;
    if(trial.expected===null){neutral++;if(events.length)falseNeutral++;}
    else if(match>=0){tp++;latency.push(events[match].time-trial.onset);}
    else fn++;
    const ok=trial.expected===null ? events.length===0 : match>=0 && extra===0;
    correct+=Number(ok);
    results.push({id:trial.id,correct:ok,events});
  }
  latency.sort((a,b)=>a-b);
  const ratio=(a,b)=>b?a/b:null;
  return {trials:trials.length,accuracy:correct/trials.length,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn),falseActivationRate:ratio(falseNeutral,neutral),p95LatencyMs:latency.length?latency[Math.ceil(.95*latency.length)-1]:null,tp,fp,fn,results};
}
