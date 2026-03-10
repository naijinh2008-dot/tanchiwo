// ============================================================
//  RENDER
// ============================================================

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  drawFoods();
  drawAISnakes();
  drawSnake(); // player on top
}

// ---- Grid ----
function drawGrid() {
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth   = 1;
  for (let x = 0; x <= gridW; x++) {
    ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= gridH; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(canvas.width, y * CELL); ctx.stroke();
  }
}

// ---- Food / Homework ----
function drawFoods() {
  const now = Date.now();
  foods.forEach(f => {
    const cx = f.x * CELL + CELL / 2;
    const cy = f.y * CELL + CELL / 2;

    // Blink when rare food is about to expire
    if (f.rare && f.remaining < 4) {
      if (Math.sin(now / 150) <= 0) return;
    }

    if (f.rare) {
      ctx.save();
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur  = 14;
    }

    const size = f._canvas.width;
    ctx.drawImage(f._canvas, cx - size / 2, cy - size / 2);

    if (f.rare) {
      ctx.restore();
      // Countdown arc below the food
      const frac = f.remaining / f.lifetime;
      ctx.beginPath();
      ctx.arc(cx, cy + CELL * 0.7, 4, -Math.PI / 2, -Math.PI / 2 + frac * 2 * Math.PI);
      ctx.strokeStyle = frac < 0.3 ? '#f87171' : '#fbbf24';
      ctx.lineWidth   = 2.5;
      ctx.stroke();
    }
  });
}

// Pre-render an emoji to an offscreen canvas for fast blitting
function makeEmojiCanvas(emoji, rare) {
  const size = CELL * (rare ? 1.6 : 1.3);
  const oc = document.createElement('canvas');
  oc.width = oc.height = size;
  const c = oc.getContext('2d');
  c.font          = `${size * 0.72}px serif`;
  c.textAlign     = 'center';
  c.textBaseline  = 'middle';
  c.fillText(emoji, size / 2, size / 2);
  return oc;
}

// ---- AI Snakes ----
function drawAISnakes() {
  for (const ai of aiSnakes) {
    if (ai.alive) drawAISnakeBody(ai);
  }
}

function drawAISnakeBody(ai) {
  const len = ai.body.length;

  // Body segments (back → front, skip index 0 = head)
  for (let i = len - 1; i > 0; i--) {
    const seg  = ai.body[i];
    const prev = ai.body[i - 1];
    const t     = i / Math.max(len - 1, 1);
    const alpha = 0.85 - t * 0.35;
    const cx = seg.x  * CELL + CELL / 2;
    const cy = seg.y  * CELL + CELL / 2;
    const px = prev.x * CELL + CELL / 2;
    const py = prev.y * CELL + CELL / 2;
    const r  = CELL / 2 - 1.5;

    // Connecting pill
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.lineWidth   = r * 2;
    ctx.strokeStyle = hexToRgba(ai.color, alpha);
    ctx.lineCap     = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = hexToRgba(ai.color, alpha);
    ctx.fill();
  }

  // Head
  if (len > 0) {
    const h  = ai.body[0];
    const cx = h.x * CELL + CELL / 2;
    const cy = h.y * CELL + CELL / 2;
    const r  = CELL / 2 - 1;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle   = ai.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    ctx.font         = `${r * 1.25}px serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ai.headChar, cx, cy);
    ctx.restore();
  }
}

// ---- Player Snake ----
function drawSnake() {
  const len = snake.length;

  snake.forEach((seg, i) => {
    const t  = i / Math.max(len - 1, 1);
    const cx = seg.x * CELL + CELL / 2;
    const cy = seg.y * CELL + CELL / 2;
    const r  = CELL / 2 - 1.5;

    if (i === 0) {
      drawHead(cx, cy, r);
    } else {
      const alpha  = 0.9 - t * 0.4;
      const bright = Math.round(180 + t * 60);

      if (invincible) {
        const flash = Math.sin(Date.now() / 80) > 0;
        ctx.fillStyle = flash ? `rgba(255,255,255,${alpha})` : `rgba(79,195,247,${alpha})`;
      } else {
        ctx.fillStyle = `rgba(59,${bright},247,${alpha})`;
      }

      const prev = snake[i - 1];
      if (prev) {
        const px = prev.x * CELL + CELL / 2;
        const py = prev.y * CELL + CELL / 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(px, py);
        ctx.lineWidth   = r * 2;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineCap     = 'round';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function drawHead(cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();

  if (avatarImg) {
    ctx.clip();
    ctx.drawImage(avatarImg, cx - r, cy - r, r * 2, r * 2);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = (invincible && Math.sin(Date.now() / 80) > 0) ? '#fff' : '#4fc3f7';
    ctx.lineWidth   = 2.5;
    ctx.stroke();
    ctx.restore();
  } else {
    // Default face
    ctx.fillStyle = '#4fc3f7';
    ctx.fill();
    ctx.clip();
    ctx.restore();
    ctx.save();
    const eyeOff = r * 0.32;
    const eyeR   = r * 0.18;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - eyeOff, cy - r * 0.1, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + eyeOff, cy - r * 0.1, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a0e1a';
    const po = eyeR * 0.4;
    ctx.beginPath(); ctx.arc(cx - eyeOff + dir.x * po, cy - r * 0.1 + dir.y * po, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + eyeOff + dir.x * po, cy - r * 0.1 + dir.y * po, eyeR * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---- Utility ----
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
