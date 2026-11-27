// Run against a loopback test server with its own synthetic journal.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {installPlaybackProbe} = require('./speech_playback.cjs');
const {chromium} = require(require.resolve('playwright', {paths: [process.cwd(), path.join(__dirname,'../../interface/mesh-avatar-studio')]}));

async function main() {
  const [url, manifest, report, option] = process.argv.slice(2);
  assert.ok(['127.0.0.1','localhost'].includes(new URL(url).hostname));
  const inputs = JSON.parse(fs.readFileSync(manifest)).turns;
  const result = {turns: []};
  fs.writeFileSync(report, JSON.stringify(result), {flag:'wx'});
  const save = () => fs.writeFileSync(report, JSON.stringify(result,null,2));
  const browser = await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(180000);
    await page.addInitScript(installPlaybackProbe);
    await page.addInitScript(() => {
      for (const Context of [window.WebGLRenderingContext, window.WebGL2RenderingContext].filter(Boolean)) {
        for (const method of ['drawElements','drawArrays']) {
          const draw = Context.prototype[method];
          Context.prototype[method] = function(...args) {
            const result = draw.apply(this,args);
            if (window.times?.speakRequest && !window.times.animationFrame &&
                this.canvas.dataset.activity === 'speaking') {
              window.times.animationFrame = performance.now();
              window.times.pose = this.canvas.dataset.expression;
            }
            return result;
          };
        }
      }
      const stop = MediaRecorder.prototype.stop;
      MediaRecorder.prototype.stop = function () {window.times.stop=performance.now(); return stop.call(this);};
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = async function (...args) {
        const buffer = await decode.apply(this,args);
        if (window.times?.speakRequest) window.times.decodeReady=performance.now();
        return buffer;
      };
      const fetchOriginal = window.fetch.bind(window);
      window.fetch = async (...args) => {
        const endpoint = String(args[0]).split('/').pop();
        if (window.times) window.times[endpoint+'Request'] = performance.now();
        if (endpoint === 'speak') window.times.spokenText=JSON.parse(args[1].body).text;
        const response = await fetchOriginal(...args);
        if (endpoint === 'chat') {
          const json = response.json.bind(response);
          response.json = async () => { const data = await json(); window.times.validatedReply = performance.now(); return data; };
        }
        if (window.times) window.times[endpoint+'Headers'] = performance.now();
        return response;
      };
      navigator.mediaDevices.getUserMedia = async () => {
        const context = new (Object.getPrototypeOf(window.AudioContext))();
        await context.resume();
        const bytes = Uint8Array.from(atob(window.fixtureAudio), c => c.charCodeAt(0));
        const buffer = await context.decodeAudioData(bytes.buffer);
        const output = context.createMediaStreamDestination();
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(output);
        // Start after the application has attached and started its recorder.
        const recording = () => {
          if (!document.querySelector('#mic-btn').classList.contains('recording')) return requestAnimationFrame(recording);
          source.start(context.currentTime + 0.1);
        };
        requestAnimationFrame(recording);
        source.onended = () => { window.inputDone = true; };
        window.releaseFixture = () => context.close();
        return output.stream;
      };
    });
    await page.goto(url);
    await page.locator('#avatar-canvas[data-activity=idle]').waitFor();
    for (const turn of option === '--first-turn' ? inputs.slice(0,1) : inputs) {
      const row = {id:turn.id};
      result.turns.push(row);
      const audio = fs.readFileSync(path.join(path.dirname(manifest),turn.audio)).toString('base64');
      await page.evaluate(data => {window.fixtureAudio=data; window.times={}; window.inputDone=false;},audio);
      await page.locator('#mic-btn').click();
      await page.waitForFunction(() => window.inputDone);
      // The active microphone pulses continuously. Click without waiting for its animation to settle.
      await page.locator('#mic-btn').click({force:true});
      await page.waitForFunction(() => !!document.querySelector('#user-input').value.trim());
      await page.evaluate(() => window.releaseFixture());
      row.transcript = await page.locator('#user-input').inputValue();
      await page.evaluate(() => {window.times.transcript=performance.now();});
      row.submitted=row.transcript;
      if(turn.id===1) row.submitted=row.submitted.replace(/\bJoe\b/i,'Jo');
      if(turn.id===6) row.submitted=row.submitted.replace(/\bhead\b/i,'hat');
      if(row.submitted!==row.transcript) {
        row.editReason='Fixture speaker corrected the observed transcript in the composer';
        await page.locator('#user-input').fill(row.submitted);
      }
      save();
      const replyPending=page.waitForResponse(r=>r.url().endsWith('/api/chat'));
      await page.locator('#send-btn').click();
      const reply=await (await replyPending).json();
      assert.equal(reply.engine,'local_gemma2');
      Object.assign(row,{reply:reply.reply,emotion:reply.emotion,engine:reply.engine});
      save();
      await page.waitForFunction(()=>window.playbackProbe.sounds.at(-1)?.outputMs > window.times.chatRequest);
      await page.waitForFunction(()=>window.playbackProbe.sounds.at(-1)?.endedMs > window.times.chatRequest);
      row.timingMs=await page.evaluate(()=>({...window.times,...window.playbackProbe.sounds.at(-1)}));
      // Compare the lexical content; fixed normal-text, emoji and punctuation cases
      // are checked exactly in speech_playback.cjs.
      const words = text => text.replace(/[0-9#*]\uFE0F?\u20E3/gu,' ').replace(/[*_`#]/g,'')
        .match(/[\p{L}\p{M}\p{N}]+/gu)?.map(word => word.replace(/[\uFE0E\uFE0F]/gu,'')).filter(Boolean) || [];
      assert.deepEqual(words(row.timingMs.spokenText), words(row.reply));
      assert.doesNotMatch(row.timingMs.spokenText, /\p{Emoji_Presentation}|\u20E3|\uFE0F/u);
      assert.ok(Number.isFinite(row.timingMs.animationFrame));
      assert.equal(row.timingMs.pose,({calm:'neutral',empathy:'sad'})[row.emotion] || row.emotion);
      save();
    }
  } catch(error) {result.error=String(error); save(); throw error;}
  finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
