// Capture the on-screen avatar while exercising the normal controls with a synthetic mic.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),__dirname+'/../../interface/mesh-avatar-studio']}));
async function main(){
  const [url,dir]=process.argv.slice(2);
  fs.mkdirSync(dir,{recursive:true});
  const shots=path.join(dir,'frames');fs.mkdirSync(shots);
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try{
    const page=await browser.newPage({viewport:{width:1000,height:720},permissions:['microphone']});
    await page.goto(url);
    const canvas=page.locator('#avatar-canvas');
    const active=state=>page.locator('#avatar-canvas[data-activity='+state+']').waitFor({timeout:120000});
    await active('idle');
    const box=await canvas.boundingBox();
    const frames=[];
    async function capture(label){
      const file=String(frames.length).padStart(4,'0')+'.png';
      const observed=await canvas.evaluate(c=>({ms:performance.now(),activity:c.dataset.activity,expression:c.dataset.expression}));
      await page.screenshot({path:path.join(shots,file),clip:box});
      frames.push({file,label,...observed});
    }
    for(const emotion of ['neutral','smile','sad','surprise']){
      await page.locator('[data-expr="'+emotion+'"]').click();
      await page.waitForTimeout(300);
      assert.equal(await canvas.getAttribute('data-expression'),emotion);
      await capture(emotion);
    }
    await page.locator('[data-expr=neutral]').click();
    let running=true;
    const record=(async()=>{while(running)await capture('sequence');})();
    try{
      await page.waitForTimeout(10000);
      await page.locator('#mic-btn').click();await active('listening');
      await page.waitForTimeout(3200);
      await page.locator('#mic-btn').click({force:true});await active('idle');
      await page.waitForTimeout(3200);
      await page.locator('#user-input').fill('Tell me a short funny story about a bird that likes pancakes.');
      await page.locator('#send-btn').click();await active('thinking');await active('speaking');
      await page.waitForTimeout(3000);
      await page.locator('#voice-synthesis-btn').click();await active('idle');
      await page.waitForTimeout(3200);
    }finally{running=false;await record;fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames,null,2));}
    for(const state of ['idle','listening','thinking','speaking'])assert.ok(frames.some(f=>f.activity===state),state);
    await page.evaluate(()=>{ navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');}; });
    await page.locator('#mic-btn').click();
    await page.getByText(/Could not record from the microphone/).waitFor();
    await active('idle');
    await page.locator('#voice-synthesis-btn').click();
    await page.route('**/api/voice/speak',route=>route.fulfill({status:503,body:''}));
    await page.locator('#user-input').fill('Say hello.');
    await page.locator('#send-btn').click();
    await page.getByText(/Could not play Reze/).waitFor({timeout:120000});
    await active('idle');
    console.log('Rendered',frames.length,'frames across all four activities and expressions.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
