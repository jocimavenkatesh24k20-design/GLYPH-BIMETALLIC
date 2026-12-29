/**
 * GLYPH BIMETALLIC — Phase 4: Two-Node Bimetallic System & Interactive Glyph Core
 * - Two linked bimetallic relay nodes (Solar / Cryo) with live energy conduit.
 * - Interactive Central Glyph Core that unlocks when both nodes are energized.
 * - Helper to draw curved bimetallic thermal strips on the player character.
 */
const BimetallicSystem = (() => {
  const W = GAME_CONFIG.CANVAS_WIDTH;
  const H = GAME_CONFIG.CANVAS_HEIGHT;

  let time = 0;

  const levelNodes = {
    1: [
      { id: "A", label: "NODE α", x: 380, y: 190, r: 22, active: false, pulse: 0, color: "#f5a623" },
      { id: "B", label: "NODE β", x: 820, y: 510, r: 22, active: false, pulse: 0, color: "#2bd4d4" },
    ],
    2: [
      { id: "A", label: "NODE α", x: 330, y: 225, r: 20, active: false, pulse: 0, color: "#f5a623" },
      { id: "B", label: "NODE β", x: 870, y: 225, r: 20, active: false, pulse: 0, color: "#2bd4d4" },
      { id: "C", label: "NODE γ", x: 870, y: 475, r: 20, active: false, pulse: 0, color: "#f5a623" },
      { id: "D", label: "NODE δ", x: 330, y: 475, r: 20, active: false, pulse: 0, color: "#2bd4d4" },
    ],
  };

  const nodes = levelNodes[1].map((n) => ({ ...n }));

  const core = {
    x: W / 2,
    y: H / 2,
    r: 20,
    unlocked: false,
    collected: false,
    spin: 0,
  };

  function setLevel(levelNum) {
    const src = levelNum === 2 ? levelNodes[2] : levelNodes[1];
    nodes.length = 0;
    for (const n of src) nodes.push({ ...n });
    reset();
  }

  function reset() {
    for (const n of nodes) {
      n.active = false;
      n.pulse = 0;
    }
    core.unlocked = false;
    core.collected = false;
    core.spin = 0;
  }

  function update(dt) {
    time += dt;
    for (const n of nodes) {
      if (n.pulse > 0) n.pulse = Math.max(0, n.pulse - dt * 1.8);
    }
    core.unlocked = nodes.every((n) => n.active);
    core.spin += dt * (core.unlocked ? 2.8 : 0.7);
  }

  function tryInteractAt(px, py, maxDist = 56) {
    for (const n of nodes) {
      const d = Math.hypot(px - n.x, py - n.y);
      if (d <= n.r + maxDist) {
        n.active = !n.active;
        n.pulse = 1;
        return { type: "node", node: n };
      }
    }

    if (core.unlocked && !core.collected) {
      const d = Math.hypot(px - core.x, py - core.y);
      if (d <= core.r + 36) {
        core.collected = true;
        return { type: "core" };
      }
    }
    return null;
  }

  function drawConduit(ctx) {
    const allSynced = nodes.every((n) => n.active);
    const anyActive = nodes.some((n) => n.active);

    ctx.save();
    ctx.setLineDash(allSynced ? [] : [8, 8]);
    ctx.lineDashOffset = -time * 36;
    ctx.lineWidth = allSynced ? 4 : 2.5;
    ctx.strokeStyle = allSynced
      ? "rgba(58, 210, 122, 0.85)"
      : anyActive
        ? "rgba(245, 166, 35, 0.55)"
        : "rgba(127, 143, 166, 0.35)";

    ctx.beginPath();
    if (nodes.length === 2) {
      ctx.moveTo(nodes[0].x, nodes[0].y);
      ctx.lineTo(nodes[1].x, nodes[1].y);
    } else {
      for (let i = 0; i < nodes.length; i++) {
        const cur = nodes[i];
        const next = nodes[(i + 1) % nodes.length];
        ctx.moveTo(cur.x, cur.y);
        ctx.lineTo(next.x, next.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawNodes(ctx, player) {
    for (const n of nodes) {
      const dist = Math.hypot(player.x - n.x, player.y - n.y);
      const near = dist <= n.r + 56;

      ctx.save();
      ctx.translate(n.x, n.y);

      // Outer interaction ring when player is close
      if (near) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, n.r + 12, time * 1.5, time * 1.5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Pulse wave on toggle
      if (n.pulse > 0) {
        ctx.strokeStyle = n.color;
        ctx.globalAlpha = n.pulse * 0.8;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, n.r + (1 - n.pulse) * 44, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Pedestal shadow
      ctx.fillStyle = "rgba(18, 11, 5, 0.42)";
      ctx.beginPath();
      ctx.arc(4, 5, n.r + 3, 0, Math.PI * 2);
      ctx.fill();

      // Base stone ring
      ctx.fillStyle = "#5c4529";
      ctx.strokeStyle = n.active ? n.color : "#8c6e46";
      ctx.lineWidth = n.active ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner bimetallic dual-arc
      ctx.strokeStyle = "#f5a623";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, n.r - 8, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();

      ctx.strokeStyle = "#2bd4d4";
      ctx.beginPath();
      ctx.arc(0, 0, n.r - 8, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();

      // Center indicator
      ctx.fillStyle = n.active ? n.color : "#232a33";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Label & prompt
      ctx.fillStyle = "#e6ecf5";
      ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
      ctx.textAlign = "center";
      ctx.fillText(n.label, 0, n.r + 14);
      if (near) {
        ctx.fillStyle = n.color;
        ctx.fillText(n.active ? "[E] RESET" : "[E] SYNC", 0, -n.r - 12);
      }

      ctx.restore();
    }
  }

  function drawCore(ctx, player) {
    if (core.collected) return;

    const dist = Math.hypot(player.x - core.x, player.y - core.y);
    const near = core.unlocked && dist <= core.r + 42;

    ctx.save();
    ctx.translate(core.x, core.y);

    // Aura
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, core.unlocked ? 46 : 30);
    glow.addColorStop(
      0,
      core.unlocked ? "rgba(58, 210, 122, 0.55)" : "rgba(245, 166, 35, 0.22)"
    );
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, core.unlocked ? 46 : 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(core.spin);

    // Outer bimetallic diamond relic
    ctx.fillStyle = core.unlocked ? "#234a3a" : "#2c241b";
    ctx.strokeStyle = core.unlocked ? "#3ad27a" : "#c98b32";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -core.r);
    ctx.lineTo(core.r * 0.72, 0);
    ctx.lineTo(0, core.r);
    ctx.lineTo(-core.r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner core gem
    ctx.fillStyle = core.unlocked ? "#3ad27a" : "#6b5539";
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Status label
    ctx.save();
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillStyle = core.unlocked ? "#3ad27a" : "#f5a623";
    ctx.fillText(
      core.collected ? "EXTRACTED" : near ? "[E] TAKE CORE" : core.unlocked ? "CORE UNLOCKED" : "CORE LOCKED",
      core.x,
      core.y - core.r - 14
    );
    ctx.restore();
  }

  /**
   * Draws curved dual bimetallic thermal strips around the player (in local rotated coords).
   * thermal: 0 (cool/cyan) -> 1 (hot/amber).
   * bendOffset: -1 (inward cryo curl) -> +1 (outward solar flare).
   * rotOffset: radians manual rotation offset.
   */
  function drawPlayerThermalStrips(ctx, r, thermal, bendOffset = 0, rotOffset = 0) {
    const flex = thermal * 5 + bendOffset * 10;
    const spread = Math.max(0.28, 0.5 + bendOffset * 0.14);

    ctx.save();
    ctx.rotate(rotOffset);
    ctx.lineWidth = 3;
    ctx.lineCap = "round";

    // Left strip — Amber / High-expansion brass
    ctx.strokeStyle = thermal > 0.65 || bendOffset > 0.4 ? "#ff7043" : "#f5a623";
    ctx.beginPath();
    ctx.arc(-2, -1, Math.max(8, r + 5 + flex * 0.55), Math.PI * (0.9 - spread), Math.PI * (0.9 + spread));
    ctx.stroke();

    // Right strip — Cyan / Invar cold metal
    ctx.strokeStyle = thermal < 0.35 || bendOffset < -0.4 ? "#5cf2f2" : "#2bd4d4";
    ctx.beginPath();
    ctx.arc(-2, 1, Math.max(8, r + 5 + flex * 0.55), -Math.PI * (0.9 + spread), -Math.PI * (0.9 - spread));
    ctx.stroke();

    // Tip nodes indicating bend tension
    const tipR = Math.max(8, r + 5 + flex * 0.55);
    const tipA = Math.PI * (0.9 + spread);
    ctx.fillStyle = "#ffe0b2";
    ctx.beginPath();
    ctx.arc(-2 + Math.cos(tipA) * tipR, -1 + Math.sin(tipA) * tipR, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#b2f5ea";
    ctx.beginPath();
    ctx.arc(-2 + Math.cos(-tipA) * tipR, 1 + Math.sin(-tipA) * tipR, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function getActiveCount() {
    return nodes.filter((n) => n.active).length;
  }

  function getTotalCount() {
    return nodes.length;
  }

  function draw(ctx, player) {
    drawConduit(ctx);
    drawNodes(ctx, player);
    drawCore(ctx, player);
  }

  return {
    nodes,
    core,
    setLevel,
    reset,
    update,
    tryInteractAt,
    getActiveCount,
    getTotalCount,
    drawPlayerThermalStrips,
    draw,
  };
})();
