/**
 * GLYPH BIMETALLIC — Phase 15: Ebb & Flood Tide System
 * Automatically reverses between rising (FLOOD) and receding (EBB) tide waves
 * around the sandstone monolith court.
 */
const TideSystem = (() => {
  const W = GAME_CONFIG.CANVAS_WIDTH;
  const H = GAME_CONFIG.CANVAS_HEIGHT;

  let level = 0.15; // 0 = full ebb, 1 = full flood
  let dir = 1; // +1 = FLOOD (rising), -1 = EBB (receding)
  let time = 0;

  function reset() {
    level = 0.15;
    dir = 1;
    time = 0;
  }

  function update(dt) {
    time += dt;
    level += dir * dt * 0.085;
    if (level >= 1) {
      level = 1;
      dir = -1; // Automatic reversal to EBB
    } else if (level <= 0) {
      level = 0;
      dir = 1; // Automatic reversal to FLOOD
    }
  }

  function draw(ctx) {
    const p = CourtEnvironment.platform;
    // Max encroachment around the platform perimeter during FLOOD
    const reach = level * 42;
    const alpha = 0.22 + level * 0.34;
    const shimmer = Math.sin(time * 2.8) * 3;

    ctx.save();
    // Outer translucent teal water plane
    ctx.fillStyle = `rgba(28, 128, 138, ${alpha})`;
    ctx.fillRect(0, 0, W, p.y + reach + shimmer); // top
    ctx.fillRect(0, p.y + p.h - reach - shimmer, W, H - (p.y + p.h - reach - shimmer)); // bottom
    ctx.fillRect(0, 0, p.x + reach * 0.7 + shimmer, H); // left
    ctx.fillRect(p.x + p.w - reach * 0.7 - shimmer, 0, W - (p.x + p.w - reach * 0.7 - shimmer), H); // right

    // Shoreline foam lines
    ctx.strokeStyle = `rgba(178, 245, 234, ${0.3 + level * 0.35})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(
      p.x + reach * 0.7 + shimmer,
      p.y + reach + shimmer,
      p.w - (reach * 0.7 + shimmer) * 2,
      p.h - (reach + shimmer) * 2
    );

    // Compact tide status badge (top-left under wind badge)
    const label = dir > 0 ? "TIDE: FLOOD ▲" : "TIDE: EBB ▼";
    ctx.fillStyle = "rgba(18, 23, 32, 0.78)";
    ctx.strokeStyle = dir > 0 ? "#2bd4d4" : "#6e5638";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(22, 52, 152, 28, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = dir > 0 ? "#5cf2f2" : "#e6ecf5";
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.textAlign = "left";
    ctx.fillText(`${label} ${Math.round(level * 100)}%`, 32, 70);
    ctx.restore();
  }

  return {
    reset,
    update,
    draw,
    get level() {
      return level;
    },
    get isFlooding() {
      return dir > 0;
    },
  };
})();
