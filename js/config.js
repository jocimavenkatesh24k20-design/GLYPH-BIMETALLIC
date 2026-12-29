/**
 * GLYPH BIMETALLIC — Core Configuration
 * Centralized constants for canvas dimensions, colors, and game states.
 */
const GAME_CONFIG = Object.freeze({
  CANVAS_WIDTH: 1200,
  CANVAS_HEIGHT: 700,
  GRID_SIZE: 40,
  TOTAL_LEVELS: 2,

  STATES: Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    LEVEL_CLEAR: "LEVEL_CLEAR",
    GAME_OVER: "GAME_OVER",
    VICTORY: "VICTORY",
  }),

  COLORS: Object.freeze({
    bg: "#0e131a",
    gridMinor: "rgba(43, 212, 212, 0.045)",
    gridMajor: "rgba(43, 212, 212, 0.1)",
    frame: "#3a4a63",
    amber: "#f5a623",
    cyan: "#2bd4d4",
    danger: "#ff4d5a",
    ok: "#3ad27a",
    text: "#e6ecf5",
    muted: "#7f8fa6",
  }),
});
