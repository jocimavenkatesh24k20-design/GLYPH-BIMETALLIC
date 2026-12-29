/**
 * GLYPH BIMETALLIC — Phase 3: Game Loop, Update System, Rendering System & Animation
 * Structured update/render pipeline with animated infiltrator, collision,
 * sound/dust ripples, pause support, and DPR-scaled 2D canvas rendering.
 */
(() => {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hud = {
    level: document.getElementById("hud-level"),
    objective: document.getElementById("hud-objective"),
    alertFill: document.getElementById("hud-alert-fill"),
    status: document.getElementById("hud-status"),
    score: document.getElementById("hud-score"),
    timer: document.getElementById("hud-timer"),
    btnRestart: document.getElementById("btn-restart"),
    overlay: document.getElementById("game-overlay"),
    overlayTitle: document.getElementById("overlay-title"),
    overlaySubtitle: document.getElementById("overlay-subtitle"),
    overlayAction: document.getElementById("overlay-action"),
  };

  // --- Central Game State ---
  const state = {
    mode: GAME_CONFIG.STATES.PLAYING,
    paused: false,
    currentLevel: 1,
    elapsed: 0,
    score: 0,
    alert: 0,
    lastFrameTime: 0,
    overheatTimer: 0,
    hazardTickTimer: 0,
    keys: new Set(),
    mouse: { x: GAME_CONFIG.CANVAS_WIDTH / 2, y: GAME_CONFIG.CANVAS_HEIGHT / 2, inside: false },
    ripples: [],
    popups: [],
  };

  // --- Player Entity (animated infiltrator with velocity physics) ---
  const player = {
    x: 165,
    y: GAME_CONFIG.CANVAS_HEIGHT / 2,
    vx: 0,
    vy: 0,
    r: 14,
    angle: 0,
    maxSpeed: 215,
    sneakSpeed: 108,
    accel: 1200,
    friction: 9.5,
    moving: false,
    sneaking: false,
    thermal: 0.2,
    stripBend: 0,      // -1 (inward curl) to +1 (outward flare)
    stripRotOffset: 0, // manual rotation offset (radians)
    animTime: 0,
    stepTimer: 0,
  };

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
    if (state.paused) {
      hud.objective.textContent = "PAUSED";
    } else if (BimetallicSystem.core.collected) {
      hud.objective.textContent = "CORE ACQUIRED";
    } else if (BimetallicSystem.core.unlocked) {
      hud.objective.textContent = "TAKE GLYPH CORE";
    } else {
      hud.objective.textContent = `NODES ${BimetallicSystem.getActiveCount()}/${BimetallicSystem.getTotalCount()} • LATCH ${ObeliskAssembly.getEngagedCount()}/2`;
    }
    hud.score.textContent = String(state.score).padStart(4, "0");
    hud.timer.textContent = formatTime(state.elapsed);
    hud.alertFill.style.width = `${Math.round(player.thermal * 100)}%`;
    hud.status.textContent = state.paused
      ? "PAUSED"
      : ThermalSystem.overheated
        ? "OVERHEAT"
        : player.sneaking
          ? "COOL"
          : `${Math.round(ThermalSystem.tempC)}°C`;
  }

  function resetPlayer() {
    player.x = 165;
    player.y = GAME_CONFIG.CANVAS_HEIGHT / 2;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    player.moving = false;
    player.sneaking = false;
    player.thermal = 0.2;
    player.stripBend = 0;
    player.stripRotOffset = 0;
    player.animTime = 0;
    player.stepTimer = 0;
  }

  function loadLevel(levelNum) {
    state.currentLevel = levelNum;
    state.mode = GAME_CONFIG.STATES.PLAYING;
    state.elapsed = 0;
    if (levelNum === 1) state.score = 0;
    state.alert = 0;
    state.overheatTimer = 0;
    state.hazardTickTimer = 0;
    state.paused = false;
    state.ripples.length = 0;
    state.popups.length = 0;
    state.keys.clear();
    hud.overlay.classList.add("hidden");
    CourtEnvironment.setLevel(levelNum);
    BimetallicSystem.setLevel(levelNum);
    ObeliskAssembly.reset();
    ThermalSystem.reset();
    TideSystem.reset();
    resetPlayer();
    updateHUD();
  }

  function restartGame() {
    loadLevel(state.currentLevel);
  }

  function handleOverlayAction() {
    if (state.mode === GAME_CONFIG.STATES.LEVEL_CLEAR && state.currentLevel < GAME_CONFIG.TOTAL_LEVELS) {
      loadLevel(state.currentLevel + 1);
    } else if (state.mode === GAME_CONFIG.STATES.GAME_OVER) {
      loadLevel(state.currentLevel);
    } else {
      loadLevel(1);
    }
  }

  function showOverlay(title, subtitle, buttonText) {
    hud.overlayTitle.textContent = title;
    hud.overlaySubtitle.textContent = subtitle;
    hud.overlayAction.textContent = buttonText;
    hud.overlay.classList.remove("hidden");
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
      } else if (code === "KeyP" || code === "Escape") {
        state.paused = !state.paused;
      } else if (code === "Space" && !state.paused) {
        player.stripBend = 0;
        player.stripRotOffset = 0;
      } else if (code === "Minus" || code === "BracketLeft") {
        ThermalSystem.adjustThreshold(-5);
      } else if (code === "Equal" || code === "BracketRight") {
        ThermalSystem.adjustThreshold(5);
      } else if (code === "KeyE" && !state.paused) {
        const latch = ObeliskAssembly.tryToggleAt(player.x, player.y);
        if (latch) {
          spawnRipple(latch.x, latch.y, 76, latch.color);
          SoundFX.latchEngage();
          if (latch.engaged) addScore(250, latch.x, latch.y - 20, latch.color);
        } else {
          const hit = BimetallicSystem.tryInteractAt(player.x, player.y);
          if (hit) {
            spawnRipple(
              hit.type === "node" ? hit.node.x : BimetallicSystem.core.x,
              hit.type === "node" ? hit.node.y : BimetallicSystem.core.y,
              92,
              hit.type === "core" ? "rgba(58, 210, 122, 0.85)" : "rgba(43, 212, 212, 0.75)"
            );
            if (hit.type === "node") {
              SoundFX.nodeToggle(hit.node.active);
              if (hit.node.active) addScore(150, hit.node.x, hit.node.y - 22, hit.node.color);
            } else {
              SoundFX.corePickup();
              addScore(500, BimetallicSystem.core.x, BimetallicSystem.core.y - 26, "#3ad27a");
            }
          }
        }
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

    canvas.addEventListener(
      "wheel",
      (e) => {
        if (state.paused) return;
        e.preventDefault();
        const delta = Math.sign(e.deltaY) * -0.14;
        player.stripBend = Math.max(-1, Math.min(1, player.stripBend + delta));
      },
      { passive: false }
    );

    canvas.addEventListener("mousedown", () => {
      if (state.paused || state.mode !== GAME_CONFIG.STATES.PLAYING) return;
      const latch = ObeliskAssembly.tryToggleAt(state.mouse.x, state.mouse.y, 24);
      if (latch) {
        spawnRipple(latch.x, latch.y, 72, latch.color);
        SoundFX.latchEngage();
        if (latch.engaged) addScore(250, latch.x, latch.y - 20, latch.color);
        return;
      }
      const hit = BimetallicSystem.tryInteractAt(state.mouse.x, state.mouse.y, 26);
      if (hit) {
        spawnRipple(
          hit.type === "node" ? hit.node.x : BimetallicSystem.core.x,
          hit.type === "node" ? hit.node.y : BimetallicSystem.core.y,
          88,
          hit.type === "core" ? "rgba(58, 210, 122, 0.85)" : "rgba(245, 166, 35, 0.75)"
        );
        if (hit.type === "node") {
          SoundFX.nodeToggle(hit.node.active);
          if (hit.node.active) addScore(150, hit.node.x, hit.node.y - 22, hit.node.color);
        } else {
          SoundFX.corePickup();
          addScore(500, BimetallicSystem.core.x, BimetallicSystem.core.y - 26, "#3ad27a");
        }
      } else {
        spawnRipple(state.mouse.x, state.mouse.y, 50, "rgba(245, 166, 35, 0.4)");
      }
    });

    hud.btnRestart.addEventListener("click", restartGame);
    hud.overlayAction.addEventListener("click", handleOverlayAction);
  }

  // --- Collision Helpers ---
  function resolveCircleRect(entity, rect) {
    const closestX = Math.max(rect.x, Math.min(entity.x, rect.x + rect.w));
    const closestY = Math.max(rect.y, Math.min(entity.y, rect.y + rect.h));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < entity.r * entity.r) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = entity.r - dist;
      entity.x += nx * overlap;
      entity.y += ny * overlap;

      // Cancel inward velocity component for smooth wall sliding
      const vn = entity.vx * nx + entity.vy * ny;
      if (vn < 0) {
        entity.vx -= vn * nx;
        entity.vy -= vn * ny;
      }
    }
  }

  function resolveCircleCircle(entity, ox, oy, or) {
    const dx = entity.x - ox;
    const dy = entity.y - oy;
    const minDist = entity.r + or;
    const distSq = dx * dx + dy * dy;

    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = minDist - dist;
      entity.x += nx * overlap;
      entity.y += ny * overlap;

      const vn = entity.vx * nx + entity.vy * ny;
      if (vn < 0) {
        entity.vx -= vn * nx;
        entity.vy -= vn * ny;
      }
    }
  }

  function addScore(points, x, y, color = "#f5a623") {
    state.score += points;
    state.popups.push({ text: `+${points}`, x, y, alpha: 1, color });
  }

  // --- Ripple / Sound Wave Spawner ---
  function spawnRipple(x, y, maxRadius, color) {
    state.ripples.push({ x, y, r: 4, maxRadius, alpha: 0.75, color });
  }

  // --- Update System ---
  function updatePlayer(dt) {
    let ix = 0;
    let iy = 0;
    if (state.keys.has("KeyW") || state.keys.has("ArrowUp")) iy -= 1;
    if (state.keys.has("KeyS") || state.keys.has("ArrowDown")) iy += 1;
    if (state.keys.has("KeyA") || state.keys.has("ArrowLeft")) ix -= 1;
    if (state.keys.has("KeyD") || state.keys.has("ArrowRight")) ix += 1;

    player.sneaking = state.keys.has("ShiftLeft") || state.keys.has("ShiftRight");
    const hasInput = ix !== 0 || iy !== 0;

    if (hasInput) {
      const len = Math.hypot(ix, iy);
      ix /= len;
      iy /= len;
      player.vx += ix * player.accel * dt;
      player.vy += iy * player.accel * dt;
    } else {
      // Exponential damping / friction when no movement input is held
      const damp = Math.exp(-player.friction * dt);
      player.vx *= damp;
      player.vy *= damp;
    }

    // Clamp to current max speed (sneak vs. normal)
    const speedCap = player.sneaking ? player.sneakSpeed : player.maxSpeed;
    const curSpeed = Math.hypot(player.vx, player.vy);
    if (curSpeed > speedCap) {
      player.vx = (player.vx / curSpeed) * speedCap;
      player.vy = (player.vy / curSpeed) * speedCap;
    } else if (curSpeed < 2 && !hasInput) {
      player.vx = 0;
      player.vy = 0;
    }

    // Gentle physical wind push during stronger desert gusts
    const w = CourtEnvironment.wind;
    if (w && w.intensity > 0.3) {
      const push = player.sneaking ? 0.14 : 0.28;
      player.vx += w.vx * push * dt;
      player.vy += w.vy * push * dt;
    }

    // Integrate position
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.moving = Math.hypot(player.vx, player.vy) > 8;

    // Boundary clamping against stone platform walls with velocity stop
    const p = CourtEnvironment.platform;
    const minX = p.x + player.r + 4;
    const maxX = p.x + p.w - player.r - 4;
    const minY = p.y + player.r + 4;
    const maxY = p.y + p.h - player.r - 4;
    if (player.x < minX) { player.x = minX; if (player.vx < 0) player.vx = 0; }
    if (player.x > maxX) { player.x = maxX; if (player.vx > 0) player.vx = 0; }
    if (player.y < minY) { player.y = minY; if (player.vy < 0) player.vy = 0; }
    if (player.y > maxY) { player.y = maxY; if (player.vy > 0) player.vy = 0; }

    // Solid obelisk & environmental obstacle collisions (circle vs rect with wall sliding)
    for (const o of CourtEnvironment.obelisks) {
      resolveCircleRect(player, o);
    }
    for (const b of CourtEnvironment.obstacles) {
      resolveCircleRect(player, b);
    }

    // Solid bimetallic node pedestal collisions (circle vs circle)
    for (const n of BimetallicSystem.nodes) {
      resolveCircleCircle(player, n.x, n.y, n.r - 2);
    }

    if (player.moving) {
      player.animTime += dt * (player.sneaking ? 6 : 11);

      // Periodic footstep sound/dust ripples
      player.stepTimer -= dt;
      if (player.stepTimer <= 0) {
        if (player.sneaking) {
          spawnRipple(player.x, player.y, 26, "rgba(43, 212, 212, 0.55)");
          player.stepTimer = 0.48;
        } else {
          spawnRipple(player.x, player.y, 58, "rgba(245, 166, 35, 0.5)");
          player.stepTimer = 0.28;
        }
      }
    } else {
      player.animTime += dt * 2.2;
      player.stepTimer = 0.08;
    }

    // Thermal strip heat/cool dynamics
    if (player.moving && !player.sneaking) {
      player.thermal = Math.min(1, player.thermal + dt * 0.28);
    } else if (player.sneaking) {
      player.thermal = Math.max(0.05, player.thermal - dt * 0.35);
    } else {
      player.thermal = Math.max(0.15, player.thermal - dt * 0.16);
    }

    // Manual thermal strip bending (Z / X) & rotation (Q / F) controls
    if (state.keys.has("KeyQ")) player.stripRotOffset -= 2.4 * dt;
    if (state.keys.has("KeyF")) player.stripRotOffset += 2.4 * dt;
    if (state.keys.has("KeyZ")) player.stripBend = Math.max(-1, player.stripBend - 1.6 * dt);
    if (state.keys.has("KeyX")) player.stripBend = Math.min(1, player.stripBend + 1.6 * dt);

    // Aim toward mouse
    player.angle = Math.atan2(state.mouse.y - player.y, state.mouse.x - player.x);
  }

  function updateRipples(dt) {
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const rp = state.ripples[i];
      rp.r += 85 * dt;
      rp.alpha = Math.max(0, 1 - rp.r / rp.maxRadius) * 0.7;
      if (rp.r >= rp.maxRadius) {
        state.ripples.splice(i, 1);
      }
    }
  }

  function update(dt) {
    if (state.paused || state.mode !== GAME_CONFIG.STATES.PLAYING) {
      updateHUD();
      return;
    }

    state.elapsed += dt;

    CourtEnvironment.update(dt);
    TideSystem.update(dt);
    ObeliskAssembly.update(dt);
    BimetallicSystem.update(dt);
    LevelManager.update(dt);
    updatePlayer(dt);
    ThermalSystem.update(
      dt,
      player,
      BimetallicSystem.getActiveCount(),
      ObeliskAssembly.getEngagedCount(),
      CourtEnvironment.wind ? CourtEnvironment.wind.intensity : 0,
      TideSystem.level
    );
    const newlyEngaged = ObeliskAssembly.syncWithThermal(
      BimetallicSystem.getActiveCount(),
      BimetallicSystem.getTotalCount(),
      ThermalSystem.tempC,
      ThermalSystem.thresholdC,
      state.currentLevel
    );
    for (const latch of newlyEngaged) {
      spawnRipple(latch.x, latch.y, 110, latch.color);
      SoundFX.latchEngage();
      addScore(250, latch.x, latch.y - 22, latch.color);
    }
    updateRipples(dt);
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.y -= 34 * dt;
      p.alpha -= dt * 1.1;
      if (p.alpha <= 0) state.popups.splice(i, 1);
    }

    // Hazard warning & overheat lose condition (tighter timing in Sector 02)
    const maxOverheat = state.currentLevel === 2 ? 3.0 : 4.5;
    if (ThermalSystem.overheated) {
      state.overheatTimer = Math.min(maxOverheat, state.overheatTimer + dt);
      state.hazardTickTimer -= dt;
      if (state.hazardTickTimer <= 0) {
        SoundFX.hazardTick();
        state.hazardTickTimer = 0.6;
      }
      if (state.overheatTimer >= maxOverheat) {
        state.mode = GAME_CONFIG.STATES.GAME_OVER;
        SoundFX.lose();
        showOverlay(
          "THERMAL BREACH",
          `Overheated in Sector 0${state.currentLevel} after ${formatTime(state.elapsed)} • Score: ${state.score}`,
          "RETRY SECTOR"
        );
      }
    } else {
      state.overheatTimer = Math.max(0, state.overheatTimer - dt * 1.4);
      state.hazardTickTimer = 0.1;
    }

    // Level win check
    if (LevelManager.isPlayerAtExtraction(player, BimetallicSystem.core.collected)) {
      const speedBonus = Math.max(0, Math.round(600 - state.elapsed * 8));
      state.score += 1000 + speedBonus;
      SoundFX.win();
      if (state.currentLevel < GAME_CONFIG.TOTAL_LEVELS) {
        state.mode = GAME_CONFIG.STATES.LEVEL_CLEAR;
        showOverlay(
          "SECTOR 01 CLEAR",
          `Extracted in ${formatTime(state.elapsed)} • Score: ${state.score}`,
          "NEXT SECTOR"
        );
      } else {
        state.mode = GAME_CONFIG.STATES.VICTORY;
        showOverlay(
          "MISSION COMPLETE",
          `All sectors cleared in ${formatTime(state.elapsed)} • Final Score: ${state.score}`,
          "PLAY AGAIN"
        );
      }
    }

    updateHUD();
  }

  // --- Rendering System ---
  function drawRipples() {
    ctx.save();
    for (const rp of state.ripples) {
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlayer() {
    const C = GAME_CONFIG.COLORS;
    const bob = player.moving ? Math.sin(player.animTime) * 1.4 : Math.sin(player.animTime) * 0.6;
    const stride = player.moving ? Math.sin(player.animTime) * 4 : 0;
    const scale = player.sneaking ? 0.9 : 1;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Grounded cast shadow
    ctx.fillStyle = "rgba(18, 11, 5, 0.42)";
    ctx.beginPath();
    ctx.ellipse(5, 6, player.r * 1.05 * scale, player.r * 0.85 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(player.angle);
    ctx.scale(scale, scale);

    // Animated boots / stride
    ctx.fillStyle = "#201912";
    ctx.beginPath();
    ctx.arc(stride, -7, 4.5, 0, Math.PI * 2);
    ctx.arc(-stride, 7, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Cloak & shoulders
    ctx.fillStyle = player.sneaking ? "#1d3538" : "#242c37";
    ctx.strokeStyle = C.bronze;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-1, bob * 0.4, player.r * 0.85, player.r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hood / helm
    ctx.fillStyle = "#151a22";
    ctx.beginPath();
    ctx.arc(2, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Curved bimetallic thermal strips (heat + manual bend + desert wind + tide cooling pull)
    const w = CourtEnvironment.wind;
    const windFlutter = w ? Math.sin(performance.now() * 0.015) * w.intensity * 0.22 + (w.vx / 200) * 0.25 : 0;
    const tidePull = -TideSystem.level * 0.28;
    const effectiveBend = Math.max(-1, Math.min(1, player.stripBend + windFlutter + tidePull));
    BimetallicSystem.drawPlayerThermalStrips(
      ctx,
      player.r,
      player.thermal,
      effectiveBend,
      player.stripRotOffset
    );

    // Glowing bimetallic visor
    ctx.strokeStyle = player.sneaking ? C.cyan : C.amber;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(3, 0, 6.5, -0.7, 0.7);
    ctx.stroke();

    ctx.restore();
  }

  function drawReticle() {
    if (!state.mouse.inside) return;
    const { x, y } = state.mouse;
    ctx.save();
    ctx.strokeStyle = "rgba(245, 166, 35, 0.75)";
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

  function drawPauseBanner() {
    if (!state.paused) return;
    const { CANVAS_WIDTH: W, CANVAS_HEIGHT: H, COLORS } = GAME_CONFIG;
    ctx.save();
    ctx.fillStyle = "rgba(12, 9, 6, 0.55)";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.amber;
    ctx.font = 'bold 28px "Cascadia Code", Consolas, monospace';
    ctx.fillText("PAUSED", W / 2, H / 2 - 6);
    ctx.fillStyle = COLORS.text;
    ctx.font = '13px "Cascadia Code", Consolas, monospace';
    ctx.fillText("Press P or ESC to resume", W / 2, H / 2 + 22);
    ctx.restore();
  }

  function drawHazardWarning() {
    if (state.overheatTimer <= 0.05) return;
    const { CANVAS_WIDTH: W, CANVAS_HEIGHT: H } = GAME_CONFIG;
    const maxOverheat = state.currentLevel === 2 ? 3.0 : 4.5;
    const ratio = state.overheatTimer / maxOverheat;
    const pulse = 0.5 + Math.sin(performance.now() * 0.015) * 0.35;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 77, 90, ${ratio * (0.45 + pulse * 0.45)})`;
    ctx.lineWidth = 8 + ratio * 10;
    ctx.strokeRect(0, 0, W, H);

    ctx.fillStyle = `rgba(255, 77, 90, ${Math.min(1, 0.4 + ratio * 0.6)})`;
    ctx.font = 'bold 13px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText(
      `⚠ THERMAL HAZARD — COOL DOWN (${(maxOverheat - state.overheatTimer).toFixed(1)}s)`,
      W / 2,
      36
    );
    ctx.restore();
  }

  function render() {
    CourtEnvironment.draw(ctx);
    TideSystem.draw(ctx);
    ObeliskAssembly.draw(ctx, player);
    BimetallicSystem.draw(ctx, player);
    LevelManager.draw(
      ctx,
      BimetallicSystem.getActiveCount(),
      ObeliskAssembly.getEngagedCount(),
      BimetallicSystem.core.collected,
      state.currentLevel
    );
    drawRipples();
    drawPlayer();
    ctx.save();
    ctx.font = 'bold 13px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    for (const p of state.popups) {
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.restore();
    ThermalSystem.drawOverlay(ctx);
    drawHazardWarning();
    drawReticle();
    drawPauseBanner();
  }

  // --- Main Loop ---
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
