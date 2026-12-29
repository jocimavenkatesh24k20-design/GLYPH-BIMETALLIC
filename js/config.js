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
    bg: "#1b140d",
    gridMinor: "rgba(218, 178, 118, 0.06)",
    gridMajor: "rgba(218, 178, 118, 0.14)",
    frame: "#6e5638",
    amber: "#f5a623",
    cyan: "#2bd4d4",
    danger: "#ff4d5a",
    ok: "#3ad27a",
    text: "#e6ecf5",
    muted: "#a9987e",

    // Ancient Sandstone Monolith Court palette
    sandDeep: "#2c1f13",
    sandMid: "#4d3824",
    sandWarm: "#8a6842",
    stoneBase: "#c7a474",
    stoneLight: "#dfbe8f",
    stoneShade: "#9b7b51",
    stoneEdge: "#6c5233",
    bronze: "#c98b32",
    bronzeDark: "#7a5118",
    patina: "#37b8b0",
    shadow: "rgba(18, 11, 5, 0.42)",
  }),
});
