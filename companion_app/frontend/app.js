/**
 * Reze — Avatar and chat
 * Integrates WebGL MeshAvatar runtime with conversation backend,
 * real-time gaze tracking, Web Speech API synthesis, and lip sync.
 */

import { createVoice } from './voice.js';
import { loadMeshAvatar } from './assets/mesh-avatar.js';

// Application State
const state = {
  avatar: null,
  isSpeaking: false,
  isListening: false,
  voiceSynthesisEnabled: true,
  gazeTrackingEnabled: true,
  autoIdleEnabled: true,
  currentEmotion: 'neutral',
  session: 0,
  conversationHistory: [], // In-memory single session history
  isGenerating: false,
  mouse: {
    x: 0,
    y: 0,
    targetGazeX: 0,
    targetGazeY: 0,
    currentGazeX: 0,
    currentGazeY: 0,
    currentAngleX: 0,
    currentAngleY: 0,
    lastMoveTime: Date.now()
  }
};

// DOM Elements
const canvas = document.getElementById('avatar-canvas');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('avatar-status-text');
const emotionPill = document.getElementById('emotion-pill');
const emotionIcon = document.getElementById('emotion-icon');
const emotionText = document.getElementById('emotion-text');
const messagesContainer = document.getElementById('messages-container');
const typingIndicator = document.getElementById('typing-indicator');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const micBtn = document.getElementById('mic-btn');
const voiceToggleBtn = document.getElementById('voice-synthesis-btn');
const clearChatBtn = document.getElementById('clear-chat-btn');
const gazeToggle = document.getElementById('gaze-toggle');
const idleToggle = document.getElementById('idle-toggle');
const exprButtons = document.querySelectorAll('.hud-btn');

// ============================================================================
// 1. AVATAR INITIALIZATION & RUNTIME
// ============================================================================
async function initAvatar() {
  try {
    statusText.textContent = 'Loading Reze...';
    
    // Automatically size canvas to match its display dimension
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Load packed avatar archive from server
    state.avatar = await loadMeshAvatar(canvas, '/avatar/reze.mavatar', {
      padTop: -0.04,
      fit: 'contain',
      preserveMouthForm: true
    });

    updateActivity();
    canvas.dataset.expression = 'neutral';
    enableFloatingAvatar();

    // Start gaze tracking loop
    requestAnimationFrame(updateGazeLoop);

  } catch (err) {
    console.error('[Avatar] Failed to load avatar:', err);
    statusText.textContent = 'Avatar Load Error';
    statusDot.style.backgroundColor = 'var(--danger-color)';
  }
}

// Mirror the existing canvas so speech and expressions share one session.
function enableFloatingAvatar() {
  const button = document.getElementById('float-avatar');
  if (!document.pictureInPictureEnabled || !canvas.captureStream) return;

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;

  function release() {
    video.pause();
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    button.setAttribute('aria-pressed', 'false');
  }

  button.hidden = false;
  video.addEventListener('leavepictureinpicture', release);
  button.addEventListener('click', async () => {
    button.disabled = true;
    try {
      if (document.pictureInPictureElement === video) {
        await document.exitPictureInPicture();
      } else {
        video.srcObject = canvas.captureStream(24);
        await video.play();
        await video.requestPictureInPicture();
        button.setAttribute('aria-pressed', 'true');
      }
    } catch {
      release();
      appendMessage('system', 'This browser could not open the floating avatar.');
    } finally {
      button.disabled = false;
    }
  });
}

function resizeCanvas() {
  if (!canvas) return;
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
}

// ============================================================================
// 2. CURSOR GAZE & HEAD TRACKING
// ============================================================================
window.addEventListener('mousemove', (e) => {
  if (!state.gazeTrackingEnabled) return;

  const rect = canvas.getBoundingClientRect();
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height * 0.45;

  // Normalized distance from avatar head center (-1.0 .. +1.0)
  const dx = (e.clientX - centerX) / (window.innerWidth * 0.5);
  const dy = (e.clientY - centerY) / (window.innerHeight * 0.5);

  state.mouse.targetGazeX = Math.max(-0.75, Math.min(0.75, dx));
  state.mouse.targetGazeY = Math.max(-0.6, Math.min(0.6, -dy));
  state.mouse.lastMoveTime = Date.now();
});

