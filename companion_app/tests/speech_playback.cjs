// Preload Gemma on an isolated Reze server, then run:
// node companion_app/tests/speech_playback.cjs URL ENGINE NEW_RESULT.json [SERVER_PID]
const assert = require('node:assert/strict');
const {execFile} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {promisify} = require('node:util');
const {chromium} = require(require.resolve('playwright', {
  paths: [process.cwd(), path.resolve(__dirname, '../../interface/mesh-avatar-studio')],
}));
const run = promisify(execFile);

// Observe a copy of the signal reaching the real destination. The worklet is a sink
// on a separate branch and cannot change the PCM frames that the app plays.
function installPlaybackProbe() {
  const probe = window.playbackProbe = {sentAt: [], sounds: []};
  document.addEventListener('click', event => {
    if (event.isTrusted && event.target.closest('#send-btn')) probe.sentAt.push(performance.now());
  }, true);
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...args) {
    const result = connect.call(this, target, ...args);
    if (target === this.context.destination) this.context.measuredOutput = this;
    return result;
  };
  const processor = `class Onset extends AudioWorkletProcessor {
    process(inputs) {
      const samples = inputs[0][0];
      if (!samples) return true;
      for (let i = 0; i < samples.length; i++) {
        if (Math.abs(samples[i]) >= 0.00316228) {
          this.port.postMessage((currentFrame + i) / sampleRate);
          return false;
        }
      }
      return true;
    }
  }
  registerProcessor('reze-onset', Onset);`;
  window.AudioContext = class extends window.AudioContext {
    constructor(...args) {
      super(...args);
      const module = URL.createObjectURL(new Blob([processor], {type: 'text/javascript'}));
      this.audioWorklet.addModule(module).then(() => {
        this.probeReady = true;
      }).finally(() => URL.revokeObjectURL(module));
    }
    createBufferSource() {
      const source = super.createBufferSource();
      const record = {};
      probe.sounds.push(record);
      const start = source.start.bind(source);
      const stop = source.stop.bind(source);
      source.start = (...args) => {
        if (!this.probeReady || !this.measuredOutput) throw Error('Audio output probe is unavailable.');
        const output = this.measuredOutput;
        const tap = new AudioWorkletNode(this, 'reze-onset', {numberOfInputs: 1, numberOfOutputs: 0});
        output.connect(tap);
        tap.port.onmessage = ({data: frameTime}) => {
          const stamp = this.getOutputTimestamp();
          record.outputMs = stamp.performanceTime + (frameTime - stamp.contextTime) * 1000;
          record.observedMs = performance.now();
          record.sampleRate = this.sampleRate;
          output.disconnect(tap);
          tap.port.close();
        };
        record.startedMs = performance.now();
        record.durationMs = source.buffer.duration * 1000;
        return start(...args);
      };
      source.stop = (...args) => {
        record.stopIssuedMs = performance.now();
        return stop(...args);
      };
      source.addEventListener('ended', () => { record.endedMs = performance.now(); });
      return source;
    }
  };
}

async function sampleMemory(serverPid) {
  const {stdout} = await run('nvidia-smi', ['--query-gpu=memory.used,memory.total', '--format=csv,noheader,nounits']);
  const [gpuMiB, gpuTotalMiB] = stdout.trim().split('\n')[0].split(',').map(Number);
  assert.ok(Number.isFinite(gpuMiB) && gpuTotalMiB > 0, 'Invalid GPU memory sample');
  const sample = {gpuMiB, gpuTotalMiB};
  if (serverPid) {
    const {stdout: table} = await run('ps', ['-eo', 'pid=,ppid=,rss=']);
    const rows = table.trim().split('\n').map(line => line.trim().split(/\s+/).map(Number));
    const pids = new Set([serverPid]);
    let size;
    do {
      size = pids.size;
      for (const [pid, parent] of rows) if (pids.has(parent)) pids.add(pid);
    } while (pids.size !== size);
    const rss = rows.filter(([pid]) => pids.has(pid)).reduce((sum, row) => sum + row[2], 0);
    assert.ok(rss > 0, 'Server process not found');
    sample.serverTreeRssMiB = Math.round(rss / 1024);
  }
  return sample;
}

