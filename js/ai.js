// ============================================================
//  AI SNAKE SYSTEM
// ============================================================

let aiSnakes = [];
let aiCount  = 3;

// Initialise all AI snakes at game start
function initAISnakes() {
  aiSnakes = [];
  for (let i = 0; i < aiCount; i++) spawnAISnake(i);
}

// Create a new AI snake at a safe random position
function spawnAISnake(index) {
  const config = AI_CONFIG[index % AI_CONFIG.length];
  let x, y, tries = 0;
  do {
    x = Math.floor(Math.random() * gridW);
    y = Math.floor(Math.random() * gridH);
    tries++;
  } while (isPosOccupied(x, y) && tries < 500);

  const allDirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  const d = allDirs[Math.floor(Math.random() * allDirs.length)];

  const body = [];
  for (let i = 0; i < 3; i++) {
    const bx = x - d.x * i;
    const by = y - d.y * i;
    if (bx >= 0 && bx < gridW && by >= 0 && by < gridH) body.push({ x: bx, y: by });
  }
  if (body.length === 0) body.push({ x, y });

  aiSnakes.push({
    body, dir: { ...d }, nextDir: { ...d },
    color: config.color, headChar: config.headChar, name: config.name,
    alive: true, eaten: 0, index,
  });
}

// Kill an AI snake and schedule its respawn
function killAI(ai) {
  ai.alive = false;
  updateHUD();
  setTimeout(() => {
    if (gameState === 'playing') {
      respawnAI(ai);
      updateHUD();
    }
  }, 4000);
}

function respawnAI(ai) {
  let x, y, tries = 0;
  do {
    x = Math.floor(Math.random() * gridW);
    y = Math.floor(Math.random() * gridH);
    tries++;
  } while (isPosOccupied(x, y) && tries < 500);

  const allDirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
  const d = allDirs[Math.floor(Math.random() * allDirs.length)];
  const body = [];
  for (let i = 0; i < 3; i++) {
    const bx = x - d.x * i;
    const by = y - d.y * i;
    if (bx >= 0 && bx < gridW && by >= 0 && by < gridH) body.push({ x: bx, y: by });
  }
  if (body.length === 0) body.push({ x, y });

  ai.body    = body;
  ai.dir     = { ...d };
  ai.nextDir = { ...d };
  ai.alive   = true;
}

// Check if a grid cell is occupied by any snake or food
function isPosOccupied(x, y) {
  if (snake && snake.some(s => s.x === x && s.y === y)) return true;
  if (foods && foods.some(f => f.x === x && f.y === y)) return true;
  for (const ai of aiSnakes) {
    if (ai.alive && ai.body.some(s => s.x === x && s.y === y)) return true;
  }
  return false;
}

// Choose the next direction for an AI snake
// Easy mode: 30% chance to pick a random safe direction (mistake)
// Normal mode: 10% chance
// Hard mode: always optimal
function aiDecide(ai) {
  const head = ai.body[0];

  // Difficulty-based mistake: occasionally pick a random safe direction
  if (cfg.aiMistakeRate > 0 && Math.random() < cfg.aiMistakeRate) {
    const allDirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    const safeDirs = allDirs.filter(d =>
      !(d.x === -ai.dir.x && d.y === -ai.dir.y) &&
      isAISafe(ai, head.x + d.x, head.y + d.y)
    );
    if (safeDirs.length > 0) {
      ai.nextDir = safeDirs[Math.floor(Math.random() * safeDirs.length)];
      return;
    }
  }

  // Find nearest food
  let target = null, minDist = Infinity;
  for (const f of foods) {
    const d = Math.abs(f.x - head.x) + Math.abs(f.y - head.y);
    if (d < minDist) { minDist = d; target = f; }
  }

  // Build candidate directions (forward first), deduplicated, no reverse
  const raw = [
    { x: ai.dir.x, y: ai.dir.y },
    { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
  ];
  const seen = new Set();
  const dirs = [];
  for (const d of raw) {
    if (d.x === -ai.dir.x && d.y === -ai.dir.y) continue;
    const k = `${d.x},${d.y}`;
    if (!seen.has(k)) { seen.add(k); dirs.push(d); }
  }

  // Sort by manhattan distance to target
  if (target) {
    dirs.sort((a, b) => {
      const da = Math.abs((head.x + a.x) - target.x) + Math.abs((head.y + a.y) - target.y);
      const db = Math.abs((head.x + b.x) - target.x) + Math.abs((head.y + b.y) - target.y);
      return da - db;
    });
  }

  // Pick first safe direction
  for (const d of dirs) {
    if (isAISafe(ai, head.x + d.x, head.y + d.y)) {
      ai.nextDir = d;
      return;
    }
  }
  // No safe option — snake will die on next tick
}

// Return true if (nx, ny) is safe for the given AI snake to move into
function isAISafe(ai, nx, ny) {
  if (nx < 0 || nx >= gridW || ny < 0 || ny >= gridH) return false;
  if (snake.some(s => s.x === nx && s.y === ny)) return false;
  if (ai.body.slice(0, -1).some(s => s.x === nx && s.y === ny)) return false;
  for (const other of aiSnakes) {
    if (other === ai || !other.alive) continue;
    if (other.body.slice(0, -1).some(s => s.x === nx && s.y === ny)) return false;
  }
  return true;
}

// Advance one AI snake by one tick
function tickAI(ai) {
  ai.dir = { ...ai.nextDir };
  const nh = { x: ai.body[0].x + ai.dir.x, y: ai.body[0].y + ai.dir.y };

  if (nh.x < 0 || nh.x >= gridW || nh.y < 0 || nh.y >= gridH) { killAI(ai); return; }
  if (ai.body.slice(0, -1).some(s => s.x === nh.x && s.y === nh.y)) { killAI(ai); return; }
  if (snake.some(s => s.x === nh.x && s.y === nh.y)) { killAI(ai); return; }
  for (const other of aiSnakes) {
    if (other === ai || !other.alive) continue;
    if (other.body.some(s => s.x === nh.x && s.y === nh.y)) { killAI(ai); return; }
  }

  ai.body.unshift(nh);

  const fi = foods.findIndex(f => f.x === nh.x && f.y === nh.y);
  if (fi !== -1) {
    const food = foods[fi];
    foods.splice(fi, 1);
    spawnFood();
    ai.eaten++;
    for (let i = 1; i < food.score; i++) ai.body.push({ ...ai.body[ai.body.length - 1] });
  } else {
    ai.body.pop();
  }
}
