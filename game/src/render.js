// Sunny Plot — every pixel the player sees, drawn on one canvas.
// The garden is the hero: the panels stay slim so the beds fill the screen.

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, CROPS, CROP_ORDER, SEASONS,
  DAYS_PER_SEASON, WEATHERS, GOAL_COINS, MAX_MOISTURE, BEDS, PLOTS_PER_BED,
} from './config.js';
import { LAYOUT, plotRect } from './input.js';
import {
  TOOL_SEED, TOOL_WATER, TOOL_HARVEST, TOOL_SHOVEL,
  seasonOf, dayInSeason, isRipe, stageOf, plotAt,
} from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = '700', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawSkyAndGrass(ctx, world) {
  const season = seasonOf(world.day);
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  if (season.id === 'winter') { sky.addColorStop(0, '#bfd9e8'); sky.addColorStop(1, '#e8f1f5'); }
  else if (season.id === 'autumn') { sky.addColorStop(0, '#f7cf8e'); sky.addColorStop(1, '#fdeec9'); }
  else { sky.addColorStop(0, '#8ec9ee'); sky.addColorStop(1, '#d8f0c0'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sun and drifting clouds.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1180, 40, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[180, 36, 1], [520, 28, 0.7], [880, 44, 0.85]]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 34 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 22 * s, cy + 4, 24 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass field behind the beds.
  ctx.fillStyle = season.id === 'winter' ? '#cfe0c8' : '#79b657';
  ctx.fillRect(LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, 668);
  ctx.fillStyle = season.id === 'winter' ? '#c2d6ba' : '#6da94e';
  for (let i = 0; i < 40; i += 1) {
    const gx = LAYOUT.garden.x + ((i * 173) % 780);
    const gy = LAYOUT.garden.y + ((i * 97) % 640);
    ctx.fillRect(gx, gy, 5, 9);
  }
}

function drawSeasonCalendar(ctx, world) {
  const season = seasonOf(world.day);
  const x0 = 400;
  const seasonIndex = SEASONS.indexOf(season);
  text(ctx, season.name.toUpperCase(), x0 + 210, 14, 12, '#5a4632', '800', 'center');
  for (let s = 0; s < SEASONS.length; s += 1) {
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const cx = x0 + (s * DAYS_PER_SEASON + d) * 15;
      const isCurrent = s === seasonIndex && d === dayInSeason(world.day) - 1;
      const isPast = s < seasonIndex || (s === seasonIndex && d < dayInSeason(world.day) - 1);
      ctx.fillStyle = isCurrent ? '#2f6b2f' : isPast ? SEASONS[s].color : '#ffffff';
      ctx.globalAlpha = isPast && !isCurrent ? 0.45 : 1;
      roundRect(ctx, cx, 24, 13, 22, 3);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (isCurrent) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 2;
        roundRect(ctx, cx - 1, 23, 15, 24, 3);
        ctx.stroke();
      }
      text(ctx, String(d + 1), cx + 6.5, 35, 9, isCurrent ? '#fff' : '#4a3a28', '700', 'center');
    }
  }
  text(ctx, `Day ${world.day} · Year ${world.year}`, x0 + 430, 32, 15, '#3d2c17');
  text(ctx, `${WEATHERS[world.weather].icon} ${WEATHERS[world.weather].name}`, 1000, 32, 15, '#3d2c17');
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = 'rgba(255,251,235,0.96)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 64);
  ctx.fillStyle = '#e8d9a8';
  ctx.fillRect(0, 62, CANVAS_WIDTH, 2);
  text(ctx, '🌻 SUNNY PLOT', 16, 32, 26, '#2f6b2f', '800');
  drawSeasonCalendar(ctx, world);
  text(ctx, `🪙 ${world.coins}`, 1240, 26, 20, '#8a6d1b', '800', 'right');
  text(ctx, `Goal ${GOAL_COINS} 🪙`, 1240, 48, 12, '#5a4632', '700', 'right');
}

