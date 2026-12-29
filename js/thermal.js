/**
 * GLYPH BIMETALLIC — Phase 7: Heat Generation, Temperature & Adjustable Threshold
 */
const ThermalSystem = (() => {
  const MIN_TEMP = 20;
  const MAX_TEMP = 120;
  const AMBIENT_TEMP = 24;
  const MIN_THRESHOLD = 45;
  const MAX_THRESHOLD = 110;

  let tempC = AMBIENT_TEMP;
  let thresholdC = 75;
  let heatRate = 0; // °C per second (net)
  let overheated = false;

  function reset() {
    tempC = AMBIENT_TEMP;
    heatRate = 0;
    overheated = false;
  }

  function adjustThreshold(delta) {
    thresholdC = Math.max(MIN_THRESHOLD, Math.min(MAX_THRESHOLD, thresholdC + delta));
  }

  function update(dt, player, activeNodes, engagedLatches, windIntensity = 0, tideLevel = 0) {
    // Heat generation sources (movement, manual strip bend, circuits, dry desert wind)
    let gen = 0;
    if (player.moving && !player.sneaking) gen += 14;
    if (player.moving && player.sneaking) gen += 2;
    gen += Math.abs(player.stripBend) * 9;
    gen += activeNodes * 4.5;
    gen += engagedLatches * 3.5;
    gen += windIntensity * 6.5;

    // Natural, sneak & flood-tide cooling
    const tideCool = tideLevel * 9.5;
    const cool = (tempC - AMBIENT_TEMP) * (player.sneaking ? 0.42 : 0.24) + tideCool;
    heatRate = gen - cool;

    tempC = Math.max(MIN_TEMP, Math.min(MAX_TEMP, tempC + heatRate * dt));
    overheated = tempC >= thresholdC;

    // Sync normalized thermal ratio (0..1) back to player for visual strips
    player.thermal = (tempC - MIN_TEMP) / (MAX_TEMP - MIN_TEMP);
  }

  function getNormalizedTemp() {
    return (tempC - MIN_TEMP) / (MAX_TEMP - MIN_TEMP);
  }

  function getNormalizedThreshold() {
    return (thresholdC - MIN_TEMP) / (MAX_TEMP - MIN_TEMP);
  }

  function drawOverlay(ctx) {
    const W = GAME_CONFIG.CANVAS_WIDTH;
    const x = W - 230;
    const y = 26;
    const barW = 190;
    const barH = 12;

    const normTemp = getNormalizedTemp();
    const normThresh = getNormalizedThreshold();

    ctx.save();
    // Background panel
    ctx.fillStyle = "rgba(18, 23, 32, 0.82)";
    ctx.strokeStyle = overheated ? "#ff4d5a" : "#6e5638";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 14, y - 10, barW + 28, 44, 6);
    ctx.fill();
    ctx.stroke();

    // Label & live °C readout + net rate
    ctx.font = 'bold 10px "Cascadia Code", Consolas, monospace';
    ctx.fillStyle = overheated ? "#ff4d5a" : "#e6ecf5";
    ctx.textAlign = "left";
    const rateSign = heatRate >= 0 ? "+" : "";
    ctx.fillText(`TEMP ${tempC.toFixed(1)}°C (${rateSign}${heatRate.toFixed(1)}/s)`, x, y + 3);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f5a623";
    ctx.fillText(`LIM ${thresholdC}°C`, x + barW, y + 3);

    // Track
    const trackY = y + 12;
    ctx.fillStyle = "#1b222e";
    ctx.fillRect(x, trackY, barW, barH);

    // Fill
    const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
    grad.addColorStop(0, "#2bd4d4");
    grad.addColorStop(0.55, "#f5a623");
    grad.addColorStop(1, "#ff4d5a");
    ctx.fillStyle = grad;
    ctx.fillRect(x, trackY, barW * normTemp, barH);

    // Adjustable threshold marker line
    const tx = x + barW * normThresh;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, trackY - 3);
    ctx.lineTo(tx, trackY + barH + 3);
    ctx.stroke();

    ctx.restore();
  }

  return {
    reset,
    adjustThreshold,
    update,
    drawOverlay,
    get tempC() {
      return tempC;
    },
    get thresholdC() {
      return thresholdC;
    },
    get heatRate() {
      return heatRate;
    },
    get overheated() {
      return overheated;
    },
  };
})();
