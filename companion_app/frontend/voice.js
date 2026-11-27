// Audio stays in the tab and the loopback server.
const graphemes = new Intl.Segmenter(undefined, {granularity: 'grapheme'});

function speechText(text) {
  let spoken = '';
  for (const {segment} of graphemes.segment(text)) {
    // A joined emoji, flag or keycap is one grapheme. Keep plain digits and text symbols.
    const emoji = /\p{Emoji_Presentation}|\p{Extended_Pictographic}|\u20e3/u.test(segment)
      && !/^[©®™]$/u.test(segment);
    spoken += emoji ? ' ' : segment;
  }
  return spoken.replace(/[*_`#]/g, '').replace(/[ \t]+/g, ' ')
    .replace(/ +([,.!?;:…])/g, '$1').trim();
}

export function createVoice({ mic, toggle, input, feedback, speaking, mouth, listening }) {
  let audio;
  let source;
  let frame;
  let speechRequest;
  let speechId = 0;
  let recordingId = 0;
  let recorder;
  let timer;
  let preparing = false;
  let enabled = true;
  let capabilities = {};
  const placeholder = input.placeholder;

  async function unlock() {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') await audio.resume();
    return audio;
  }

  function stopSpeech() {
    speechId++;
    speechRequest?.abort();
    speechRequest = null;
    cancelAnimationFrame(frame);
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
      source = null;
    }
    window.speechSynthesis?.cancel();
    mouth(0);
    speaking(false);
  }

  async function speak(text) {
    stopSpeech();
    if (!enabled || preparing) return;
    const id = speechId;
    await ready;
    if (id !== speechId) return;
    const clean = speechText(text);
    if (!clean) return;
    try {
      if (!capabilities.speak) {
        const voice = window.speechSynthesis?.getVoices().find(v => v.localService && v.lang.startsWith('en'));
        if (!voice) throw new Error('Voice output needs the local voice setup.');
        const utterance = new SpeechSynthesisUtterance(clean);
        utterance.voice = voice;
        utterance.onstart = () => { if (id === speechId) speaking(true); };
        utterance.onend = () => { if (id === speechId) stopSpeech(); };
        utterance.onerror = () => { if (id === speechId) stopSpeech(); };
        window.speechSynthesis.speak(utterance);
        return;
      }
      const ctx = await unlock();
      if (id !== speechId) return;
      speechRequest = new AbortController();
      const response = await fetch('/api/voice/speak', { method: 'POST', headers: {'Content-Type':'application/json'},
        body: JSON.stringify({text: clean}), signal: speechRequest.signal });
      if (!response.ok) throw new Error('Could not play Reze’s voice.');
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (id !== speechId) return;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(analyser).connect(ctx.destination);
      source.onended = () => {
        analyser.disconnect();
        if (id === speechId) {
          source.disconnect();
          source = null;
          stopSpeech();
        }
      };
      const waveform = new Float32Array(analyser.fftSize);
      let audible = false;
      function animate() {
        if (id !== speechId) return;
        analyser.getFloatTimeDomainData(waveform);
        let energy = 0;
        for (const sample of waveform) energy += sample * sample;
        const rms = Math.sqrt(energy / waveform.length);
        if (!audible && rms > 0.003) { audible = true; speaking(true); }
        mouth(Math.min(1, 5 * rms));
        frame = requestAnimationFrame(animate);
      }
      source.start();
      animate();
    } catch (error) {
      if (id === speechId) {
        stopSpeech();
        feedback(error.message);
      }
    }
  }

  function resetMic() {
    listening(false);
    mic.classList.remove('recording');
    mic.setAttribute('aria-pressed', 'false');
    mic.title = 'Dictate locally (click to start or stop)';
    input.placeholder = placeholder;
  }

  function cancelRecording() {
    recordingId++;
    clearTimeout(timer);
    if (recorder?.state === 'recording') recorder.stop();
    recorder?.stream.getTracks().forEach(t => t.stop());
    recorder = null;
    preparing = false;
    resetMic();
  }

  mic.addEventListener('click', async () => {
    if (recorder?.state === 'recording') { recorder.stop(); return; }
    if (preparing) return;
    if (!capabilities.transcribe) { feedback('Local dictation needs companion_app/setup_voice.sh.'); return; }
    stopSpeech();
    preparing = true;
    const id = ++recordingId;
    let stream;
    try {
      const ctx = await unlock();
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      if (id !== recordingId) { stream.getTracks().forEach(t => t.stop()); return; }
      const capture = new MediaRecorder(stream);
      recorder = capture;
      const chunks = [];
      capture.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      capture.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        if (id !== recordingId) return;
        clearTimeout(timer);
        recorder = null;
        resetMic();
        input.placeholder = 'Transcribing on this computer…';
        try {
          const clip = await ctx.decodeAudioData(await new Blob(chunks, {type: capture.mimeType}).arrayBuffer());
          const length = Math.min(480000, Math.ceil(clip.duration * 16000));
          const offline = new OfflineAudioContext(1, length, 16000);
          const node = offline.createBufferSource();
          node.buffer = clip;
          node.connect(offline.destination);
          node.start();
          const samples = (await offline.startRendering()).getChannelData(0);
          if (id !== recordingId) return;
          const response = await fetch('/api/voice/transcribe', {method: 'POST', headers: {'Content-Type':'audio/wav'},
            body: encodeWav(samples)});
          const data = await response.json();
          if (id !== recordingId) return;
          if (!response.ok || !data.text) throw new Error(data.error || 'No speech detected. Try again.');
          input.value = [input.value.trim(), data.text].filter(Boolean).join(' ');
          input.dispatchEvent(new Event('input'));
          input.focus();
        } catch (error) { if (id === recordingId) feedback(error.message); }
        finally { if (id === recordingId) { preparing = false; resetMic(); } }
      };
      capture.onerror = () => { if (id === recordingId) { cancelRecording(); feedback('Microphone recording failed.'); } };
      capture.start();
      listening(true);
      mic.classList.add('recording');
      mic.setAttribute('aria-pressed', 'true');
      input.placeholder = 'Recording… click the microphone to finish.';
      timer = setTimeout(() => { if (capture.state === 'recording') capture.stop(); }, 29000);
    } catch (error) {
      stream?.getTracks().forEach(t => t.stop());
      if (id === recordingId) { cancelRecording(); feedback('Could not record from the microphone. Check browser permission and input device.'); }
    }
  });

  toggle.addEventListener('click', () => {
    enabled = !enabled;
    toggle.classList.toggle('active', enabled);
    toggle.setAttribute('aria-pressed', String(enabled));
    if (!enabled) stopSpeech();
    else unlock().catch(() => {});
  });
  const ready = fetch('/api/status').then(r => r.json()).then(s => { capabilities = s.voice || {}; })
    .catch(() => {});
  return {unlock, speak, stopSpeech,
    clear() { cancelRecording(); stopSpeech(); }};
}

function encodeWav(samples) {
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const tag = (pos, value) => { for (let i=0; i<value.length; i++) view.setUint8(pos+i, value.charCodeAt(i)); };
  tag(0, 'RIFF'); view.setUint32(4, bytes.byteLength-8, true); tag(8, 'WAVE'); tag(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true); view.setUint32(28, 32000, true); view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); tag(36, 'data'); view.setUint32(40, samples.length*2, true);
  samples.forEach((value, i) => view.setInt16(44+2*i, Math.max(-1, Math.min(1, value))*32767, true));
  return bytes;
}