function drawSeedRow(ctx, world, crop, i, ui) {
  const r = {
    x: LAYOUT.seedRow.x,
    y: LAYOUT.seedRow.y + i * (LAYOUT.seedRow.h + LAYOUT.seedRow.gap),
    w: LAYOUT.seedRow.w,
    h: LAYOUT.seedRow.h,
  };
  const selected = world.tool === TOOL_SEED && world.selectedCrop === crop.id;
  const count = world.seeds[crop.id] || 0;
  ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = selected ? '#e8a100' : '#d8cba8';
  ctx.lineWidth = selected ? 3 : 1;
  ctx.stroke();
  drawCropIcon(ctx, crop, r.x + 26, r.y + 28, 4);
  text(ctx, crop.name, r.x + 48, r.y + 16, 13, '#2f3a24');
  text(ctx, `${crop.growDays}d · ${crop.sellPrice}🪙`, r.x + 48, r.y + 36, 12, '#6b5a3e');
  text(ctx, `×${count}`, r.x + 152, r.y + 28, 15, count > 0 ? '#2f6b2f' : '#b3261e', '800', 'right');
  ctx.fillStyle = world.coins >= crop.seedPrice ? '#2f6b2f' : '#b9b09a';
  roundRect(ctx, r.x + 158, r.y + 8, 34, 30, 7);
  ctx.fill();
  text(ctx, '+', r.x + 175, r.y + 24, 20, '#ffffff', '800', 'center');
  text(ctx, `${crop.seedPrice}🪙`, r.x + 175, r.y + 48, 9, '#6b5a3e', '700', 'center');
}

