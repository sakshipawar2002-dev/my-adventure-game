
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startBtn = document.getElementById("startBtn");
const message = document.getElementById("message");
const winScreen = document.getElementById("winScreen");
const scoreText = document.getElementById("score");
const statusText = document.getElementById("status");

const W = canvas.width;
const H = canvas.height;

let started = false;
let won = false;
let keys = {};

const player = {
  x: 55, y: 420,
  w: 28, h: 42,
  vx: 0, vy: 0,
  speed: 240,
  jump: -510,
  grounded: false
};

const gravity = 1350;
const groundY = 480;

const platforms = [
  { x: 0, y: 480, w: 960, h: 60 },
  { x: 190, y: 405, w: 115, h: 15 },
  { x: 365, y: 350, w: 125, h: 15 },
  { x: 555, y: 405, w: 125, h: 15 },
  { x: 755, y: 350, w: 100, h: 15 }
];

let memories = [
  { x: 245, y: 370, collected: false },
  { x: 420, y: 315, collected: false },
  { x: 610, y: 370, collected: false }
];

const plate = {
  x: 700, y: 464, w: 55, h: 16
};

const door = {
  x: 870, y: 375, w: 48, h: 105
};

// Echo system
let recording = false;
let playing = false;
let recordData = [];
let echoIndex = 0;
let echo = null;
let recordTime = 0;
const MAX_RECORD_TIME = 5;

function rectsTouch(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function startGame() {
  started = true;
  message.classList.add("hidden");
  statusText.textContent = "Find the 3 memories!";
  requestAnimationFrame(gameLoop);
}

startBtn.addEventListener("click", startGame);

window.addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();

  if ([" ", "arrowup", "arrowdown",
       "arrowleft", "arrowright"].includes(key)) {
    e.preventDefault();
  }

  if (!keys[key]) {
    if (key === " " || key === "arrowup" || key === "w") {
      if (started && player.grounded && !won) {
        player.vy = player.jump;
        player.grounded = false;
      }
    }

    if (key === "e" && started && !won) {
      toggleEcho();
    }

    if (key === "r" && started) {
      location.reload();
    }
  }

  keys[key] = true;
});

window.addEventListener("keyup", (e) => {
  keys[e.key.toLowerCase()] = false;
});

function toggleEcho() {
  if (recording) {
    recording = false;

    if (recordData.length > 1) {
      playing = true;
      echoIndex = 0;
      echo = { ...recordData[0] };
      statusText.textContent = "Echo replaying...";
    } else {
      statusText.textContent = "Record a longer path!";
    }

    return;
  }

  if (playing) {
    playing = false;
    echo = null;
    statusText.textContent = "Echo stopped.";
    return;
  }

  recordData = [];
  recordTime = 0;
  recordData.push({ x: player.x, y: player.y });
  recording = true;
  statusText.textContent = "Recording your actions...";
}

function update(dt) {
  // Player movement
  let direction = 0;

  if (keys["a"] || keys["arrowleft"]) direction--;
  if (keys["d"] || keys["arrowright"]) direction++;

  player.vx = direction * player.speed;
  player.x += player.vx * dt;

  player.x = Math.max(0, Math.min(W - player.w, player.x));

  // Vertical physics
  const oldBottom = player.y + player.h;

  player.vy += gravity * dt;
  player.y += player.vy * dt;
  player.grounded = false;

  for (const p of platforms) {
    if (
      oldBottom <= p.y + 2 &&
      player.y + player.h >= p.y &&
      player.x + player.w > p.x &&
      player.x < p.x + p.w &&
      player.vy >= 0
    ) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }

  if (player.y > H + 100) {
    player.x = 55;
    player.y = 420;
    player.vy = 0;
  }

  // Collect memories
  for (const m of memories) {
    if (
      !m.collected &&
      rectsTouch(player, {
        x: m.x - 13, y: m.y - 13, w: 26, h: 26
      })
    ) {
      m.collected = true;
      updateScore();
    }
  }

  // Record player positions
  if (recording) {
    recordTime += dt;

    if (recordTime >= 0.07) {
      recordData.push({
        x: player.x,
        y: player.y
      });

      recordTime = 0;
    }

    if (recordData.length > 75) {
      recording = false;
      playing = true;
      echoIndex = 0;
      echo = { ...recordData[0] };
      statusText.textContent = "Echo replaying...";
    }
  }

  // Replay the recorded actions
  if (playing && echoIndex < recordData.length) {
    echo = { ...recordData[echoIndex] };
    echoIndex++;

    if (echoIndex >= recordData.length) {
      playing = false;
      statusText.textContent = "Echo completed.";
    }
  }

  // Check whether echo activates the pressure plate
  const plateActive =
    echo &&
    rectsTouch(
      { ...echo, w: player.w, h: player.h },
      plate
    );

  // Open door when memories are collected and echo activates plate
  if (
    memories.every(m => m.collected) &&
    plateActive
  ) {
    won = true;
    winScreen.classList.remove("hidden");
  }
}