function updateGazeLoop() {
  if (state.avatar) {
    // If user has not moved mouse for 3.5 seconds, gently center gaze
    const idleDuration = Date.now() - state.mouse.lastMoveTime;
    let targetX = state.mouse.targetGazeX;
    let targetY = state.mouse.targetGazeY;

    if (idleDuration > 3500 || !state.gazeTrackingEnabled) {
      targetX = 0;
      targetY = 0;
    }

    if (canvas.dataset.activity === 'thinking') { targetX -= 0.40; targetY -= 0.32; }
    if (canvas.dataset.activity === 'listening') { targetY += 0.30; targetX += 0.12; }

    // Smooth exponential damping (lerp)
    const lerpFactor = 0.08;
    state.mouse.currentGazeX += (targetX - state.mouse.currentGazeX) * lerpFactor;
    state.mouse.currentGazeY += (targetY - state.mouse.currentGazeY) * lerpFactor;

    const angleX = state.mouse.currentGazeX * 22;
    const angleY = state.mouse.currentGazeY * 14;
    const angleZ = -state.mouse.currentGazeX * 4;

    state.avatar.setParameters({
      gazeX: state.mouse.currentGazeX,
      gazeY: state.mouse.currentGazeY,
      angleX: angleX,
      angleY: angleY,
      angleZ: angleZ
    }, 0.65);
  }

  requestAnimationFrame(updateGazeLoop);
}

// ============================================================================
// 3. EMOTION & EXPRESSION CONTROLLER
// ============================================================================
const EMOTION_META = {
  neutral: { icon: '🌿', label: 'Calm & Attentive', expr: 'neutral' },
  smile: { icon: '😊', label: 'Warm & Reassuring', expr: 'smile' },
  sad: { icon: '🥺', label: 'Empathetic & Caring', expr: 'sad' },
  empathy: { icon: '🤍', label: 'Deep Empathy', expr: 'sad' },
  surprise: { icon: '✨', label: 'Curious & Alert', expr: 'surprise' },
  angry: { icon: '😠', label: 'Firm & Protective', expr: 'angry' },
  calm: { icon: '🌿', label: 'Calm & Grounding', expr: 'neutral' }
};

let emotionResetTimer = null;

function setCompanionEmotion(emotionKey, autoResetAfterMs = 7000) {
  if (!state.avatar) return;

  const meta = EMOTION_META[emotionKey] || EMOTION_META.neutral;
  state.currentEmotion = emotionKey;
  canvas.dataset.expression = meta.expr;

  // Update HUD Indicator
  emotionIcon.textContent = meta.icon;
  emotionText.textContent = meta.label;

  // Update HUD expression buttons highlight
  exprButtons.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.expr === meta.expr);
  });

  // Apply to Avatar Runtime
  try {
    state.avatar.setExpression(meta.expr);
  } catch (err) {
    console.warn('[Avatar] Expression error:', err);
  }

  // Schedule reset back to calm neutral
  if (emotionResetTimer) clearTimeout(emotionResetTimer);
  if (autoResetAfterMs > 0 && meta.expr !== 'neutral') {
    emotionResetTimer = setTimeout(() => {
      setCompanionEmotion('neutral', 0);
    }, autoResetAfterMs);
  }
}

// Manual Expression Buttons
exprButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const expr = btn.dataset.expr;
    setCompanionEmotion(expr, 8000);
  });
});

// HUD Toggles
gazeToggle.addEventListener('change', (e) => {
  state.gazeTrackingEnabled = e.target.checked;
  if (!state.gazeTrackingEnabled && state.avatar) {
    state.avatar.setParameters({ gazeX: 0, gazeY: 0, angleX: 0, angleY: 0, angleZ: 0 }, 1.0);
  }
});

idleToggle.addEventListener('change', (e) => {
  state.autoIdleEnabled = e.target.checked;
  if (state.avatar) {
    state.avatar.setAutoIdle(state.autoIdleEnabled);
  }
});

// ============================================================================
// 4. SPEECH SYNTHESIS & REAL-TIME LIP-SYNC
// ============================================================================
function updateActivity() {
  if (!state.avatar) return;
  const activity = state.isListening ? 'listening' : state.isSpeaking ? 'speaking'
    : state.isGenerating ? 'thinking' : 'idle';
  if (canvas.dataset.activity === activity) return;
  canvas.dataset.activity = activity;
  statusText.textContent = {idle:'Ready', listening:'Listening…', thinking:'Thinking…', speaking:'Speaking…'}[activity];
  statusDot.className = activity === 'speaking' ? 'status-dot speaking' : 'status-dot pulse';
}

