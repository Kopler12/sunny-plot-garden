// Sunny Plot — game loop, wiring and the title-to-play flow.
// Clicks and keys go through input.js; rules live in world.js; pixels in render.js.

import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config.js';
import {
  makeWorld, plantSeed, waterPlot, harvestPlot, clearPlot,
  buySeed, sellHarvest, endDay, seasonOf,
} from './world.js';
import {
  TOOL_SEED, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL,
} from './world.js';
import {
  LAYOUT, plotAtPoint, hitSeedRow, hitTool, hitEndDay, hitSell, hitBuySeed, keyAction,
} from './input.js';
import { drawScene, SCREEN_TITLE, SCREEN_PLAY } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: the canvas alone fills the frame, no page help text.
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  canvas.style.maxHeight = '100vh';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.borderRadius = '0';
  canvas.style.boxShadow = 'none';
}

let world;
let screen = SCREEN_PLAY;
if (shot) {
  world = stageShot(shot, Number(params.get('seed') || 1));
  screen = SCREEN_PLAY;
} else {
  world = makeWorld(7);
  screen = SCREEN_TITLE;
}

const ui = {
  screen,
  mouse: { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 },
  hoverPlot: null,
  particles: [],
};

function spawnDroplets(rect) {
  for (let i = 0; i < 14; i += 1) {
    ui.particles.push({
      x: rect.x + 20 + Math.random() * (rect.w - 40),
      y: rect.y + 6,
      life: 1,
    });
  }
}

function tickParticles() {
  for (const p of ui.particles) {
    p.y += 6;
    p.life -= 0.08;
  }
  ui.particles = ui.particles.filter((p) => p.life > 0);
}

function playSound(kind) {
  if (world.muted) return;
  if (kind === 'plant') sfx.plant();
  else if (kind === 'water') sfx.water();
  else if (kind === 'harvest') sfx.harvest();
  else if (kind === 'coin') sfx.coin();
  else if (kind === 'error') sfx.error();
  else if (kind === 'day') sfx.day();
}

function useToolOnPlot(plot) {
  if (world.tool === TOOL_SEED) {
    const res = plantSeed(world, plot);
    if (res.ok) playSound('plant');
    else playSound('error');
    return;
  }
  if (world.tool === TOOL_WATER) {
    const res = waterPlot(world, plot);
    if (res.ok) {
      playSound('water');
      const hit = ui.hoverPlot;
      if (hit) spawnDroplets({ x: plotRect(hit.bed, hit.col).x, y: plotRect(hit.bed, hit.col).y, w: 112, h: 112 });
    } else playSound('error');
    return;
  }
  if (world.tool === TOOL_HARVEST) {
    const res = harvestPlot(world, plot);
    if (res.ok) playSound('harvest');
    else playSound('error');
    return;
  }
  if (world.tool === TOOL_SHOVEL) {
    const res = clearPlot(world, plot);
    if (res.ok) playSound('harvest');
    else playSound('error');
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = canvasPoint(event);
  ui.mouse = p;
  ui.hoverPlot = plotAtPoint(p.x, p.y);
});

canvas.addEventListener('click', (event) => {
  const p = canvasPoint(event);
  if (ui.screen === SCREEN_TITLE) {
    ui.screen = SCREEN_PLAY;
    playSound('day');
    return;
  }
  if (world.daySummary) {
    world.daySummary = null;
    return;
  }
  const buy = hitBuySeed(p.x, p.y);
  if (buy) {
    const res = buySeed(world, buy, 1);
    playSound(res.ok ? 'coin' : 'error');
    return;
  }
  const seedHit = hitSeedRow(p.x, p.y);
  if (seedHit) {
    world.selectedCrop = seedHit.crop;
    world.tool = TOOL_SEED;
    playSound('plant');
    return;
  }
  const tool = hitTool(p.x, p.y);
  if (tool) {
    world.tool = tool;
    playSound('plant');
    return;
  }
  if (hitEndDay(p.x, p.y)) {
    const summary = endDay(world);
    playSound(summary.withered > 0 ? 'error' : 'day');
    return;
  }
  if (hitSell(p.x, p.y)) {
    const res = sellHarvest(world);
    playSound(res.ok ? 'coin' : 'error');
    return;
  }
  const hit = plotAtPoint(p.x, p.y);
  if (hit) {
    ui.hoverPlot = hit;
    const plot = world.plots[hit.bed * 6 + hit.col];
    useToolOnPlot(plot);
  }
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') event.preventDefault();
  const action = keyAction(event.code);
  if (!action) return;
  if (action.type === 'seed') {
    world.selectedCrop = action.crop;
    world.tool = TOOL_SEED;
  } else if (action.type === 'tool') {
    world.tool = action.tool;
  } else if (action.type === 'end-day') {
    if (ui.screen === SCREEN_PLAY && !world.daySummary) {
      const summary = endDay(world);
      playSound(summary.withered > 0 ? 'error' : 'day');
    }
  } else if (action.type === 'mute') {
    world.muted = !world.muted;
  } else if (action.type === 'close-summary') {
    world.daySummary = null;
  }
});

function frame() {
  tickParticles();
  drawScene(ctx, world, ui);
  requestAnimationFrame(frame);
}

if (!shot) {
  // Keep the title screen alive until the player starts.
  ui.screen = SCREEN_TITLE;
}
requestAnimationFrame(frame);

// Expose the live state for debugging and play-testing.
window.sunnyPlot = { world, ui, seasonOf };
