/**
 * GLYPH BIMETALLIC — Phase 10: Level 1 (Sector 01 — Sunlit Court)
 * Guided instructions, simple thermal strip puzzle progression,
 * and extraction zone completion trigger.
 */
const LevelManager = (() => {
  const W = GAME_CONFIG.CANVAS_WIDTH;
  const H = GAME_CONFIG.CANVAS_HEIGHT;

  const extraction = { x: W - 155, y: H / 2, r: 34 };
  let time = 0;

  function update(dt) {
    time += dt;
  }

  function getGuidedStep(activeNodes, engagedLatches, coreCollected, level = 1) {
    const sector = level === 2 ? "SECTOR 02" : "SECTOR 01";
    if (coreCollected) {
      return {
        step: 4,
        text: `STEP 4/4: Reach the glowing EXTRACTION ZONE on the right to clear ${sector}.`,
        color: "#3ad27a",
      };
    }
    if (engagedLatches >= 2 && activeNodes >= 2) {
      return {
        step: 3,
        text: "STEP 3/4: Latches locked! Approach the center altar and press [E] to take the GLYPH CORE.",
        color: "#3ad27a",
      };
    }
    if (activeNodes >= 1) {
      return {
        step: 2,
        text: "STEP 2/4: Activate the 2nd node & build heat (move or bend [Z/X] / lower LIMIT [-]) to lock both latches.",
        color: "#f5a623",
      };
    }
    return {
      step: 1,
      text:
        level === 2
          ? "SECTOR 02: Navigate the 8-obelisk vault, sync NODE α & NODE β, and unlock the core."
          : "STEP 1/4: Walk to NODE α and press [E] (or click it) to start the bimetallic circuit.",
      color: "#2bd4d4",
    };
  }

  function isPlayerAtExtraction(player, coreCollected) {
    if (!coreCollected) return false;
    return Math.hypot(player.x - extraction.x, player.y - extraction.y) <= extraction.r + player.r * 0.5;
  }

  function drawExtraction(ctx, coreCollected) {
    const pulse = 0.6 + Math.sin(time * 3.5) * 0.25;
    ctx.save();
    ctx.translate(extraction.x, extraction.y);

    if (coreCollected) {
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, extraction.r + 18);
      grad.addColorStop(0, "rgba(58, 210, 122, 0.55)");
      grad.addColorStop(1, "rgba(58, 210, 122, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, extraction.r + 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = coreCollected ? `rgba(58, 210, 122, ${pulse + 0.2})` : "rgba(155, 123, 81, 0.5)";
    ctx.lineWidth = coreCollected ? 3 : 2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -time * 24;
    ctx.beginPath();
    ctx.arc(0, 0, extraction.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = coreCollected ? "#3ad27a" : "#a9987e";
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.fillText("EXTRACT", 0, 4);
    ctx.restore();
  }

  function drawGuidedBanner(ctx, activeNodes, engagedLatches, coreCollected, level) {
    const info = getGuidedStep(activeNodes, engagedLatches, coreCollected, level);
    const boxW = Math.min(760, W - 260);
    const boxH = 34;
    const x = (W - boxW) / 2;
    const y = H - 52;

    ctx.save();
    ctx.fillStyle = "rgba(18, 23, 32, 0.86)";
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e6ecf5";
    ctx.font = 'bold 11px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(info.text, W / 2, y + boxH / 2 + 1);
    ctx.restore();
  }

  function draw(ctx, activeNodes, engagedLatches, coreCollected, level = 1) {
    drawExtraction(ctx, coreCollected);
    drawGuidedBanner(ctx, activeNodes, engagedLatches, coreCollected, level);
  }

  return {
    extraction,
    update,
    isPlayerAtExtraction,
    draw,
  };
})();