function drawLeftPanel(ctx, world, ui) {
  ctx.fillStyle = 'rgba(255,251,235,0.96)';
  ctx.fillRect(0, 64, 224, 736);
  ctx.fillStyle = '#e8d9a8';
  ctx.fillRect(222, 64, 2, 736);
  text(ctx, 'SEED POUCH', 14, 88, 15, '#2f6b2f', '800');
  text(ctx, 'Click a seed, then a plot', 14, 104, 11, '#6b5a3e');
  CROP_ORDER.forEach((id, i) => drawSeedRow(ctx, world, CROPS[id], i, ui));
  text(ctx, 'TOOLS', 14, 496, 15, '#2f6b2f', '800');
  const tools = [
    { id: TOOL_WATER, label: '💧 Watering Can  [Q]' },
    { id: TOOL_SEED, label: '🌱 Plant Seed  [1-6]' },
    { id: TOOL_HARVEST, label: '🧺 Harvest  [E]' },
    { id: TOOL_SHOVEL, label: '⛏ Clear Plot  [R]' },
  ];
  tools.forEach((tool, i) => {
    const y = LAYOUT.toolRow.y + i * (LAYOUT.toolRow.h + LAYOUT.toolRow.gap);
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#2f6b2f' : '#ffffff';
    roundRect(ctx, LAYOUT.toolRow.x, y, LAYOUT.toolRow.w, LAYOUT.toolRow.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8cba8';
    ctx.lineWidth = 1;
    ctx.stroke();
    text(ctx, tool.label, LAYOUT.toolRow.x + 10, y + 17, 13, active ? '#ffffff' : '#2f3a24');
  });
  ctx.fillStyle = '#e8a100';
  roundRect(ctx, LAYOUT.endDayButton.x, LAYOUT.endDayButton.y, LAYOUT.endDayButton.w, LAYOUT.endDayButton.h, 10);
  ctx.fill();
  text(ctx, '🌙  END DAY  [Space]', LAYOUT.endDayButton.x + 100, LAYOUT.endDayButton.y + 26, 16, '#ffffff', '800', 'center');
  text(ctx, 'Crops grow only on', 14, 758, 11, '#6b5a3e');
  text(ctx, 'watered days. Rain waters all!', 14, 774, 11, '#6b5a3e');
}

function drawCropIcon(ctx, crop, x, y, stage) {
  drawPlant(ctx, x, y, crop, stage, false, 1);
}

// One plant, drawn by crop shape and growth stage. Size scales with stage.
export function drawPlant(ctx, cx, cy, crop, stage, withered, scale = 1) {
  const s = scale * (0.35 + stage * 0.22);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (withered) {
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 8); ctx.lineTo(-8, -14); ctx.moveTo(0, 8); ctx.lineTo(8, -12); ctx.moveTo(0, 8); ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 10); ctx.quadraticCurveTo(-8, -2, -12, -10);
    ctx.moveTo(0, 10); ctx.quadraticCurveTo(8, -2, 12, -10);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Stem and leaves.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -12); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(-11, -2, 11, 5, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(11, -4, 11, 5, 0.6, 0, Math.PI * 2); ctx.fill();
  if (stage === 1) { ctx.restore(); return; }
  if (crop.shape === 'root') {
    // Carrot: orange root poking out of the soil, leafy top.
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.moveTo(-7, 2); ctx.lineTo(7, 2); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  if (crop.shape === 'leaf') {
    ctx.fillStyle = crop.color;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 8, Math.sin(a) * 6 - 4, 9, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 2) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-6, -14, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(7, -16, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  // Fruit / flower at stages 3 and 4.
  const fruits = stage === 4 ? 3 : 2;
  for (let i = 0; i < fruits; i += 1) {
    const fx = [-13, 10, 0][i];
    const fy = [-8, -12, -20][i];
    const fr = crop.shape === 'flower' ? 9 : stage === 4 ? 9 : 6;
    if (crop.shape === 'flower') {
      ctx.fillStyle = crop.color;
      for (let p = 0; p < 6; p += 1) {
        const a = (p / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * fr * 0.7, fy + Math.sin(a) * fr * 0.7, fr * 0.55, fr * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a1b';
      ctx.beginPath(); ctx.arc(fx, fy, fr * 0.45, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'star') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      for (let p = 0; p < 10; p += 1) {
        const a = -Math.PI / 2 + (p / 10) * Math.PI * 2;
        const rad = p % 2 === 0 ? fr : fr * 0.45;
        const px = fx + Math.cos(a) * rad;
        const py = fy + Math.sin(a) * rad;
        if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = crop.color;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(fx - 3, fy - 3, fr * 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlot(ctx, world, bed, col, ui) {
  const plot = plotAt(world, bed, col);
  const r = plotRect(bed, col);
  const hovered = ui.hoverPlot && ui.hoverPlot.bed === bed && ui.hoverPlot.col === col;
  // Soil: darker and glossier when moist.
  const soil = plot.moisture > 0 ? '#6b4a2b' : '#8a6a45';
  ctx.fillStyle = soil;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffd94d' : '#5d3f22';
  ctx.lineWidth = hovered ? 3 : 2;
  ctx.stroke();
  ctx.fillStyle = plot.moisture > 0 ? '#7d5a35' : '#9a7a52';
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(r.x + 12, r.y + 22 + i * 34, r.w - 24, 5);
  }
  // Moisture drops.
  for (let i = 0; i < MAX_MOISTURE; i += 1) {
    ctx.fillStyle = i < plot.moisture ? '#4db2e8' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(r.x + 16 + i * 16, r.y + 14, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.crop) {
    const crop = CROPS[plot.crop];
    const stage = stageOf(plot);
    drawPlant(ctx, r.x + r.w / 2, r.y + r.h / 2 + 12, crop, stage, plot.withered, 1.5);
    if (plot.withered) {
      text(ctx, 'WITHERED', r.x + r.w / 2, r.y + r.h - 12, 11, '#ffd9a0', '800', 'center');
    } else if (isRipe(plot)) {
      ctx.fillStyle = '#ffd94d';
      roundRect(ctx, r.x + 18, r.y + r.h - 24, r.w - 36, 18, 9);
      ctx.fill();
      text(ctx, 'READY!', r.x + r.w / 2, r.y + r.h - 15, 11, '#5a3a00', '800', 'center');
    } else {
      const pct = Math.round((plot.growth / crop.growDays) * 100);
      text(ctx, `${crop.name.split(' ')[1] || crop.name} ${pct}%`, r.x + r.w / 2, r.y + r.h - 12, 10, '#ffe9c4', '700', 'center');
    }
  } else {
    text(ctx, 'empty', r.x + r.w / 2, r.y + r.h / 2, 13, 'rgba(255,255,255,0.45)', '700', 'center');
  }
}

function drawGarden(ctx, world, ui) {
  text(ctx, `🌷 GARDEN BEDS — ${seasonOf(world.day).name} Day ${dayInSeason(world.day)}`, LAYOUT.garden.x, 84, 16, '#2f3a24', '800');
  const boost = seasonOf(world.day).boost.map((id) => CROPS[id].name.split(' ')[1]).join(' & ');
  text(ctx, `Season bonus: ${boost} ×2`, LAYOUT.garden.x + LAYOUT.garden.w - 8, 84, 13, '#3d2c17', '700', 'right');
  for (let bed = 0; bed < BEDS; bed += 1) {
    ctx.fillStyle = 'rgba(93,63,34,0.55)';
    const bedY = LAYOUT.bed.y + bed * (LAYOUT.bed.h + LAYOUT.bed.gapY);
    roundRect(ctx, LAYOUT.bed.x - 10, bedY, LAYOUT.bed.w + 20, LAYOUT.bed.h + 16, 12);
    ctx.fill();
    for (let col = 0; col < PLOTS_PER_BED; col += 1) drawPlot(ctx, world, bed, col, ui);
  }
}

function drawRightPanel(ctx, world, ui) {
  ctx.fillStyle = 'rgba(255,251,235,0.96)';
  ctx.fillRect(1016, 64, 264, 736);
  ctx.fillStyle = '#e8d9a8';
  ctx.fillRect(1014, 64, 2, 736);
  text(ctx, 'HARVEST BASKET', 1032, 88, 15, '#2f6b2f', '800');
  text(ctx, 'What you picked, ready to sell', 1032, 104, 11, '#6b5a3e');
  CROP_ORDER.forEach((id, i) => {
    const crop = CROPS[id];
    const y = LAYOUT.produceRow.y + i * (LAYOUT.produceRow.h + LAYOUT.produceRow.gap);
    const count = world.harvest[id] || 0;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, LAYOUT.produceRow.x, y, LAYOUT.produceRow.w, LAYOUT.produceRow.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#d8cba8';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCropIcon(ctx, crop, LAYOUT.produceRow.x + 24, y + 22, 4);
    text(ctx, crop.name, LAYOUT.produceRow.x + 46, y + 15, 13, '#2f3a24');
    text(ctx, `${crop.sellPrice}🪙 each`, LAYOUT.produceRow.x + 46, y + 32, 11, '#6b5a3e');
    text(ctx, `×${count}`, LAYOUT.produceRow.x + 200, y + 22, 16, count > 0 ? '#2f6b2f' : '#b9b09a', '800', 'center');
  });
  const totalValue = CROP_ORDER.reduce((sum, id) => sum + (world.harvest[id] || 0) * CROPS[id].sellPrice, 0);
  const totalCount = CROP_ORDER.reduce((sum, id) => sum + (world.harvest[id] || 0), 0);
  ctx.fillStyle = totalCount > 0 ? '#2f6b2f' : '#b9b09a';
  roundRect(ctx, LAYOUT.sellButton.x, LAYOUT.sellButton.y, LAYOUT.sellButton.w, LAYOUT.sellButton.h, 10);
  ctx.fill();
  text(ctx, totalCount > 0 ? `💰  SELL ALL — ${totalValue}🪙` : '💰  SELL ALL — basket empty', LAYOUT.sellButton.x + 116, LAYOUT.sellButton.y + 23, 15, '#ffffff', '800', 'center');
  // Goal progress.
  text(ctx, 'MASTER GARDENER GOAL', 1032, 508, 13, '#2f6b2f', '800');
  const progress = Math.min(1, world.coins / GOAL_COINS);
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, 1032, 520, 232, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#e8a100';
  roundRect(ctx, 1032, 520, Math.max(18, 232 * progress), 18, 9);
  ctx.fill();
  text(ctx, `${world.coins} / ${GOAL_COINS} coins  ·  ${world.harvestedTotal} harvested`, 1032, 552, 12, '#5a4632');
  // Day log.
  text(ctx, 'GARDEN LOG', 1032, 580, 13, '#2f6b2f', '800');
  world.log.forEach((line, i) => {
    const shown = line.length > 36 ? `${line.slice(0, 35)}…` : line;
    text(ctx, `• ${shown}`, 1032, 604 + i * 24, 12, i === 0 ? '#2f3a24' : '#6b5a3e', i === 0 ? '700' : '400');
  });
  text(ctx, 'Keys: 1-6 seeds · Q can · E basket', 1032, 762, 11, '#6b5a3e');
  text(ctx, 'R shovel · Space end day · M mute', 1032, 780, 11, '#6b5a3e');
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = 'rgba(47,107,47,0.92)';
  ctx.fillRect(LAYOUT.bottomBar.x, LAYOUT.bottomBar.y, LAYOUT.bottomBar.w, LAYOUT.bottomBar.h);
  const tip = world.tool === TOOL_WATER
    ? '💧 Watering can in hand — click a planted plot to water it. Watered crops grow overnight.'
    : world.tool === TOOL_SEED
      ? `🌱 Holding ${CROPS[world.selectedCrop].name} seeds — click an empty plot to plant.`
      : world.tool === TOOL_HARVEST
        ? '🧺 Harvest basket ready — click a READY crop to pick it, then sell it on the right.'
        : '⛏ Shovel in hand — click a withered or unwanted plant to clear its plot.';
  text(ctx, tip, LAYOUT.bottomBar.x + 16, LAYOUT.bottomBar.y + 32, 15, '#ffffff');
}

function drawWateringCanCursor(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  // A chunky watering can, tilted as if pouring.
  ctx.fillStyle = '#4d8fd1';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 18, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a76b5';
  ctx.fillRect(-24, -16, 10, 14);
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(40, -16);
  ctx.lineTo(44, -10);
  ctx.lineTo(24, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2f5f8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-6, -18, 12, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = '#7cc0ff';
  for (const [dx, dy] of [[44, -2], [50, 4], [40, 8]]) {
    ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, ui) {
  for (const p of ui.particles || []) {
    ctx.fillStyle = `rgba(80,170,255,${p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDaySummary(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(30,40,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fffbe9';
  roundRect(ctx, 390, 240, 500, 300, 16);
  ctx.fill();
  ctx.strokeStyle = '#e8a100';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `🌙  Day ${s.day} complete`, 640, 280, 24, '#2f6b2f', '800', 'center');
  text(ctx, `${s.weather === 'rainy' ? '☂ Rain fell — every plot is watered!' : s.weather === 'sunny' ? '☀ A sunny day in the garden.' : '☁ A cloudy day in the garden.'}`, 640, 316, 15, '#5a4632', '400', 'center');
  text(ctx, `🌱 ${s.grew} crops grew`, 640, 356, 16, '#2f3a24', '700', 'center');
  text(ctx, `🍅 ${s.ripened} crops ripened — ready to harvest!`, 640, 388, 16, '#2f3a24', '700', 'center');
  if (s.withered > 0) text(ctx, `🥀 ${s.withered} crops withered from thirst`, 640, 420, 16, '#b3261e', '700', 'center');
  if (s.seasonChanged) text(ctx, `🍂 A new season begins: ${s.nextSeason}!`, 640, 452, 16, '#e07b39', '800', 'center');
  text(ctx, 'Click anywhere to keep gardening', 640, 508, 14, '#6b5a3e', '400', 'center');
}

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = '#2f6b2f';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 520, CANVAS_WIDTH, 280);
  // Decorative garden rows on the title.
  for (let row = 0; row < 3; row += 1) {
    ctx.fillStyle = '#6b4a2b';
    roundRect(ctx, 140, 560 + row * 70, 1000, 52, 10);
    ctx.fill();
    const ids = ['tomato', 'carrot', 'lettuce', 'starberry', 'sunpetal', 'pumpkin'];
    for (let i = 0; i < 6; i += 1) {
      drawPlant(ctx, 220 + i * 160, 586 + row * 70, CROPS[ids[(i + row) % 6]], 4, false, 1.6);
    }
  }
  text(ctx, '🌻 SUNNY PLOT 🌻', 640, 150, 64, '#ffd94d', '800', 'center');
  text(ctx, 'A pocket gardening game', 640, 215, 26, '#ffffff', '400', 'center');
  text(ctx, 'Plant seeds · Water every day · Harvest at the peak · Sell & grow rich', 640, 265, 20, '#ffe9a8', '400', 'center');
  text(ctx, 'Four seasons, six crops, one watering can — and a garden that remembers', 640, 300, 17, '#d8f0c0', '400', 'center');
  text(ctx, 'whether you watered it yesterday.', 640, 328, 17, '#d8f0c0', '400', 'center');
  ctx.fillStyle = '#e8a100';
  roundRect(ctx, 490, 380, 300, 64, 14);
  ctx.fill();
  text(ctx, '▶  START GARDENING', 640, 412, 22, '#ffffff', '800', 'center');
  text(ctx, 'Mouse + keyboard · 1-6 seeds · Q water · E harvest · Space end day', 640, 478, 15, '#cfe8b8', '400', 'center');
}

export function drawScene(ctx, world, ui) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  if (ui.screen === SCREEN_TITLE) {
    drawTitleScreen(ctx, world);
    return;
  }
  drawSkyAndGrass(ctx, world);
  drawTopBar(ctx, world);
  drawLeftPanel(ctx, world, ui);
  drawGarden(ctx, world, ui);
  drawRightPanel(ctx, world, ui);
  drawBottomBar(ctx, world);
  drawParticles(ctx, ui);
  if (world.tool === TOOL_WATER && ui.mouse) {
    drawWateringCanCursor(ctx, ui.mouse.x + 14, ui.mouse.y - 10);
  }
  drawDaySummary(ctx, world);
}