function updateScore() {
  const count = memories.filter(m => m.collected).length;
  scoreText.textContent = `${count} / 3`;
  statusText.textContent = "Memory discovered!";
}

function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, "#101a35");
  gradient.addColorStop(1, "#243b59");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);

  // Stars
  for (let i = 0; i < 65; i++) {
    const x = (i * 137) % W;
    const y = (i * 73) % 330;

    ctx.fillStyle = "#b8e9ff";
    ctx.globalAlpha = 0.25 + (i % 4) * 0.12;
    ctx.fillRect(x, y, 2, 2);
  }

  ctx.globalAlpha = 1;

  // Background mountains
  ctx.fillStyle = "#192b48";
  ctx.beginPath();
  ctx.moveTo(0, 390);
  ctx.lineTo(180, 210);
  ctx.lineTo(340, 390);
  ctx.lineTo(520, 180);
  ctx.lineTo(760, 390);
  ctx.lineTo(960, 220);
  ctx.lineTo(960, 480);
  ctx.lineTo(0, 480);
  ctx.fill();
}

function drawPlatforms() {
  for (const p of platforms) {
    ctx.fillStyle = "#304c66";
    ctx.fillRect(p.x, p.y, p.w, p.h);

    ctx.fillStyle = "#71d6dc";
    ctx.fillRect(p.x, p.y, p.w, 4);
  }
}

function drawMemories() {
  for (const m of memories) {
    if (m.collected) continue;

    const pulse = Math.sin(Date.now() / 180) * 3;

    ctx.shadowColor = "#63e5ff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#8af0ff";
    ctx.beginPath();
    ctx.arc(m.x, m.y, 10 + pulse * 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
  }
}

function drawPlayer() {
  // Body
  ctx.fillStyle = "#f5b66e";
  ctx.fillRect(player.x, player.y, player.w, player.h);

  // Face
  ctx.fillStyle = "#15223a";
  ctx.fillRect(player.x + 17, player.y + 9, 4, 4);

  // Scarf
  ctx.fillStyle = "#66e1f0";
  ctx.fillRect(player.x - 3, player.y + 8, 7, 17);
}

function drawEcho() {
  if (!echo) return;

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.shadowColor = "#64e9ff";
  ctx.shadowBlur = 25;
  ctx.fillStyle = "#66dfff";
  ctx.fillRect(echo.x, echo.y, player.w, player.h);
  ctx.restore();
}

function drawPuzzle() {
  const plateActive =
    echo &&
    rectsTouch(
      { ...echo, w: player.w, h: player.h },
      plate
    );

  ctx.fillStyle = plateActive ? "#6df5d1" : "#b98c54";
  ctx.fillRect(plate.x, plate.y, plate.w, plate.h);

  // Door
  ctx.fillStyle = plateActive &&
    memories.every(m => m.collected)
    ? "#5bd9c2"
    : "#8d6c51";

  ctx.fillRect(door.x, door.y, door.w, door.h);

  ctx.fillStyle = "#f8d78c";
  ctx.fillRect(door.x + 30, door.y + 48, 5, 5);

  ctx.fillStyle = "#ffffff";
  ctx.font = "12px Arial";
  ctx.fillText("ECHO PLATE", plate.x - 9, plate.y - 12);
}

function draw() {
  drawBackground();
  drawPlatforms();
  drawMemories();
  drawPuzzle();
  drawEcho();
  drawPlayer();

  // Recording indicator
  if (recording) {
    ctx.fillStyle = "#ff7070";
    ctx.beginPath();
    ctx.arc(25, 28, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "white";
    ctx.font = "13px Arial";
    ctx.fillText("RECORDING", 40, 33);
  }
}

let lastTime = 0;

function gameLoop(timestamp) {
  if (!started || won) return;

  const dt = Math.min((timestamp - lastTime) / 1000, 0.033);
  lastTime = timestamp;

  update(dt);
  draw();

  requestAnimationFrame(gameLoop);
}

// Draw the world behind the start screen
draw();
