// Sunny Plot — garden state and the rules of growing.
// A plot holds one crop, a growth clock, soil moisture and dry-day count.
// Growth only happens on a watered day; a dry crop withers after two dry days.

import {
  BEDS, PLOTS_PER_BED, PLOT_COUNT, CROPS, CROP_ORDER, DAYS_PER_SEASON,
  SEASONS, WEATHERS, START_COINS, START_SEEDS, MAX_MOISTURE,
  DRY_DAYS_TO_WITHER, STAGE_COUNT,
} from './config.js';

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

export function makePlot() {
  return { crop: null, growth: 0, moisture: 0, dryDays: 0, withered: false, justWatered: 0 };
}

export function makeWorld(seed = 1) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(makePlot());
  return {
    day: 1,
    year: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    plots,
    weather: 'sunny',
    tool: TOOL_WATER,
    selectedCrop: 'tomato',
    log: ['Welcome to Sunny Plot! Plant a seed, water it, harvest it.'],
    harvestedTotal: 0,
    earnedTotal: 0,
    rngState: seed >>> 0,
    daySummary: null,
    muted: false,
    over: false,
  };
}

export function seasonOf(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonBoosted(cropId, day) {
  return seasonOf(day).boost.includes(cropId);
}

export function growthRate(cropId, day) {
  let rate = 1;
  if (seasonBoosted(cropId, day)) rate += 1;
  if (seasonOf(day).id === 'winter' && cropId !== 'pumpkin') rate = 0.5;
  return rate;
}

export function stageOf(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const fraction = Math.min(1, plot.growth / crop.growDays);
  return Math.min(STAGE_COUNT - 1, Math.floor(fraction * STAGE_COUNT));
}

export function isRipe(plot) {
  return plot.crop !== null && !plot.withered && stageOf(plot) === STAGE_COUNT - 1;
}

export function plotAt(world, bed, col) {
  return world.plots[bed * PLOTS_PER_BED + col];
}

function nextRandom(world) {
  // Small deterministic PRNG so staged screenshots are reproducible.
  world.rngState = (world.rngState * 1664525 + 1013904223) >>> 0;
  return world.rngState / 4294967296;
}

export function pushLog(world, text) {
  world.log.unshift(text);
  if (world.log.length > 6) world.log.length = 6;
}

export function plantSeed(world, plot) {
  const cropId = world.selectedCrop;
  if (plot.crop) return { ok: false, reason: 'occupied' };
  if ((world.seeds[cropId] || 0) <= 0) return { ok: false, reason: 'no-seed' };
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 1);
  plot.dryDays = 0;
  plot.withered = false;
  pushLog(world, `Planted ${CROPS[cropId].name}.`);
  return { ok: true, crop: cropId };
}

export function waterPlot(world, plot) {
  if (!plot.crop) return { ok: false, reason: 'empty' };
  if (plot.withered) return { ok: false, reason: 'withered' };
  plot.moisture = MAX_MOISTURE;
  plot.dryDays = 0;
  plot.justWatered = 1;
  return { ok: true };
}

export function harvestPlot(world, plot) {
  if (!isRipe(plot)) return { ok: false, reason: 'not-ripe' };
  const crop = CROPS[plot.crop];
  world.harvest[plot.crop] = (world.harvest[plot.crop] || 0) + 1;
  world.harvestedTotal += 1;
  const id = plot.crop;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  pushLog(world, `Harvested a ${crop.name}! (+1 in basket)`);
  return { ok: true, crop: id };
}

export function clearPlot(world, plot) {
  if (!plot.crop && !plot.withered) return { ok: false, reason: 'empty' };
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = 0;
  plot.dryDays = 0;
  plot.withered = false;
  pushLog(world, 'Cleared the plot.');
  return { ok: true };
}

export function buySeed(world, cropId, count = 1) {
  const crop = CROPS[cropId];
  const cost = crop.seedPrice * count;
  if (world.coins < cost) return { ok: false, reason: 'no-coins' };
  world.coins -= cost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + count;
  pushLog(world, `Bought ${count}× ${crop.name} seed for ${cost} coins.`);
  return { ok: true };
}

export function sellHarvest(world) {
  let total = 0;
  let count = 0;
  for (const id of Object.keys(world.harvest)) {
    const n = world.harvest[id];
    if (n > 0) {
      total += n * CROPS[id].sellPrice;
      count += n;
      world.harvest[id] = 0;
    }
  }
  if (count === 0) return { ok: false, reason: 'empty' };
  world.coins += total;
  world.earnedTotal += total;
  pushLog(world, `Sold ${count} produce for ${total} coins!`);
  return { ok: true, total, count };
}

export function rollWeather(world) {
  const r = nextRandom(world);
  world.weather = r < 0.45 ? 'sunny' : r < 0.75 ? 'cloudy' : 'rainy';
  return world.weather;
}

export function endDay(world) {
  const season = seasonOf(world.day);
  const weather = WEATHERS[world.weather];
  let grew = 0;
  let ripened = 0;
  let withered = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.withered) continue;
    const wasRipe = isRipe(plot);
    if (world.weather === 'rainy') plot.moisture = MAX_MOISTURE;
    if (plot.moisture > 0) {
      plot.growth += growthRate(plot.crop, world.day);
      plot.dryDays = 0;
      grew += 1;
      if (!wasRipe && isRipe(plot)) ripened += 1;
    } else {
      plot.dryDays += 1;
      if (plot.dryDays >= DRY_DAYS_TO_WITHER) {
        plot.withered = true;
        withered += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - weather.dryRate);
    if (plot.moisture === 0 && world.weather !== 'rainy') plot.moisture = 0;
    plot.justWatered = 0;
  }
  world.day += 1;
  const nextSeason = seasonOf(world.day);
  rollWeather(world);
  const summary = {
    day: world.day - 1,
    season: season.name,
    weather: world.weather,
    grew,
    ripened,
    withered,
    seasonChanged: nextSeason.id !== season.id,
    nextSeason: nextSeason.name,
  };
  world.daySummary = summary;
  pushLog(world, `Day ${summary.day} done: ${grew} crops grew, ${ripened} ripened, ${withered} withered.`);
  if (summary.seasonChanged) pushLog(world, `A new season begins: ${summary.nextSeason}!`);
  return summary;
}

export function cropList() {
  return CROP_ORDER.map((id) => CROPS[id]);
}
