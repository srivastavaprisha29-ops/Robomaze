export const pinDuration = 1200;

export function createPinVerifier(duration=pinDuration,maxGap=150){
 let player=null,last=null,elapsed=0;
 function reset(){player=null;last=null;elapsed=0;}
 return {reset,update(candidate,now){
  if((candidate!==0&&candidate!==1)||!Number.isFinite(now)){reset();return {pin:null,progress:0,winner:null};}
  if(player!==candidate||last===null||now<=last||now-last>maxGap){reset();player=candidate;}
  else elapsed+=now-last;
  last=now;
  const progress=Math.min(1,elapsed/duration);
  return {pin:player,progress,winner:progress===1?player:null};
 }};
}

const distance = (a,b,aspect) => Math.hypot((a.x-b.x)*aspect,a.y-b.y);
export function thumbContact(tip, base, end, aspect) {
  const dx=(end.x-base.x)*aspect, dy=end.y-base.y;
  const px=(tip.x-base.x)*aspect, py=tip.y-base.y;
  const length=dx*dx+dy*dy;
  if(length<1e-8)return Infinity;
  const t=length ? Math.max(0,Math.min(1,(px*dx+py*dy)/length)) : 0;
  return Math.hypot(px-t*dx,py-t*dy);
}

export function createThumbWar() {
  let wrists, velocity, neutral, last, interrupted=false;
  const verifier=createPinVerifier();
  function resetPin() { verifier.reset(); }
  function reset() { wrists=null;velocity=null;neutral=null;last=null;interrupted=false;resetPin(); }
  reset();

  function update(hands, now, aspect) {
    if(!Number.isFinite(now) || hands.length!==2 || hands.some(h=>h.length!==21 || h.some(p=>!p || !Number.isFinite(p.x) || !Number.isFinite(p.y))) || !Number.isFinite(aspect) || aspect<=0){
      resetPin();interrupted=true;velocity=null;
      if(last!==null && (!Number.isFinite(now) || now-last>750 || now<last)) reset();
      return { phase:'missing' };
    }
    if(last!==null && (now<=last || now-last>750)){reset();return {phase:'relink'};}
    let [a,b]=hands;
    const separation=distance(a[0],b[0],aspect);
    if(separation<.075){resetPin();interrupted=true;velocity=null;return {phase:'ambiguous'};}
    if(last!==null && now-last>250) resetPin();
    if(wrists){
      const dt=Math.min(100,now-last);
      const predicted=wrists.map((p,i)=>({x:p.x+(velocity?.[i].x??0)*dt,y:p.y+(velocity?.[i].y??0)*dt}));
      const direct=distance(a[0],predicted[0],aspect)+distance(b[0],predicted[1],aspect);
      const swapped=distance(b[0],predicted[0],aspect)+distance(a[0],predicted[1],aspect);
      if(Math.abs(direct-swapped)<.035 || (last!==null && now-last>750)){
        reset();
        return {phase:'relink'};
      }
      if(swapped<direct)[a,b]=[b,a];
      if(Math.min(direct,swapped)>.35){reset();return {phase:'relink'};}
    } else if(a[0].x<b[0].x) [a,b]=[b,a]; // Player 1 is on the left of the mirrored view.
    const next=[a[0],b[0]].map(p=>({x:p.x,y:p.y}));
    velocity=wrists && now-last<=200 ? next.map((p,i)=>({
      x:Math.max(-.003,Math.min(.003,(p.x-wrists[i].x)/(now-last))),
      y:Math.max(-.003,Math.min(.003,(p.y-wrists[i].y)/(now-last)))
    })) : null;
    wrists=next;
    last=now;
    if(interrupted){neutral=null;velocity=null;interrupted=false;resetPin();}
    const scale=[a,b].map(h=>Math.max(.03,distance(h[0],h[9],aspect)));
    const pose=[a,b].map((h,i)=>({
      height:(h[2].y-h[4].y)/scale[i],
      reach:(h[4].x-h[2].x)*aspect/scale[i],
    }));
    const height=pose.map(thumb=>thumb.height);
    const linked=distance(a[9],b[9],aspect)<.23;
    if(!neutral){
      if(linked && height.every(n=>n>.18))neutral=pose;
      else return {phase:linked?'thumbs-up':'clasp',hands:[a,b]};
    }
    if(!linked){resetPin();neutral=null;return {phase:'clasp',hands:[a,b]};}
    const contactRadius=Math.max(.023,(scale[0]+scale[1])*.16);
    const pressing=(attacker,defender,i,j)=>{
      const drop=neutral[j].height-height[j];
      return drop>.52 && height[j]<.12 && drop>neutral[i].height-height[i]+.28 &&
        attacker[4].y < defender[4].y+.018 &&
        Math.min(thumbContact(defender[4],attacker[2],attacker[3],aspect),
          thumbContact(defender[4],attacker[3],attacker[4],aspect))<contactRadius;
    };
    const first=pressing(a,b,0,1),second=pressing(b,a,1,0);
    const candidate=first===second?null:first?0:1;
    const {pin,progress,winner}=verifier.update(candidate,now);
    const motion=pose.map((thumb,i)=>{
      const down=neutral[i].height-thumb.height;
      const inward=(thumb.reach-neutral[i].reach)*(i===0?-1:1);
      return Math.min(1,Math.max(0,down,inward)*1.1);
    });
    if(candidate!==null)motion[candidate]=1;
    return {phase:pin===null?'fight':'pin',hands:[a,b],motion,pin,progress,winner};
  }
  return { update, reset };
}
