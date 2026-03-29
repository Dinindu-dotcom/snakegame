// ── Constants ──────────────────────────────────────────────
const CELL   = 20;         // size of each grid cell in pixels
const COLS   = 20;         // number of columns  (400 / 20)
const ROWS   = 20;         // number of rows     (400 / 20)
const BASE_SPEED  = 150;   // starting interval in ms (lower = faster)
const SPEED_STEP  = 10;    // ms to subtract per speed-up
const MIN_SPEED   = 60;    // fastest the game can go

// ── DOM References ──────────────────────────────────────────
const canvas        = document.getElementById('game-canvas');
const ctx           = canvas.getContext('2d');
const startScreen   = document.getElementById('start-screen');
const gameoverScreen= document.getElementById('gameover-screen');
const playBtn       = document.getElementById('play-btn');
const restartBtn    = document.getElementById('restart-btn');
const scoreEl       = document.getElementById('score');
const finalScoreEl  = document.getElementById('final-score');
const scoreDisplay  = document.getElementById('score-display');

// ── Game State ──────────────────────────────────────────────
let snake, direction, nextDirection, food, score, speed, loopTimer, running;

// ── Initialise / Reset ──────────────────────────────────────
function initGame() {
  // Snake starts as 3 segments moving right, centred vertically
  snake = [
    { x: 4, y: 10 },
    { x: 3, y: 10 },
    { x: 2, y: 10 },
  ];
  direction     = { x: 1, y: 0 };   // moving right
  nextDirection = { x: 1, y: 0 };
  score  = 0;
  speed  = BASE_SPEED;
  running = true;

  updateScoreDisplay();
  placeFood();
  clearInterval(loopTimer);
  startLoop();
}

// ── Game Loop ───────────────────────────────────────────────
function startLoop() {
  loopTimer = setInterval(tick, speed);
}

function tick() {
  direction = { ...nextDirection };   // commit queued direction

  // New head position
  const head = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  // Wall collision?
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) {
    endGame(); return;
  }

  // Self collision?
  if (snake.some(seg => seg.x === head.x && seg.y === head.y)) {
    endGame(); return;
  }

  snake.unshift(head);   // grow snake

  // Ate food?
  if (head.x === food.x && head.y === food.y) {
    score++;
    updateScoreDisplay();
    placeFood();
    checkSpeedUp();
    // don't pop tail — snake grows by 1
  } else {
    snake.pop();           // move: remove tail
  }

  draw();
}

// ── Speed ───────────────────────────────────────────────────
function checkSpeedUp() {
  // Speed up every 5 points
  if (score % 5 === 0) {
    speed = Math.max(MIN_SPEED, speed - SPEED_STEP);
    clearInterval(loopTimer);
    startLoop();
  }
}

// ── Food ────────────────────────────────────────────────────
function placeFood() {
  let pos;
  // Keep regenerating until food isn't on the snake
  do {
    pos = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some(seg => seg.x === pos.x && seg.y === pos.y));
  food = pos;
}

// ── Score Display ───────────────────────────────────────────
function updateScoreDisplay() {
  scoreEl.textContent = String(score).padStart(2, '0');
  // brief glow bump on the score HUD
  scoreDisplay.classList.remove('bump');
  void scoreDisplay.offsetWidth; // reflow trick to restart animation
  scoreDisplay.classList.add('bump');
  setTimeout(() => scoreDisplay.classList.remove('bump'), 300);
}

// ── Drawing ─────────────────────────────────────────────────
function draw() {
  // Clear
  ctx.fillStyle = '#060b06';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Draw subtle grid
  ctx.strokeStyle = 'rgba(30,61,30,0.35)';
  ctx.lineWidth = 0.5;
  for (let c = 0; c <= COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * CELL, 0);
    ctx.lineTo(c * CELL, canvas.height);
    ctx.stroke();
  }
  for (let r = 0; r <= ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * CELL);
    ctx.lineTo(canvas.width, r * CELL);
    ctx.stroke();
  }

  // Draw food (glowing dot)
  const fx = food.x * CELL + CELL / 2;
  const fy = food.y * CELL + CELL / 2;
  ctx.save();
  ctx.shadowColor = '#ff4444';
  ctx.shadowBlur  = 14;
  ctx.fillStyle   = '#ff4444';
  ctx.beginPath();
  ctx.arc(fx, fy, CELL / 2 - 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Draw snake
  snake.forEach((seg, i) => {
    const isHead = i === 0;
    const alpha  = isHead ? 1 : Math.max(0.35, 1 - i * 0.03);

    ctx.save();
    ctx.shadowColor = '#39ff14';
    ctx.shadowBlur  = isHead ? 18 : 8;
    ctx.fillStyle   = isHead
      ? `rgba(57,255,20,${alpha})`
      : `rgba(30,180,10,${alpha})`;

    const pad = isHead ? 1 : 2;
    ctx.beginPath();
    ctx.roundRect(
      seg.x * CELL + pad,
      seg.y * CELL + pad,
      CELL - pad * 2,
      CELL - pad * 2,
      isHead ? 4 : 3
    );
    ctx.fill();
    ctx.restore();
  });
}

// ── End Game ─────────────────────────────────────────────────
function endGame() {
  running = false;
  clearInterval(loopTimer);
  finalScoreEl.textContent = score;

  // brief pause then show game over
  setTimeout(() => {
    canvas.style.display      = 'none';
    gameoverScreen.style.display = 'flex';
    gameoverScreen.style.animation = 'fadeIn 0.4s ease';
  }, 200);
}

// ── Keyboard Controls ────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (!running) return;

  // Prevent page scroll with arrow keys during gameplay
  if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)) {
    e.preventDefault();
  }

  switch (e.key) {
    case 'ArrowUp':
      if (direction.y !== 1)  nextDirection = { x: 0, y: -1 }; break;
    case 'ArrowDown':
      if (direction.y !== -1) nextDirection = { x: 0, y:  1 }; break;
    case 'ArrowLeft':
      if (direction.x !== 1)  nextDirection = { x: -1, y: 0 }; break;
    case 'ArrowRight':
      if (direction.x !== -1) nextDirection = { x:  1, y: 0 }; break;
  }
});

// ── Button Handlers ──────────────────────────────────────────
playBtn.addEventListener('click', () => {
  startScreen.style.display = 'none';
  canvas.style.display      = 'block';
  initGame();
});

restartBtn.addEventListener('click', () => {
  gameoverScreen.style.display = 'none';
  canvas.style.display         = 'block';
  initGame();
});
