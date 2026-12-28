const {test,expect}=require('@playwright/test');
for(const [name,path] of [['Maze','index.html'],['Dance','arms.html'],['Punch','punch.html'],['Punch Pro','punch-pro.html'],['Wars','wars.html']]){
 for(const width of [1280,390])test(name+' starts without camera at '+width,async({page})=>{
  await page.setViewportSize({width,height:800});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:8000/'+path);
  if(name==='Maze'){await page.locator('#start').click();await page.locator('#skip').click();await expect(page.locator('#maze')).toBeVisible();await page.keyboard.press('ArrowRight');}
  else await expect(page.locator('canvas[role="img"]').first()).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
 });
}

test('saved progress refreshes profile locally and across tabs',async({page,context})=>{
 const url='http://127.0.0.1:8000/index.html';
 await page.goto(url);
 const other=await context.newPage();await other.goto(url);
 const save=(p,mode,score)=>p.evaluate(async({mode,score})=>{
  const {createProgression}=await import('./progression.mjs');
  return createProgression(localStorage).record(mode,score);
 },{mode,score});
 await save(page,'maze',6);
 await expect(page.locator('#player-achievements')).toContainText('Unlocked: Maze Master');
 await expect(other.locator('#player-achievements')).toContainText('Unlocked: Maze Master');
 await save(other,'punch',100);
 await expect(page.locator('#player-achievements')).toContainText('Unlocked: Overdrive');
 await page.reload();
 await expect(page.locator('#player-achievements')).toContainText('Unlocked: Maze Master');
 await expect(page.locator('#player-achievements')).toContainText('Unlocked: Overdrive');
});

const base='http://127.0.0.1:8000/';
test('maze manual movement and reset',async({page})=>{
 await page.goto(base+'index.html');await page.locator('#start').click();await page.locator('#skip').click();
 await page.locator('[data-dir="right"]').click();await page.locator('[data-dir="down"]').click();
 await expect.poll(async()=>Number(await page.locator('#steps').textContent())).toBeGreaterThan(0);
 await page.locator('#reset').click();await expect(page.locator('#steps')).toHaveText('00');
 await page.locator('#play [data-home]').click();await expect(page.locator('#title')).toBeVisible();
});
test('dance pause and resume',async({page})=>{
 await page.goto(base+'arms.html');const toggle=page.locator('#dance-toggle');
 await toggle.click();await expect(toggle).toHaveText('Start dance');
 await toggle.click();await expect(toggle).toHaveText('Pause dance');
});
test('punch demo and reset',async({page})=>{
 await page.goto(base+'punch.html');await page.locator('#punch-demo').click();
 await expect.poll(async()=>parseInt(await page.locator('#punch-value').textContent())).toBeGreaterThan(0);
 await page.locator('#punch-reset').click();await expect(page.locator('#punch-value')).toHaveText('0%');
});
test('3D punch demo changes power',async({page})=>{
 await page.goto(base+'punch-pro.html');await page.locator('#pro-demo').click();
 await expect.poll(async()=>parseInt(await page.locator('#pro-value').textContent())).toBeGreaterThan(0);
});
test('wars referee awards follow best-of-three scoring and protect completed rounds',async({page})=>{
 await page.goto(base+'wars.html');
 await page.getByText('Referee controls',{exact:true}).click();
 await expect(page.locator('#wars-award-1')).toBeVisible();
 await page.locator('#wars-award-1').click();
 await expect(page.locator('ol[aria-label="Round history"] li')).toHaveText(['Round 1: P1 · manual']);
 await expect(page.locator('#wars-reset')).toBeVisible();
 await expect(page.locator('#wars-award-2')).toBeDisabled();
 await page.locator('#wars-reset').click();
 await page.locator('#wars-award-1').click();
 await expect(page.locator('ol[aria-label="Round history"] li')).toHaveText(['Round 1: P1 · manual','Round 2: P1 · manual']);
 await expect(page.locator('span[aria-live="polite"]')).toContainText('Match winner P1');
 await page.getByRole('button',{name:'New match',exact:true}).click();
 await expect(page.locator('ol[aria-label="Round history"] li')).toHaveCount(0);
 await expect(page.locator('span[aria-live="polite"]')).not.toContainText('Match winner');
});
test('wars keyboard attack completes a local round without webcam',async({page})=>{
 await page.goto(base+'wars.html');
 await page.keyboard.down('a');
 await expect(page.locator('#wars-winner')).toBeVisible({timeout:5000});
 await expect(page.locator('#wars-winner')).toContainText('PLAYER 1');
 await page.keyboard.up('a');
 await expect(page.locator('ol[aria-label="Round history"] li')).toHaveText(['Round 1: P1 · local']);
});

