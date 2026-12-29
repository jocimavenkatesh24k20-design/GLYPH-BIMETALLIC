/**
 * GLYPH BIMETALLIC — Phase 5: Obelisk-Etching Bimetallic Assembly
 * Connects the corner sandstone obelisks with dual thermal strip traces
 * and interactive circuit latches that energize the carved monolith etchings.
 */
const ObeliskAssembly = (() => {
  const W = GAME_CONFIG.CANVAS_WIDTH;
  const H = GAME_CONFIG.CANVAS_HEIGHT;

  let time = 0;

  // Interactive circuit latches paired to the left and right obelisk banks
  const latches = [
    {
      id: "L1",
      label: "LATCH I",
      x: 345,
      y: H / 2,
      r: 18,
      engaged: false,
      anim: 0, // 0 = open, 1 = closed
      obeliskIndices: [0, 2], // top-left, bottom-left
      color: "#f5a623",
    },
    {
      id: "L2",
      label: "LATCH II",
      x: W - 345,
      y: H / 2,
      r: 18,
      engaged: false,
      anim: 0,
      obeliskIndices: [1, 3], // top-right, bottom-right
      color: "#2bd4d4",
    },
  ];

  function reset() {
    for (const l of latches) {
      l.engaged = false;
      l.anim = 0;
    }
  }

  function update(dt) {
    time += dt;
    for (const l of latches) {
      const target = l.engaged ? 1 : 0;
      l.anim += (target - l.anim) * Math.min(1, dt * 10);
    }
  }

  function tryToggleAt(px, py, maxDist = 48) {
    for (const l of latches) {
      if (Math.hypot(px - l.x, py - l.y) <= l.r + maxDist) {
        l.engaged = !l.engaged;
        return l;
      }
    }
    return null;
  }

  function getEngagedCount() {
    return latches.filter((l) => l.engaged).length;
  }

  /**
   * Automatically engages circuit latches when the multi-node circuit
   * is energized and the player reaches the target heat threshold.
   * Level 2 enforces an exact ±3°C / ±4°C threshold window challenge.
   * Returns an array of latches that newly engaged this frame.
   */
  function syncWithThermal(activeNodes, totalNodes, tempC, thresholdC, level = 1) {
    const activated = [];
    const halfNodes = Math.ceil(totalNodes / 2);

    let wantL1;
    let wantL2;
    if (level === 2) {
      wantL1 = activeNodes >= halfNodes && Math.abs(tempC - (thresholdC - 10)) <= 4;
      wantL2 = activeNodes >= totalNodes && Math.abs(tempC - thresholdC) <= 3;
    } else {
      wantL1 = activeNodes >= halfNodes && tempC >= thresholdC - 10;
      wantL2 = activeNodes >= totalNodes && tempC >= thresholdC;
    }

    if (wantL1 && !latches[0].engaged) {
      latches[0].engaged = true;
      activated.push(latches[0]);
    }
    if (wantL2 && !latches[1].engaged) {
      latches[1].engaged = true;
      activated.push(latches[1]);
    }
    return activated;
  }

  function drawThermalTrace(ctx, x1, y1, x2, y2, active, color) {
    const midX = (x1 + x2) / 2;
    ctx.save();

    // Recessed bronze channel bed
    ctx.strokeStyle = "rgba(58, 40, 20, 0.72)";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(midX, y1);
    ctx.lineTo(midX, y2);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Dual parallel bimetallic strip rails
    const drawRail = (offset, railColor, dashed) => {
      ctx.strokeStyle = railColor;
      ctx.lineWidth = active ? 2.4 : 1.6;
      if (dashed) {
        ctx.setLineDash([7, 7]);
        ctx.lineDashOffset = -time * 42;
      } else {
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      ctx.moveTo(x1, y1 + offset);
      ctx.lineTo(midX + offset, y1 + offset);
      ctx.lineTo(midX + offset, y2 + offset);
      ctx.lineTo(x2, y2 + offset);
      ctx.stroke();
    };

    drawRail(-2.2, active ? color : "rgba(201, 139, 50, 0.4)", active);
    drawRail(2.2, active ? "#e6ecf5" : "rgba(55, 184, 176, 0.35)", false);

    ctx.restore();
  }

  function drawObeliskEtching(ctx, o, active, color) {
    const pad = 10;
    const pulse = 0.65 + Math.sin(time * 4) * 0.25;

    ctx.save();
    // Etched glowing rune frame around obelisk plinth
    ctx.strokeStyle = active ? color : "rgba(155, 123, 81, 0.5)";
    ctx.lineWidth = active ? 2.5 : 1.5;
    if (active) ctx.globalAlpha = pulse;
    ctx.strokeRect(o.x - pad, o.y - pad, o.w + pad * 2, o.h + pad * 2);

    // Corner rivets / anchor studs
    ctx.fillStyle = active ? "#e6ecf5" : "#6c5233";
    const corners = [
      [o.x - pad, o.y - pad],
      [o.x + o.w + pad, o.y - pad],
      [o.x - pad, o.y + o.h + pad],
      [o.x + o.w + pad, o.y + o.h + pad],
    ];
    for (const [cx, cy] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLatch(ctx, l, player) {
    const near = Math.hypot(player.x - l.x, player.y - l.y) <= l.r + 48;

    ctx.save();
    ctx.translate(l.x, l.y);

    // Near interaction ring
    if (near) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, l.r + 10, -time * 1.4, -time * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shadow
    ctx.fillStyle = "rgba(18, 11, 5, 0.4)";
    ctx.beginPath();
    ctx.roundRect(-l.r + 3, -l.r + 4, l.r * 2, l.r * 2, 5);
    ctx.fill();

    // Brass housing plate
    ctx.fillStyle = "#3f3020";
    ctx.strokeStyle = l.engaged ? l.color : "#8c6e46";
    ctx.lineWidth = l.engaged ? 2.5 : 1.8;
    ctx.beginPath();
    ctx.roundRect(-l.r, -l.r, l.r * 2, l.r * 2, 5);
    ctx.fill();
    ctx.stroke();

    // Pivoting circuit latch arm
    const armAngle = -0.65 + l.anim * 1.3;
    ctx.save();
    ctx.rotate(armAngle);
    ctx.fillStyle = l.engaged ? l.color : "#a9987e";
    ctx.beginPath();
    ctx.roundRect(-4, -12, 8, 24, 3);
    ctx.fill();
    ctx.restore();

    // Center pivot pin
    ctx.fillStyle = l.engaged ? "#e6ecf5" : "#241b12";
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Label & prompt
    ctx.fillStyle = "#e6ecf5";
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText(l.label, 0, l.r + 14);
    if (near) {
      ctx.fillStyle = l.color;
      ctx.fillText(l.engaged ? "[E] OPEN" : "[E] LATCH", 0, -l.r - 10);
    }

    ctx.restore();
  }

  function draw(ctx, player) {
    const obs = CourtEnvironment.obelisks;
    const cx = W / 2;
    const cy = H / 2;

    // 1. Connected thermal strip traces (latch -> obelisks & latch -> center altar)
    for (const l of latches) {
      for (const idx of l.obeliskIndices) {
        const o = obs[idx];
        if (!o) continue;
        drawThermalTrace(ctx, l.x, l.y, o.x + o.w / 2, o.y + o.h / 2, l.engaged, l.color);
      }
      drawThermalTrace(ctx, l.x, l.y, cx, cy, l.engaged, l.color);
    }

    // 2. Obelisk etching frames
    for (const l of latches) {
      for (const idx of l.obeliskIndices) {
        const o = obs[idx];
        if (!o) continue;
        drawObeliskEtching(ctx, o, l.engaged, l.color);
      }
    }

    // 3. Interactive circuit latches
    for (const l of latches) {
      drawLatch(ctx, l, player);
    }
  }

  return {
    latches,
    reset,
    update,
    tryToggleAt,
    syncWithThermal,
    getEngagedCount,
    draw,
  };
})();
