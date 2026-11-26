// Run through smoke.py with a temporary journal and synthetic microphone.
const assert = require('node:assert/strict');
const {chromium} = require(require.resolve('playwright', {
  paths: [process.cwd(), __dirname + '/../../interface/mesh-avatar-studio']
}));

(async () => {
  const [url, wav] = process.argv.slice(2);
  const browser = await chromium.launch({args: ['--enable-unsafe-swiftshader',
    '--use-gl=angle','--use-angle=swiftshader','--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream', '--use-file-for-fake-audio-capture=' + wav + '%noloop']});
  try {
    const ctx = await browser.newContext({permissions: ['microphone']});
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    const external = [];
    p.on('request', r => { if (r.url().startsWith('http') && !r.url().startsWith(url + '/')) external.push(r.url()); });
    await p.goto(url);
    await p.locator('#avatar-canvas[data-activity=idle]').waitFor();
    assert.deepEqual((await (await p.request.get(url + '/api/status')).json()).voice, {speak:true, transcribe:true});
    await p.locator('[data-expr="smile"]').click();
    await p.getByText('Gaze Follow', {exact:true}).click();
    assert.equal(await p.locator('#gaze-toggle').isChecked(), false);
    await p.getByText('Auto Idle', {exact:true}).click();
    assert.equal(await p.locator('#idle-toggle').isChecked(), false);
    const pip = p.locator('#float-avatar');
    if (await pip.isVisible()) {
      await pip.click(); await p.waitForFunction(() => !!document.pictureInPictureElement);
      await pip.click(); await p.waitForFunction(() => !document.pictureInPictureElement);
    }
    await p.locator('#mic-btn').click();
    await p.waitForFunction(() => document.querySelector('#mic-btn').classList.contains('recording'));
    // Capture the duration of one complete synthetic utterance.
    await new Promise(done => setTimeout(done, 4800));
    await p.locator('#mic-btn').click();
    await p.waitForFunction(() => /blue bird|bluebird/i.test(document.querySelector('#user-input').value), null, {timeout:60000});
    const transcript = await p.locator('#user-input').inputValue();
    console.log('Dictation:', transcript);
    assert.equal((transcript.match(/blue ?bird/gi) || []).length, 1);
    const replyPending = p.waitForResponse(r => r.url().endsWith('/api/chat'), {timeout:240000});
    await p.locator('#send-btn').click();
    const reply = await (await replyPending).json();
    assert.equal(reply.engine, 'local_gemma2');
    await p.waitForFunction(() => document.querySelector('#avatar-status-text').textContent === 'Speaking…', null, {timeout:60000});
    await p.locator('#voice-synthesis-btn').click();
    await p.waitForFunction(() => document.querySelector('#avatar-status-text').textContent === 'Ready');
    p.on('dialog', d => d.accept());
    await p.locator('#clear-chat-btn').click();
    assert.equal(await p.locator('.message-row').count(),0);
    assert.equal(await p.locator('#user-input').inputValue(),'');
    await p.setViewportSize({width:390,height:740});
    const send = await p.locator('#send-btn').boundingBox();
    assert.ok(send && send.y + send.height <= 740 && send.x + send.width <= 390);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log('Passed Gemma reply, speech playback, mute, expressions, controls, clear, mobile composer and same-origin requests.');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