async function main() {
  const [urlArg, engine, output, pidArg] = process.argv.slice(2);
  assert.ok(urlArg && engine && output, 'Expected URL ENGINE NEW_RESULT.json [SERVER_PID]');
  assert.ok(!fs.existsSync(output), 'Choose a new result path');
  const url = new URL(urlArg);
  assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname));
  const serverPid = pidArg ? Number(pidArg) : undefined;
  if (pidArg) assert.ok(Number.isInteger(serverPid) && serverPid > 0, 'Invalid server PID');
  const status = await (await fetch(new URL('/api/status', url))).json();
  assert.equal(status.loaded, true, 'Preload Gemma before measuring concurrent memory usage');
  assert.equal(status.voice.speak, true, 'Local TTS must be ready');
  if (status.voice.engine) assert.equal(status.voice.engine, engine);
  const baseline = await sampleMemory(serverPid);
  const samples = [baseline];
  let samplePending, sampleError;
  const timer = setInterval(() => {
    if (samplePending || sampleError) return;
    samplePending = sampleMemory(serverPid).then(sample => samples.push(sample))
      .catch(error => { sampleError = error; }).finally(() => { samplePending = undefined; });
  }, 500);
  let browser;
  try {
    browser = await chromium.launch({args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']});
    const page = await browser.newPage();
    const errors = [], speechRequests = [], external = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', request => {
      if (request.url().endsWith('/api/voice/speak')) speechRequests.push(request.postDataJSON().text);
      if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== url.origin) external.push(request.url());
    });
    await page.addInitScript(installPlaybackProbe);
    let fixture;
    await page.route('**/api/chat', route => route.fulfill({
      json: {reply: fixture, emotion: 'smile', engine: 'stage_1_fixture'},
    }));
    await page.goto(url.origin);
    await page.locator('#avatar-canvas[data-activity=idle]').waitFor();
    const voice = page.locator('#voice-synthesis-btn');
    const checks = [];
    async function speak(text, mode, expectedSpeech = text) {
      fixture = text;
      const sent = speechRequests.length;
      const index = checks.length;
      await page.locator('#user-input').fill('Please read the voice test sentence.');
      await page.locator('#send-btn').click();
      await page.getByText(text, {exact: true}).waitFor();
      if (mode === 'emoji-only') {
        await page.waitForLoadState('networkidle');
        assert.equal(speechRequests.length, sent, 'Emoji-only reply requested speech');
        assert.equal(await page.evaluate(() => window.playbackProbe.sounds.length), index);
        assert.equal(await page.locator('.message-row.system').count(), 0);
        return;
      }
      if (mode === 'muted') {
        assert.equal(await voice.getAttribute('aria-pressed'), 'false');
        assert.equal(speechRequests.length, sent, 'Muted reply requested synthesis');
        return;
      }
      await page.waitForFunction(i => window.playbackProbe.sounds[i]?.outputMs > 0, index, {timeout: 90000, polling: 20});
      if (mode === 'mute') await voice.click();
      if (mode === 'clear') {
        page.once('dialog', dialog => dialog.accept());
        await page.locator('#clear-chat-btn').click();
      }
      await page.waitForFunction(i => window.playbackProbe.sounds[i]?.endedMs > 0, index, {timeout: 45000, polling: 20});
      const timing = await page.evaluate(i => {
        const source = window.playbackProbe.sounds[i];
        const click = window.playbackProbe.sentAt.at(-1);
        return {
          gestureToFirstAudioMs: Math.round(source.outputMs - click),
          gestureToProbeMessageMs: Math.round(source.observedMs - click),
          renderedSampleRate: source.sampleRate,
          clipDurationMs: Math.round(source.durationMs),
          elapsedPlaybackMs: Math.round(source.endedMs - source.startedMs),
          stopIssued: source.stopIssuedMs !== undefined,
        };
      }, index);
      assert.equal(speechRequests[sent], expectedSpeech);
      assert.ok(timing.gestureToFirstAudioMs > 0);
      assert.equal(timing.stopIssued, mode !== 'finish');
      if (mode !== 'finish') assert.ok(timing.elapsedPlaybackMs < timing.clipDurationMs, 'Interrupted speech continued');
      checks.push({mode, text, ...timing});
    }
    await speak('Good morning 👋🏽! Ready👩🏽‍💻for 2 rounds 🇮🇳 1️⃣? ❤️', 'finish', 'Good morning! Ready for 2 rounds?');
    await speak('👋🏽🎉😊 🇮🇳 👩🏽‍💻 ❤️ 1️⃣', 'emoji-only');
    await speak('First, draw a circle. Next, add two little wings, and imagine a bird crossing the sky.', 'mute');
    await speak('This muted sentence should stay on the screen.', 'muted');
    await voice.click();
    await speak('One cloud has a silver lining, and the other one is wearing a very small hat.', 'clear');
    assert.equal(await page.locator('.message-row').count(), 0);
    assert.equal(speechRequests.length, 3);
    assert.equal(await page.evaluate(() => window.playbackProbe.sounds.length), 3);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    clearInterval(timer);
    await samplePending;
    if (sampleError) throw sampleError;
    const report = {
      engine, date: new Date().toISOString(), browser: browser.version(), gemmaResident: status.loaded,
      measurement: 'Trusted Send click to the first PCM sample above -50 dBFS at the browser destination, mapped to output time by getOutputTimestamp(). Headless output excludes travel through physical speakers.',
      chat: 'Only /api/chat uses a fixed synthetic reply. Local synthesis, HTTP, decoding, playback, and controls are live.',
      memory: {
        intervalMs: 500, samples: samples.length, baseline, peakGpuMiB: Math.max(...samples.map(s => s.gpuMiB)),
        peakServerTreeRssMiB: serverPid ? Math.max(...samples.map(s => s.serverTreeRssMiB)) : undefined,
        method: 'Whole-GPU usage, and optionally summed RSS of the server and its descendants including shared pages.',
      },
      mutedReplySuppressed: true, checks,
    };
    fs.mkdirSync(path.dirname(output), {recursive: true});
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
    console.log('Browser playback checks passed:', output);
  } finally {
    clearInterval(timer);
    if (browser) await browser.close();
  }
}

module.exports = {installPlaybackProbe};
if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
