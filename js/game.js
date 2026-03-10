// ============================================================
//  GAME STATE
// ============================================================

let canvas, ctx;
let gridW, gridH;
let snake, dir, nextDir, foods;
let score, best, eaten, speedLevel;
let gameLoop;
let avatarImg       = null;
let invincible      = false;
let invincibleTimer = 0;
let gameState       = 'start'; // start | playing | paused | over

// Active difficulty config (set in startGame)
let currentDifficulty = 'normal';
let cfg = DIFFICULTY_CONFIG.normal;

// ============================================================
//  INIT
// ============================================================
window.addEventListener('load', () => {
  canvas = document.getElementById('gameCanvas');
  ctx    = canvas.getContext('2d');

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  best = parseInt(localStorage.getItem('tachiwoBest') || '0');
  document.getElementById('bestDisplay').textContent = best;

  const savedAvatar = localStorage.getItem('tachiwoAvatar');
  if (savedAvatar) loadAvatarFromDataURL(savedAvatar);

  document.getElementById('fileInput').addEventListener('change', onFileChange);
  document.getElementById('avatarPreview').addEventListener('click',
    () => document.getElementById('fileInput').click());

  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('restartBtn').addEventListener('click', startGame);
  document.getElementById('resumeBtn').addEventListener('click', resumeGame);
  document.getElementById('changeAvatarBtn').addEventListener('click', () => {
    showScreen('start');
    document.getElementById('fileInput').click();
  });

  // Difficulty selector
  document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDifficulty = btn.dataset.d;
      updateDiffDesc();
    });
  });
  updateDiffDesc();

  window.addEventListener('keydown', onKey);
  detectMobile();

  document.getElementById('dUp').addEventListener('click',    () => setDir(0, -1));
  document.getElementById('dDown').addEventListener('click',  () => setDir(0,  1));
  document.getElementById('dLeft').addEventListener('click',  () => setDir(-1, 0));
  document.getElementById('dRight').addEventListener('click', () => setDir(1,  0));

  drawIdleCanvas();
});

function resizeCanvas() {
  const wrap = document.getElementById('canvas-wrap');
  const W = Math.floor((wrap.clientWidth  - 32) / CELL) * CELL;
  const H = Math.floor((wrap.clientHeight - 32) / CELL) * CELL;
  canvas.width  = W;
  canvas.height = H;
  gridW = W / CELL;
  gridH = H / CELL;
  if (gameState === 'start') drawIdleCanvas();
}

function drawIdleCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
}

// Update the difficulty description shown on the start screen
function updateDiffDesc() {
  const d = DIFFICULTY_CONFIG[currentDifficulty];
  document.getElementById('diffDesc').textContent = d.desc;
  document.getElementById('diffDesc').style.color = d.color;
}

// ============================================================
//  AVATAR
// ============================================================
function onFileChange(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    loadAvatarFromDataURL(ev.target.result);
    localStorage.setItem('tachiwoAvatar', ev.target.result);
  };
  reader.readAsDataURL(file);
}

function loadAvatarFromDataURL(dataURL) {
  const img = new Image();
  img.onload = () => {
    avatarImg = img;
    const preview = document.getElementById('avatarPreview');
    preview.src   = dataURL;
    preview.style.display = 'block';
  };
  img.src = dataURL;
}

// ============================================================
//  GAME FLOW
// ============================================================
function startGame() {
  // Load difficulty settings
  cfg        = DIFFICULTY_CONFIG[currentDifficulty];
  aiCount    = cfg.aiCount;

  score      = 0;
  eaten      = 0;
  speedLevel = 1;
  invincible = false;

  const sx = Math.floor(gridW / 2);
  const sy = Math.floor(gridH / 2);
  snake   = [{ x: sx, y: sy }, { x: sx - 1, y: sy }, { x: sx - 2, y: sy }];
  dir     = { x: 1, y: 0 };
  nextDir = { x: 1, y: 0 };
  foods   = [];
  for (let i = 0; i < cfg.foodCount; i++) spawnFood();

  initAISnakes();

  initAudio();
  playBGM();

  updateHUD();
  showScreen('playing');
  gameState = 'playing';

  clearTimeout(gameLoop);
  scheduleNext();
}

