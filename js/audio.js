// ============================================================
//  AUDIO SYSTEM
// ============================================================

let audioCtx   = null;
let bgmAudio   = null;
let bgmEnabled = true;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  bgmAudio = document.getElementById('bgm');
  bgmAudio.volume = 0.35;
}

function playBGM() {
  if (!bgmAudio || !bgmEnabled) return;
  bgmAudio.play().catch(() => {});
}

function stopBGM() {
  if (!bgmAudio) return;
  bgmAudio.pause();
  bgmAudio.currentTime = 0;
}

function toggleMusic() {
  bgmEnabled = !bgmEnabled;
  if (bgmEnabled && gameState === 'playing') {
    bgmAudio.play().catch(() => {});
  } else {
    bgmAudio.pause();
  }
  document.getElementById('musicBtn').textContent = bgmEnabled ? '🎵' : '🔇';
}

// Sound effect when player eats food
function playEatSound(scoreValue) {
  if (!audioCtx) return;
  try {
    const now  = audioCtx.currentTime;
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';

    if (scoreValue >= 5) {
      // Perfect: rising arpeggio C-E-G
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.07);
      osc.frequency.setValueAtTime(783.99, now + 0.14);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (scoreValue >= 3) {
      // Good: two-tone lift
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.10);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      osc.start(now);
      osc.stop(now + 0.30);
    } else {
      // Normal: single pleasant ding
      osc.frequency.value = 440 + scoreValue * 55;
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.20);
      osc.start(now);
      osc.stop(now + 0.20);
    }
  } catch (e) {}
}

// Descending tone on game over
function playGameOverSound() {
  if (!audioCtx) return;
  try {
    const now  = audioCtx.currentTime;
    const osc  = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.55);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc.start(now);
    osc.stop(now + 0.55);
  } catch (e) {}
}