test('fullscreen fallback exposes state and Escape restores focus',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{get:()=>false}));
 await page.goto('http://127.0.0.1:8000/punch-pro.html');
 const button=page.getByRole('button',{name:'Fullscreen',exact:true});
 await expect(button).toHaveAttribute('aria-pressed','false');await button.click();
 const exit=page.getByRole('button',{name:'Exit fullscreen',exact:true});await expect(exit).toHaveAttribute('aria-pressed','true');
 await page.keyboard.press('Escape');await expect(button).toHaveAttribute('aria-pressed','false');await expect(button).toBeFocused();
});

test('maze exposes adaptive default, fixed speed and single-step help',async({page})=>{
 await page.goto(base+'index.html');
 await page.locator('#start').click();await page.locator('#skip').click();
 const mode=page.locator('#gesture-mode'),help=page.locator('#mode-help');
 await expect(mode).toHaveValue('adaptive');
 await expect(help).toContainText('Slows at turns');
 await mode.selectOption('repeat');await expect(help).toContainText('fixed speed');
 await mode.selectOption('step');await expect(help).toContainText('one tile');
 await mode.selectOption('adaptive');await expect(help).toContainText('larger shifts');
});


test('maze tracking panel is usable with camera disabled on narrow screens',async({page})=>{
 await page.setViewportSize({width:390,height:800});
 await page.goto(base+'index.html');
 await page.locator('#start').click();await page.locator('#skip').click();
 await expect(page.locator('#steering-indicator')).toHaveText('NO HAND');
 await page.getByText('Tracking performance',{exact:true}).click();
 for(const id of ['tracking-fps','tracking-inference','tracking-move'])await expect(page.locator('#'+id)).toHaveText('—');
 await expect(page.getByText('Local processing time only',{exact:false})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
});

// Exercise the actual maze UI, camera lifecycle, and drawing code using a
// simulated MediaStream/detector. This validates browser wiring and rendering,
// not a physical webcam or real model inference.
for (const missingDiagnostics of [false,true]) {
 test('live maze draws yellow hand tethers, steers and recovers'+(missingDiagnostics?' with stale diagnostics HTML':''),async({page})=>{
  const {syntheticHand}=await import('../tools/steering-comparison.mjs');
  const neutral=syntheticHand(),down=[.25,.5,.75,1].map(y=>syntheticHand(0,y));
  await page.addInitScript(({neutral})=>{
   window.__testLandmarks=neutral;window.__videoFrameRequests=0;window.__inferenceCalls=0;window.__frozenTime=null;
   // Deliberately expose a silent video-frame API to reproduce the risk
   // on browsers where API presence does not guarantee delivery.
   const proto=HTMLVideoElement.prototype;
   Object.defineProperties(proto,{
    requestVideoFrameCallback:{configurable:true,value:()=>{window.__videoFrameRequests++;return 123;}},
    cancelVideoFrameCallback:{configurable:true,value:()=>{}},
    readyState:{configurable:true,get:()=>2},
    videoWidth:{configurable:true,get:()=>640},
    videoHeight:{configurable:true,get:()=>640},
    currentTime:{configurable:true,get:()=>window.__frozenTime??Math.floor(performance.now()/33)/30},
    srcObject:{configurable:true,get(){return this.__stream;},set(stream){this.__stream=stream;}},
    play:{configurable:true,value:async()=>{}},
    pause:{configurable:true,value:()=>{}},
   });
   const track=new EventTarget();track.stop=()=>{};
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>({getTracks:()=>[track],getVideoTracks:()=>[track]})});
  },{neutral});
  await page.route(/https:\/\/cdn\.jsdelivr\.net\/npm\/@mediapipe\/tasks-vision@[^/]+\/vision_bundle\.mjs$/,route=>route.fulfill({
   contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},
   body:`export const FilesetResolver={forVisionTasks:async()=>({})};
   export const HandLandmarker={createFromOptions:async()=>({detectForVideo(){window.__inferenceCalls++;return {landmarks:window.__testLandmarks?[window.__testLandmarks]:[],handedness:[[{categoryName:'Right',score:.99}]]};}})};`
  }));
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+'index.html');
  if(missingDiagnostics)await page.evaluate(()=>['tracking-fps','tracking-inference','tracking-move'].forEach(id=>document.getElementById(id).remove()));
  await page.locator('#start').click();await page.locator('#enter').click();
  await expect(page.locator('#steering-indicator')).toHaveText('CENTERED');
  await expect(page.locator('#strings')).toBeVisible();
  const yellow=()=>page.locator('#strings').evaluate(canvas=>{
   const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
   let count=0;for(let i=0;i<data.length;i+=4)if(data[i]>200&&data[i+1]>180&&data[i+2]<180&&data[i+3]>100)count++;
   return count;
  });
  await expect.poll(yellow).toBeGreaterThan(50);
  expect(await page.evaluate(()=>window.__videoFrameRequests)).toBe(0);
  expect(await page.evaluate(()=>window.__inferenceCalls)).toBeGreaterThan(4);
  // Reading canvas pixels can synchronize the renderer and briefly stall
  // the sample loop (particularly WebKit). Allow a fresh neutral calibration
  // before initiating the gesture, then model a real gradual hand shift.
  await page.evaluate(async poses=>{
   const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
   await wait(700);
   if(document.getElementById('steering-indicator').textContent!=='CENTERED')
    throw new Error('Neutral calibration did not recover before steering');
   for(const pose of poses){window.__testLandmarks=pose;await wait(45);}
  },down);
  const movement=()=>page.evaluate(()=>({
   steps:Number(document.getElementById('steps').textContent),
   indicator:document.getElementById('steering-indicator').textContent,
   status:document.getElementById('camera-status').textContent,
   inferenceCalls:window.__inferenceCalls,
  }));
  await expect.poll(async()=>{const state=await movement();return {...state,moved:state.steps>0};}).toMatchObject({moved:true});
  await page.evaluate(()=>window.__testLandmarks=null);
  await expect(page.locator('#steering-indicator')).toHaveText('NO HAND');
  await expect.poll(yellow).toBe(0);
  await page.evaluate(p=>window.__testLandmarks=p,neutral);
  await expect(page.locator('#steering-indicator')).toHaveText('CENTERED');
  await expect.poll(yellow).toBeGreaterThan(50);
  await page.evaluate(()=>window.__frozenTime=document.getElementById('video').currentTime);
  await expect(page.locator('#camera-status')).toContainText('Camera frames paused');
  await expect.poll(yellow).toBe(0);
  await page.evaluate(()=>window.__frozenTime=null);
  await expect(page.locator('#steering-indicator')).toHaveText('CENTERED');
  await expect.poll(yellow).toBeGreaterThan(50);
  await page.locator('#camera').click();
  await expect(page.locator('#strings')).toBeHidden();
  expect(errors).toEqual([]);
 });
}