function scheduleNext() {
  const delay = Math.max(55, cfg.speedBase - (speedLevel - 1) * cfg.speedStep);
  gameLoop = setTimeout(() => {
    tick();
    if (gameState === 'playing') scheduleNext();
  }, delay);
}

function pauseGame() {
  if (gameState !== 'playing') return;
  clearTimeout(gameLoop);
  gameState = 'paused';
  if (bgmAudio) bgmAudio.pause();
  document.getElementById('pauseScreen').style.display = 'flex';
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'playing';
  document.getElementById('pauseScreen').style.display = 'none';
  if (bgmEnabled && bgmAudio) bgmAudio.play().catch(() => {});
  scheduleNext();
}

function endGame() {
  clearTimeout(gameLoop);
  gameState = 'over';
  stopBGM();
  playGameOverSound();

  document.getElementById('finalScore').textContent    = score;
  document.getElementById('finalBest').textContent     = best;
  document.getElementById('finalEaten').textContent    = eaten;
  document.getElementById('finalDiff').textContent     = cfg.label;
  document.getElementById('finalDiff').style.color     = cfg.color;
  showScreen('over');
}

// ============================================================
//  GAME TICK
// ============================================================
function tick() {
  // Age rare foods
  const now = Date.now();
  foods.forEach(f => {
    if (f.rare) f.remaining = Math.max(0, f.lifetime - (now - f.spawnTime) / 1000);
  });
  foods = foods.filter(f => !f.rare || f.remaining > 0);
  while (foods.length < cfg.foodCount) spawnFood();

  // Tick AI snakes
  for (const ai of aiSnakes) {
    if (!ai.alive) continue;
    aiDecide(ai);
    tickAI(ai);
  }

  // Move player
  dir = { ...nextDir };
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  if (head.x < 0 || head.x >= gridW || head.y < 0 || head.y >= gridH) { endGame(); return; }
  if (!invincible && snake.some(s => s.x === head.x && s.y === head.y)) { endGame(); return; }
  for (const ai of aiSnakes) {
    if (!ai.alive) continue;
    if (ai.body.some(s => s.x === head.x && s.y === head.y)) { endGame(); return; }
  }

  snake.unshift(head);

  // Eat food?
  const fi = foods.findIndex(f => f.x === head.x && f.y === head.y);
  if (fi !== -1) {
    const food = foods[fi];
    foods.splice(fi, 1);
    spawnFood();

    score += food.score;
    eaten += 1;
    for (let i = 1; i < food.score; i++) snake.push({ ...snake[snake.length - 1] });

    // Speed up
    const newLevel = Math.min(10, Math.floor(eaten / cfg.eatPerLevel) + 1);
    if (newLevel > speedLevel) {
      speedLevel = newLevel;
      clearTimeout(gameLoop);
      scheduleNext();
    }

    // Invincibility from ⚠️
    if (food.score === 5) {
      invincible = true;
      clearTimeout(invincibleTimer);
      invincibleTimer = setTimeout(() => { invincible = false; }, 3000);
    }

    if (score > best) {
      best = score;
      localStorage.setItem('tachiwoBest', best);
    }

    updateHUD();
    showPraise(head, food.score);
    playEatSound(food.score);
  } else {
    snake.pop();
  }

  render();
}

// ============================================================
//  FOOD
// ============================================================
function spawnFood() {
  const occupied = new Set();
  if (snake) snake.forEach(s => occupied.add(`${s.x},${s.y}`));
  foods.forEach(f => occupied.add(`${f.x},${f.y}`));
  aiSnakes.forEach(ai => { if (ai.alive) ai.body.forEach(s => occupied.add(`${s.x},${s.y}`)); });

  let x, y, tries = 0;
  do {
    x = Math.floor(Math.random() * gridW);
    y = Math.floor(Math.random() * gridH);
    tries++;
  } while (occupied.has(`${x},${y}`) && tries < 200);

  const isRare = Math.random() < 0.2;
  const pool   = HOMEWORK.filter(h => h.rare === isRare);
  const type   = pool[Math.floor(Math.random() * pool.length)];

  foods.push({
    x, y,
    emoji:     type.emoji,
    label:     type.label,
    score:     type.score,
    rare:      type.rare,
    spawnTime: Date.now(),
    lifetime:  FOOD_LIFETIME,
    remaining: FOOD_LIFETIME,
    _canvas:   makeEmojiCanvas(type.emoji, type.rare),
  });
}

