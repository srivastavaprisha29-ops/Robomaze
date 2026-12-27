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
