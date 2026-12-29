/**
 * GLYPH BIMETALLIC — Phase 2: Ancient Sandstone Monolith Court Environment
 * Renders background ruins, raised carved stone platform, bimetallic inlays,
 * obelisks with cast shadows, and drifting dust motes.
 * Also exposes obstacle rectangles for future collision & line-of-sight phases.
 */
const CourtEnvironment = (() => {
  const W = GAME_CONFIG.CANVAS_WIDTH;
  const H = GAME_CONFIG.CANVAS_HEIGHT;

  // Main raised stone platform bounds
  const platform = { x: 110, y: 80, w: W - 220, h: H - 160 };

  // Level-specific obelisk layouts
  const levelObelisks = {
    1: [
      { x: 250, y: 170, w: 46, h: 46, tall: 72, glyph: "▲" },
      { x: 904, y: 170, w: 46, h: 46, tall: 72, glyph: "◆" },
      { x: 250, y: 484, w: 46, h: 46, tall: 72, glyph: "◈" },
      { x: 904, y: 484, w: 46, h: 46, tall: 72, glyph: "▼" },
      { x: 470, y: 245, w: 38, h: 38, tall: 54, glyph: "┼" },
      { x: 692, y: 417, w: 38, h: 38, tall: 54, glyph: "┼" },
    ],
    2: [
      { x: 220, y: 145, w: 44, h: 44, tall: 78, glyph: "◈" },
      { x: 936, y: 145, w: 44, h: 44, tall: 78, glyph: "◈" },
      { x: 220, y: 511, w: 44, h: 44, tall: 78, glyph: "▲" },
      { x: 936, y: 511, w: 44, h: 44, tall: 78, glyph: "▼" },
      { x: 410, y: 155, w: 42, h: 42, tall: 64, glyph: "◆" },
      { x: 748, y: 155, w: 42, h: 42, tall: 64, glyph: "◆" },
      { x: 410, y: 503, w: 42, h: 42, tall: 64, glyph: "┼" },
      { x: 748, y: 503, w: 42, h: 42, tall: 64, glyph: "┼" },
    ],
  };

  // Low sandstone rubble / barrier environmental obstacles
  const levelObstacles = {
    1: [
      { x: 560, y: 145, w: 80, h: 24 },
      { x: 560, y: 531, w: 80, h: 24 },
    ],
    2: [
      { x: 550, y: 135, w: 100, h: 24 },
      { x: 550, y: 541, w: 100, h: 24 },
      { x: 265, y: 315, w: 26, h: 70 },
      { x: 909, y: 315, w: 26, h: 70 },
    ],
  };

  let obstacles = levelObstacles[1].map((o) => ({ ...o }));
  let obelisks = levelObelisks[1].map((o) => ({ ...o }));
  let currentLevel = 1;

  function setLevel(levelNum) {
    currentLevel = levelNum === 2 ? 2 : 1;
    const src = levelObelisks[currentLevel];
    obelisks.length = 0;
    for (const o of src) obelisks.push({ ...o });

    const obsSrc = levelObstacles[currentLevel];
    obstacles.length = 0;
    for (const b of obsSrc) obstacles.push({ ...b });
  }

  // Outer ruined colonnade pillars (background elements)
  const colonnadePillars = [];
  for (let x = 50; x <= W - 50; x += 110) {
    colonnadePillars.push({ x, y: 30 });
    colonnadePillars.push({ x, y: H - 30 });
  }

  // Deterministic pseudo-random helper for flagstone variation
  function hash(a, b) {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // Drifting sunlit dust motes
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: hash(i, 1) * W,
    y: hash(i, 2) * H,
    r: 1 + hash(i, 3) * 1.8,
    vx: 6 + hash(i, 4) * 10,
    vy: -2 + hash(i, 5) * 4,
    alpha: 0.15 + hash(i, 6) * 0.28,
  }));

  let time = 0;

  // Periodic desert wind gust system
  const windPresets = [
    { label: "CALM", vx: 12, vy: 2, intensity: 0.18, duration: 7 },
    { label: "EAST", vx: 120, vy: 18, intensity: 0.55, duration: 5.5 },
    { label: "CALM", vx: 10, vy: -3, intensity: 0.15, duration: 6 },
    { label: "WEST SQUALL", vx: -185, vy: 42, intensity: 0.9, duration: 4.8 },
    { label: "SOUTH-EAST", vx: 95, vy: 85, intensity: 0.65, duration: 5.2 },
  ];
  let windIndex = 0;
  let windTimer = windPresets[0].duration;
  const wind = { vx: 12, vy: 2, intensity: 0.18, label: "CALM" };

  // Dust streak particles driven by wind
  const dustStreaks = Array.from({ length: 42 }, (_, i) => ({
    x: hash(i, 11) * W,
    y: hash(i, 12) * H,
    len: 10 + hash(i, 13) * 26,
    speedMul: 0.65 + hash(i, 14) * 0.85,
    alpha: 0.12 + hash(i, 15) * 0.3,
  }));

  function update(dt) {
    time += dt;

    // Advance wind cycle
    windTimer -= dt;
    if (windTimer <= 0) {
      windIndex = (windIndex + 1) % windPresets.length;
      windTimer = windPresets[windIndex].duration;
    }
    const target = windPresets[windIndex];
    const blend = Math.min(1, dt * 1.6);
    wind.vx += (target.vx - wind.vx) * blend;
    wind.vy += (target.vy - wind.vy) * blend;
    wind.intensity += (target.intensity - wind.intensity) * blend;
    wind.label = target.label;

    for (const m of motes) {
      m.x += (m.vx + wind.vx * 0.35) * dt;
      m.y += (m.vy + wind.vy * 0.35) * dt;
      if (m.x > W + 10) m.x = -10;
      if (m.x < -10) m.x = W + 10;
      if (m.y < -10) m.y = H + 10;
      if (m.y > H + 10) m.y = -10;
    }

    for (const s of dustStreaks) {
      s.x += wind.vx * s.speedMul * dt;
      s.y += wind.vy * s.speedMul * dt;
      if (s.x > W + 40) s.x = -40;
      if (s.x < -40) s.x = W + 40;
      if (s.y > H + 40) s.y = -40;
      if (s.y < -40) s.y = H + 40;
    }
  }

  function drawBackground(ctx) {
    const C = GAME_CONFIG.COLORS;

    // Warm desert courtyard base gradient
    const bgGrad = ctx.createRadialGradient(W * 0.25, H * 0.15, 60, W * 0.5, H * 0.5, W * 0.78);
    bgGrad.addColorStop(0, C.sandWarm);
    bgGrad.addColorStop(0.55, C.sandMid);
    bgGrad.addColorStop(1, C.sandDeep);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle sand drift contours
    ctx.save();
    ctx.strokeStyle = "rgba(223, 190, 143, 0.08)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const yBase = 55 + i * 115;
      ctx.beginPath();
      ctx.moveTo(0, yBase);
      ctx.bezierCurveTo(W * 0.3, yBase - 18, W * 0.7, yBase + 22, W, yBase - 8);
      ctx.stroke();
    }
    ctx.restore();

    // Outer ruined perimeter walls & colonnade pillars
    ctx.save();
    ctx.fillStyle = "rgba(38, 26, 15, 0.7)";
    ctx.fillRect(0, 0, W, 18);
    ctx.fillRect(0, H - 18, W, 18);
    ctx.fillRect(0, 0, 18, H);
    ctx.fillRect(W - 18, 0, 18, H);

    for (const p of colonnadePillars) {
      // Cast shadow
      ctx.fillStyle = C.shadow;
      ctx.fillRect(p.x - 10, p.y - 8, 34, 24);
      // Broken pillar cap
      ctx.fillStyle = C.stoneShade;
      ctx.fillRect(p.x - 14, p.y - 14, 28, 28);
      ctx.fillStyle = C.stoneLight;
      ctx.fillRect(p.x - 14, p.y - 14, 28, 6);
      ctx.strokeStyle = C.stoneEdge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x - 14, p.y - 14, 28, 28);
    }
    ctx.restore();
  }

  function drawPlatform(ctx) {
    const C = GAME_CONFIG.COLORS;
    const { x, y, w, h } = platform;

    // Platform drop shadow
    ctx.fillStyle = "rgba(12, 7, 3, 0.55)";
    ctx.fillRect(x + 14, y + 18, w, h);

    // Lower stone step / foundation rim
    ctx.fillStyle = C.stoneEdge;
    ctx.fillRect(x - 10, y - 6, w + 20, h + 18);

    // Main platform surface
    const surfGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    surfGrad.addColorStop(0, C.stoneLight);
    surfGrad.addColorStop(0.5, C.stoneBase);
    surfGrad.addColorStop(1, C.stoneShade);
    ctx.fillStyle = surfGrad;
    ctx.fillRect(x, y, w, h);

    // Carved flagstone grid
    const tile = 60;
    const cols = Math.floor(w / tile);
    const rows = Math.floor(h / tile);
    ctx.save();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = x + c * tile;
        const ty = y + r * tile;
        const n = hash(c, r);

        if (n > 0.62) {
          ctx.fillStyle = "rgba(255, 240, 210, 0.08)";
          ctx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
        } else if (n < 0.25) {
          ctx.fillStyle = "rgba(65, 44, 22, 0.09)";
          ctx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
        }

        ctx.strokeStyle = "rgba(85, 62, 35, 0.28)";
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, ty, tile, tile);

        // Occasional weathered crack
        if (n > 0.86) {
          ctx.strokeStyle = "rgba(62, 44, 25, 0.35)";
          ctx.beginPath();
          ctx.moveTo(tx + 12, ty + 8);
          ctx.lineTo(tx + 24, ty + 26);
          ctx.lineTo(tx + 18, ty + 42);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Recessed entrance staircases (left & right tactical entries)
    const drawStairs = (sx, sy) => {
      for (let s = 0; s < 3; s++) {
        ctx.fillStyle = s === 0 ? C.stoneLight : s === 1 ? C.stoneBase : C.stoneShade;
        ctx.fillRect(sx + s * 6, sy, 18, 90);
        ctx.strokeStyle = C.stoneEdge;
        ctx.strokeRect(sx + s * 6, sy, 18, 90);
      }
    };
    drawStairs(x - 22, H / 2 - 45);
    drawStairs(x + w - 8, H / 2 - 45);

    // Bimetallic bronze & patina glyph inlay channels
    const cx = W / 2;
    const cy = H / 2;
    const pulse = 0.55 + Math.sin(time * 2.2) * 0.2;

    ctx.save();
    ctx.strokeStyle = C.bronzeDark;
    ctx.lineWidth = 8;
    ctx.strokeRect(x + 28, y + 28, w - 56, h - 56);

    ctx.strokeStyle = C.bronze;
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 28, y + 28, w - 56, h - 56);

    // Cross conduit lines leading to the center dais
    ctx.strokeStyle = `rgba(55, 184, 176, ${pulse * 0.7})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 28, cy);
    ctx.lineTo(x + w - 28, cy);
    ctx.moveTo(cx, y + 28);
    ctx.lineTo(cx, y + h - 28);
    ctx.stroke();

    // Central glyph altar ring
    ctx.fillStyle = C.stoneShade;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = C.bronze;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(43, 212, 212, ${pulse})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.stroke();

    // Inner bimetallic diamond sigil
    ctx.strokeStyle = C.amber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + 26, cy);
    ctx.lineTo(cx, cy + 26);
    ctx.lineTo(cx - 26, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Outer platform bevel border
    ctx.strokeStyle = C.stoneEdge;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  }

  function drawObelisks(ctx) {
    const C = GAME_CONFIG.COLORS;
    const pulse = 0.65 + Math.sin(time * 2.8) * 0.25;

    for (const o of obelisks) {
      // Long angled shadow cast toward bottom-right
      ctx.save();
      ctx.fillStyle = C.shadow;
      ctx.beginPath();
      ctx.moveTo(o.x + o.w, o.y);
      ctx.lineTo(o.x + o.w + o.tall * 0.9, o.y + o.tall * 0.62);
      ctx.lineTo(o.x + o.w * 0.3 + o.tall * 0.9, o.y + o.h + o.tall * 0.62);
      ctx.lineTo(o.x, o.y + o.h);
      ctx.closePath();
      ctx.fill();

      // Base plinth
      ctx.fillStyle = C.stoneEdge;
      ctx.fillRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);

      // Obelisk shaft (top-down perspective)
      ctx.fillStyle = C.stoneShade;
      ctx.fillRect(o.x, o.y, o.w, o.h);

      // Sunlit top-left face
      ctx.fillStyle = C.stoneLight;
      ctx.beginPath();
      ctx.moveTo(o.x, o.y);
      ctx.lineTo(o.x + o.w, o.y);
      ctx.lineTo(o.x + o.w * 0.72, o.y + o.h * 0.28);
      ctx.lineTo(o.x + o.w * 0.28, o.y + o.h * 0.28);
      ctx.closePath();
      ctx.fill();

      // Pyramidion gilded bronze cap
      const pad = 8;
      ctx.fillStyle = C.bronze;
      ctx.fillRect(o.x + pad, o.y + pad, o.w - pad * 2, o.h - pad * 2);
      ctx.strokeStyle = C.bronzeDark;
      ctx.lineWidth = 2;
      ctx.strokeRect(o.x + pad, o.y + pad, o.w - pad * 2, o.h - pad * 2);

      // Glowing carved glyph on cap
      ctx.fillStyle = `rgba(43, 212, 212, ${pulse})`;
      ctx.font = 'bold 14px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(o.glyph, o.x + o.w / 2, o.y + o.h / 2 + 1);
      ctx.restore();
    }
  }

  function drawAtmosphere(ctx) {
    // Warm sunlit vignette from top-left
    const sunGrad = ctx.createRadialGradient(140, 90, 20, 140, 90, 720);
    sunGrad.addColorStop(0, "rgba(255, 214, 140, 0.14)");
    sunGrad.addColorStop(1, "rgba(255, 214, 140, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, W, H);

    // Warm dusk overlay for Sector 02 Monolith Vault
    if (currentLevel === 2) {
      ctx.fillStyle = "rgba(38, 18, 28, 0.18)";
      ctx.fillRect(0, 0, W, H);
    }

    // Floating dust motes
    for (const m of motes) {
      ctx.fillStyle = `rgba(255, 224, 168, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Periodic desert wind dust haze & streaks
    if (wind.intensity > 0.28) {
      ctx.fillStyle = `rgba(218, 178, 118, ${(wind.intensity - 0.25) * 0.16})`;
      ctx.fillRect(0, 0, W, H);
    }

    const wLen = Math.hypot(wind.vx, wind.vy) || 1;
    const ux = wind.vx / wLen;
    const uy = wind.vy / wLen;
    ctx.save();
    ctx.lineCap = "round";
    for (const s of dustStreaks) {
      const streakAlpha = s.alpha * wind.intensity;
      if (streakAlpha < 0.04) continue;
      const drawLen = s.len * (0.4 + wind.intensity * 1.4);
      ctx.strokeStyle = `rgba(235, 200, 145, ${streakAlpha})`;
      ctx.lineWidth = 1 + wind.intensity * 1.1;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + ux * drawLen, s.y + uy * drawLen);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle wind indicator badge (top-left of canvas)
    ctx.save();
    ctx.fillStyle = "rgba(18, 23, 32, 0.78)";
    ctx.strokeStyle = wind.intensity > 0.65 ? "#f5a623" : "#6e5638";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(22, 16, 152, 30, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e6ecf5";
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "left";
    ctx.fillText(`WIND: ${wind.label}`, 32, 34);
    ctx.restore();
  }

  function drawObstacles(ctx) {
    const C = GAME_CONFIG.COLORS;
    for (const b of obstacles) {
      ctx.save();
      ctx.fillStyle = C.shadow;
      ctx.fillRect(b.x + 6, b.y + 8, b.w, b.h);

      ctx.fillStyle = C.stoneShade;
      ctx.strokeStyle = C.stoneEdge;
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeRect(b.x, b.y, b.w, b.h);

      // Sunlit top bevel
      ctx.fillStyle = C.stoneLight;
      ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 5);
      ctx.restore();
    }
  }

  function draw(ctx) {
    drawBackground(ctx);
    drawPlatform(ctx);
    drawObstacles(ctx);
    drawObelisks(ctx);
    drawAtmosphere(ctx);
  }

  return {
    platform,
    obelisks,
    obstacles,
    wind,
    setLevel,
    update,
    draw,
  };
})();
