/**
 * GLYPH BIMETALLIC — Phase 1: Canvas & Game Loop Bootstrap
 * Initializes the 2D HTML5 Canvas, input listeners, HUD hooks, and render loop.
 */
(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = {
    level: document.getElementById("hud-level"),
    objective: document.getElementById("hud-objective"),
    alertFill: document.getElementById("hud-alert-fill"),
    status: document.getElementById("hud-status"),
    timer: document.getElementById("hud-timer"),
    btnRestart: document.getElementById("btn-restart"),
  };

  const state = {
    mode: GAME_CONFIG.STATES.PLAYING,
    currentLevel: 1,
    elapsed: 0,
    alert: 0,
    lastFrameTime: 0,
    keys: new Set(),
    mouse: { x: GAME_CONFIG.CANVAS_WIDTH / 2, y: GAME_CONFIG.CANVAS_HEIGHT / 2, inside: false },
  };

  /**
   * Configure logical resolution scaled by devicePixelRatio for crisp rendering.
   */
  function initCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_CONFIG.CANVAS_WIDTH * dpr;
    canvas.height = GAME_CONFIG.CANVAS_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const tenths = Math.floor((seconds * 10) % 10);
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
  }

  function updateHUD() {
    hud.level.textContent = `SECTOR 0${state.currentLevel} / 0${GAME_CONFIG.TOTAL_LEVELS}`;
    hud.objective.textContent = "CANVAS INITIALIZED";
    hud.timer.textContent = formatTime(state.elapsed);
    hud.alertFill.style.width = `${Math.round(state.alert * 100)}%`;
    hud.status.textContent = state.alert > 0.7 ? "ALERT" : "CLEAR";
  }

  function restartGame() {
    state.elapsed = 0;
    state.alert = 0;
    state.keys.clear();
    updateHUD();
  }

  function bindEvents() {
    window.addEventListener("keydown", (e) => {
      const code = e.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        e.preventDefault();
      }
      state.keys.add(code);
      if (code === "KeyR") {
        restartGame();
      }
    });

    window.addEventListener("keyup", (e) => {
      state.keys.delete(e.code);
    });

    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      state.mouse.x = ((e.clientX - rect.left) / rect.width) * GAME_CONFIG.CANVAS_WIDTH;
      state.mouse.y = ((e.clientY - rect.top) / rect.height) * GAME_CONFIG.CANVAS_HEIGHT;
      state.mouse.inside = true;
    });

    canvas.addEventListener("mouseleave", () => {
      state.mouse.inside = false;
    });

    hud.btnRestart.addEventListener("click", restartGame);
  }

  function update(dt) {
    if (state.mode === GAME_CONFIG.STATES.PLAYING) {
      state.elapsed += dt;
    }
    updateHUD();
  }

  function drawGrid() {
    const { CANVAS_WIDTH: W, CANVAS_HEIGHT: H, GRID_SIZE: G, COLORS } = GAME_CONFIG;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, W, H);

    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += G) {
      ctx.strokeStyle = x % (G * 4) === 0 ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
      ctx.stroke();
    }

    for (let y = 0; y <= H; y += G) {
      ctx.strokeStyle = y % (G * 4) === 0 ? COLORS.gridMajor : COLORS.gridMinor;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
      ctx.stroke();
    }

    // Inner tactical frame
    ctx.strokeStyle = COLORS.frame;
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, W - 24, H - 24);
  }

  function drawReticle() {
    if (!state.mouse.inside) return;
    const { x, y } = state.mouse;
    ctx.save();
    ctx.strokeStyle = "rgba(245, 166, 35, 0.7)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y);
    ctx.lineTo(x + 14, y);
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y - 5);
    ctx.moveTo(x, y + 5);
    ctx.lineTo(x, y + 14);
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    const { CANVAS_WIDTH: W, CANVAS_HEIGHT: H, COLORS } = GAME_CONFIG;
    drawGrid();

    // Center Phase 1 diagnostic banner
    ctx.save();
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.amber;
    ctx.font = 'bold 28px "Cascadia Code", Consolas, monospace';
    ctx.fillText("GLYPH BIMETALLIC", W / 2, H / 2 - 22);

    ctx.fillStyle = COLORS.cyan;
    ctx.font = '14px "Cascadia Code", Consolas, monospace';
    ctx.fillText("PHASE 1 COMPLETE — 2D CANVAS & INPUT LOOP INITIALIZED", W / 2, H / 2 + 12);

    ctx.fillStyle = COLORS.muted;
    ctx.font = '12px "Cascadia Code", Consolas, monospace';
    ctx.fillText(
      `LOGICAL: ${W}×${H}  |  MOUSE: (${Math.round(state.mouse.x)}, ${Math.round(state.mouse.y)})  |  KEYS: ${state.keys.size}`,
      W / 2,
      H / 2 + 42
    );
    ctx.restore();

    drawReticle();
  }

  function loop(timestamp) {
    if (!state.lastFrameTime) state.lastFrameTime = timestamp;
    const dt = Math.min((timestamp - state.lastFrameTime) / 1000, 0.05);
    state.lastFrameTime = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  initCanvas();
  bindEvents();
  updateHUD();
  requestAnimationFrame(loop);
})();
