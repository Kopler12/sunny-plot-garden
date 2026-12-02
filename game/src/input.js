// Sunny Plot — mouse and keyboard input, tool picking and plot clicks.
// Layout constants live here so render.js and input.js agree on hit areas.

import { CROP_ORDER, BEDS, PLOTS_PER_BED } from './config.js';
import { TOOL_SEED, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL } from './world.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  leftPanel: { x: 0, y: 64, w: 224, h: 736 },
  garden: { x: 224, y: 64, w: 792, h: 672 },
  rightPanel: { x: 1016, y: 64, w: 264, h: 736 },
  bottomBar: { x: 224, y: 736, w: 792, h: 64 },
  bed: { x: 244, y: 96, w: 752, h: 128, gapY: 22 },
  plot: { w: 112, h: 112, gapX: 14 },
  seedRow: { x: 12, y: 116, w: 200, h: 56, gap: 6 },
  toolRow: { x: 12, y: 514, w: 200, h: 34, gap: 6 },
  endDayButton: { x: 12, y: 686, w: 200, h: 52 },
  sellButton: { x: 1032, y: 430, w: 232, h: 46 },
  produceRow: { x: 1032, y: 118, w: 232, h: 44, gap: 6 },
};

export function plotRect(bed, col) {
  const bedY = LAYOUT.bed.y + bed * (LAYOUT.bed.h + LAYOUT.bed.gapY);
  return {
    x: LAYOUT.bed.x + col * (LAYOUT.plot.w + LAYOUT.plot.gapX),
    y: bedY + 8,
    w: LAYOUT.plot.w,
    h: LAYOUT.plot.h,
  };
}

export function plotAtPoint(x, y) {
  for (let bed = 0; bed < BEDS; bed += 1) {
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const r = plotRect(bed, col);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { bed, col, rect: r };
    }
  }
  return null;
}

function inside(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function hitSeedRow(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const r = {
      x: LAYOUT.seedRow.x,
      y: LAYOUT.seedRow.y + i * (LAYOUT.seedRow.h + LAYOUT.seedRow.gap),
      w: LAYOUT.seedRow.w,
      h: LAYOUT.seedRow.h,
    };
    if (inside(x, y, r)) return { crop: CROP_ORDER[i], rect: r };
  }
  return null;
}

export function hitTool(x, y) {
  const tools = [TOOL_WATER, TOOL_SEED, TOOL_HARVEST, TOOL_SHOVEL];
  for (let i = 0; i < tools.length; i += 1) {
    const r = {
      x: LAYOUT.toolRow.x,
      y: LAYOUT.toolRow.y + i * (LAYOUT.toolRow.h + LAYOUT.toolRow.gap),
      w: LAYOUT.toolRow.w,
      h: LAYOUT.toolRow.h,
    };
    if (inside(x, y, r)) return tools[i];
  }
  return null;
}

export function hitEndDay(x, y) {
  return inside(x, y, LAYOUT.endDayButton);
}

export function hitSell(x, y) {
  return inside(x, y, LAYOUT.sellButton);
}

export function hitBuySeed(x, y) {
  // The small "+" buy button at the right end of each seed row.
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const rowY = LAYOUT.seedRow.y + i * (LAYOUT.seedRow.h + LAYOUT.seedRow.gap);
    const r = { x: LAYOUT.seedRow.x + 158, y: rowY + 8, w: 34, h: 30 };
    if (inside(x, y, r)) return CROP_ORDER[i];
  }
  return null;
}

// Key bindings: 1-6 pick a seed, Q watering can, E harvest basket, R shovel,
// Space ends the day, M mutes the sound.
export function keyAction(code) {
  if (code >= 'Digit1' && code <= 'Digit6') {
    return { type: 'seed', crop: CROP_ORDER[Number(code.slice(5)) - 1] };
  }
  if (code === 'KeyQ') return { type: 'tool', tool: TOOL_WATER };
  if (code === 'KeyE') return { type: 'tool', tool: TOOL_HARVEST };
  if (code === 'KeyR') return { type: 'tool', tool: TOOL_SHOVEL };
  if (code === 'Space') return { type: 'end-day' };
  if (code === 'KeyM') return { type: 'mute' };
  if (code === 'Escape') return { type: 'close-summary' };
  return null;
}