// ============================================================
//  PRAISE
// ============================================================
function showPraise(cell, scoreValue) {
  let pool, color;
  if (scoreValue >= 5)      { pool = PRAISE_PERFECT; color = '#fbbf24'; }
  else if (scoreValue >= 3) { pool = PRAISE_GOOD;    color = '#a78bfa'; }
  else                      { pool = PRAISE_NORMAL;  color = '#4fc3f7'; }

  const text = pool[Math.floor(Math.random() * pool.length)];
  const div  = document.createElement('div');
  div.className   = 'praise';
  div.style.color = color;
  div.textContent = text;

  const wrap  = document.getElementById('canvas-wrap');
  const crect = canvas.getBoundingClientRect();
  const wrect = wrap.getBoundingClientRect();
  div.style.left      = `${crect.left - wrect.left + cell.x * CELL + CELL / 2}px`;
  div.style.top       = `${crect.top  - wrect.top  + cell.y * CELL}px`;
  div.style.transform = 'translateX(-50%)';
  wrap.appendChild(div);
  div.addEventListener('animationend', () => div.remove());
}

// ============================================================
//  INPUT
// ============================================================
function onKey(e) {
  if (e.key === ' ') {
    e.preventDefault();
    if (gameState === 'playing') pauseGame();
    else if (gameState === 'paused') resumeGame();
    return;
  }
  const map = {
    ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0],
    w: [0,-1], s: [0,1], a: [-1,0], d: [1,0],
    W: [0,-1], S: [0,1], A: [-1,0], D: [1,0],
  };
  if (map[e.key]) {
    e.preventDefault();
    const [dx, dy] = map[e.key];
    setDir(dx, dy);
  }
}

function setDir(dx, dy) {
  if (dx === -dir.x && dy === -dir.y) return;
  nextDir = { x: dx, y: dy };
}

// ============================================================
//  HUD
// ============================================================
function updateHUD() {
  document.getElementById('scoreDisplay').textContent = score;
  document.getElementById('bestDisplay').textContent  = best;
  document.getElementById('speedLevel').textContent   = speedLevel;
  document.getElementById('speedBar').style.width     = `${speedLevel * 10}%`;

  // Difficulty badge
  const badge = document.getElementById('diffBadge');
  badge.textContent  = cfg.label;
  badge.style.color  = cfg.color;
  badge.style.borderColor = cfg.color;

  // AI status dots
  document.getElementById('aiStatus').innerHTML = aiSnakes.map(ai =>
    `<span class="ai-tag ${ai.alive ? '' : 'dead'}">
      <span class="ai-dot" style="background:${ai.color}"></span>
      ${ai.headChar}${ai.name}
    </span>`
  ).join('');
}

// ============================================================
//  SCREENS
// ============================================================
function showScreen(which) {
  document.getElementById('startScreen').style.display    = which === 'start'  ? 'flex' : 'none';
  document.getElementById('pauseScreen').style.display    = which === 'paused' ? 'flex' : 'none';
  document.getElementById('gameOverScreen').style.display = which === 'over'   ? 'flex' : 'none';
  if (which !== 'paused') gameState = which === 'playing' ? 'playing' : which;
}

// ============================================================
//  MOBILE
// ============================================================
function detectMobile() {
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    document.getElementById('dpad').style.display = 'block';
  }
}

let touchStartX = 0, touchStartY = 0;
window.addEventListener('touchstart', e => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}, { passive: true });
window.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
  if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
  else                              setDir(0, dy > 0 ? 1 : -1);
}, { passive: true });