const voice = createVoice({
  mic: micBtn, toggle: voiceToggleBtn, input: userInput,
  feedback: message => appendMessage('system', message),
  speaking(active) {
    state.isSpeaking = active;
    state.avatar?.setSpeaking(active);
    updateActivity();
  },
  listening(active) {
    state.isListening = active;
    updateActivity();
  },
  mouth(level) {
    state.avatar?.setVoiceLevel(level);
    state.avatar?.holdMouth(level < 0.08 ? 'n' : level < 0.25 ? 'i' : level < 0.52 ? 'o' : 'a');
  }
});

// 5. CHAT CONSOLE & MESSAGING
// ============================================================================
function appendMessage(role, text) {
  const row = document.createElement('div');
  row.className = `message-row ${role}`;

  const avatarDiv = document.createElement('div');
  avatarDiv.className = 'bubble-avatar';
  avatarDiv.textContent = role === 'companion' ? 'R' : role === 'system' ? 'ⓘ' : 'You';

  const contentDiv = document.createElement('div');
  contentDiv.className = 'bubble-content';

  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.innerHTML = formatMarkdown(text);

  const meta = document.createElement('div');
  meta.className = 'bubble-meta';
  const now = new Date();
  meta.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  contentDiv.appendChild(bubble);
  contentDiv.appendChild(meta);

  row.appendChild(avatarDiv);
  row.appendChild(contentDiv);

  messagesContainer.appendChild(row);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function formatMarkdown(text) {
  // Simple clean markdown parser for linebreaks and bold
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
  return html;
}

async function handleSendMessage(messageText) {
  const session = state.session;
  const text = messageText.trim();
  if (!text || state.isGenerating) return;

  voice.clear();
  voice.unlock().catch(() => {});
  // 1. Append user message
  appendMessage('user', text);
  userInput.value = '';
  userInput.style.height = 'auto';

  state.isGenerating = true;
  updateActivity();
  typingIndicator.style.display = 'flex';
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        history: state.conversationHistory.slice(-80),
        timestamp: Date.now()
      })
    });

    const data = await res.json();
    if (state.session !== session) return;
    if (!res.ok || !data.reply) throw new Error(data.error || "No reply received.");
    const reply = data.reply;
    const emotion = data.emotion || 'calm';

    // Update session history
    state.conversationHistory.push({ role: 'user', content: text });
    state.conversationHistory.push({ role: 'assistant', content: reply });

    // 2. Hide typing and display companion reply
    typingIndicator.style.display = 'none';
    appendMessage('companion', reply);

    // 3. Drive Avatar Speech & Lip-Sync
    setCompanionEmotion(emotion);
    await voice.speak(reply);

  } catch (err) {
    if (state.session !== session) return;
    typingIndicator.style.display = 'none';
    appendMessage('system', err.message || "Could not reach the local model.");
  } finally {
    if (session === state.session) { state.isGenerating = false; updateActivity(); }
  }
}

// Form submit
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  handleSendMessage(userInput.value);
});

// Auto-expand textarea on typing & Enter to send
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    chatForm.dispatchEvent(new Event('submit'));
  }
});

userInput.addEventListener('input', () => {
  userInput.style.height = 'auto';
  userInput.style.height = Math.min(userInput.scrollHeight, 120) + 'px';
});

// Quick suggestion chips
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const msg = chip.dataset.msg;
    if (msg) {
      userInput.value = msg;
      chatForm.dispatchEvent(new Event('submit'));
    }
  });
});

// Clear conversation
clearChatBtn.addEventListener('click', () => {
  if (confirm('Start a fresh conversation? Current session history will be cleared.')) {
    state.session++;
    state.isGenerating = false;
    typingIndicator.style.display = 'none';
    state.conversationHistory = [];
    // Reset view
    const welcome = document.querySelector('.welcome-card');
    messagesContainer.innerHTML = '';
    if (welcome) messagesContainer.appendChild(welcome);
    userInput.value = '';
    userInput.style.height = 'auto';
    voice.clear();
    setCompanionEmotion('neutral', 0);
  }
});

// ============================================================================
window.addEventListener('pagehide', () => voice.clear());

// Start application
window.addEventListener('DOMContentLoaded', () => {
  initAvatar();
});
