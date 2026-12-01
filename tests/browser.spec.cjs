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
