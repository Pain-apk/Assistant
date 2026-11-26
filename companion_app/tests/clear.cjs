// Exercise delayed browser completions with controlled network responses.
const assert = require('node:assert/strict');
const {chromium} = require(require.resolve('playwright', {paths:[process.cwd(), __dirname+'/../../interface/mesh-avatar-studio']}));
async function check(browser,url,mode) {
  const page=await browser.newPage({permissions:['microphone']});
  const paths={status:'status',chat:'chat',transcribe:'voice/transcribe',speech:'voice/speak'};
  let release, observed;
  const reached=new Promise(resolve=>{observed=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  let speech=0;
  const histories=[];
  await page.addInitScript(()=>{
    const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia=async options=>{
      const stream=await get(options); window.tracks=stream.getTracks(); return stream;
    };
  });
  await page.route('**/api/**',async route=>{
    const name=new URL(route.request().url()).pathname.slice(5);
    if(name==='chat') histories.push(route.request().postDataJSON().history);
    if(name==='voice/speak') speech++;
    if(paths[mode]===name){observed(); await gate;}
    const bodies={status:{voice:{transcribe:true,speak:true}},chat:{reply:'Synthetic control.',emotion:'neutral'},'voice/transcribe':{text:'Old dictation'}};
    await route.fulfill({json:bodies[name]||{}}).catch(()=>{});
  });
  page.on('dialog',dialog=>dialog.accept());
  try {
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#avatar-canvas[data-activity=idle]').waitFor();
    if(['recording','transcribe'].includes(mode)){
      await page.locator('#mic-btn').click();
      await page.waitForFunction(()=>document.querySelector('#mic-btn').classList.contains('recording'));
      if(mode==='transcribe'){
        await page.waitForTimeout(400);
        await page.locator('#mic-btn').click({force:true});
      }
    } else {
      await page.locator('#user-input').fill('Old session');
      await page.locator('#send-btn').click();
      if(mode==='status') await page.getByText('Synthetic control.',{exact:true}).waitFor();
    }
    if(mode!=='recording') await reached;
    await page.locator('#clear-chat-btn').click();
    release();
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('.message-row').count(),0);
    assert.equal(await page.locator('#user-input').inputValue(),'');
    assert.ok(await page.evaluate(()=>!window.tracks || window.tracks.every(t=>t.readyState==='ended')));
    assert.equal(speech,mode==='speech'?1:0);
    await page.locator('#user-input').fill('Fresh session');
    await page.locator('#send-btn').click();
    await page.getByText('Synthetic control.',{exact:true}).waitFor();
    assert.deepEqual(histories.at(-1),[]);
    console.log(mode,'passed');
  } finally {release();await page.close();}
}
(async()=>{
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
  try {for(const mode of ['recording','transcribe','chat','speech','status']) await check(browser,process.argv[2],mode);}
  finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
