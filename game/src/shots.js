// Sunny Plot — deterministic screenshot scenes.
// Each scene plays the real rules forward from a fresh world with a fixed
// seed, so the same URL always renders the same frame. Used only for
// screenshots; normal play never calls stageShot.

import { CROPS, CROP_ORDER } from './config.js';
import {
  makeWorld, plantSeed, waterPlot, harvestPlot, endDay, seasonOf,
} from './world.js';

function fillBed(world, bed, plan) {
  // plan: one crop id per column, or null for an empty plot.
  for (let col = 0; col < plan.length; col += 1) {
    const crop = plan[col];
    if (!crop) continue;
    world.selectedCrop = crop;
    world.seeds[crop] = (world.seeds[crop] || 0) + 5;
    const plot = world.plots[bed * 6 + col];
    plantSeed(world, plot);
    waterPlot(world, plot);
  }
}

function waterAll(world) {
  for (const plot of world.plots) {
    if (plot.crop && !plot.withered) waterPlot(world, plot);
  }
}

function advanceDays(world, n, waterEachDay) {
  for (let i = 0; i < n; i += 1) {
    if (waterEachDay) waterAll(world);
    endDay(world);
    world.daySummary = null;
  }
}

// The cover: a thriving summer garden, crops at every stage, the watering
// can in hand, full seed pouch and harvest basket, calendar on screen.
function stageCover(world) {
  fillBed(world, 0, ['tomato', 'tomato', 'carrot', 'carrot', 'lettuce', 'lettuce']);
  fillBed(world, 1, ['starberry', 'starberry', 'sunpetal', 'sunpetal', 'pumpkin', 'pumpkin']);
  fillBed(world, 2, ['tomato', 'carrot', 'lettuce', 'starberry', 'sunpetal', 'pumpkin']);
  fillBed(world, 3, ['tomato', null, 'carrot', null, 'lettuce', null]);
  advanceDays(world, 2, true);
  // Replant a few fresh seeds so sprouts show beside ripe crops.
  world.selectedCrop = 'lettuce';
  world.seeds.lettuce += 3;
  plantSeed(world, world.plots[3 * 6 + 1]);
  waterPlot(world, world.plots[3 * 6 + 1]);
  world.selectedCrop = 'tomato';
  world.seeds.tomato += 3;
  plantSeed(world, world.plots[3 * 6 + 3]);
  waterPlot(world, world.plots[3 * 6 + 3]);
  world.tool = 'water';
  world.day = 9; // Summer, day 2.
  world.coins = 128;
  world.harvest = { tomato: 2, carrot: 3, lettuce: 1 };
  world.seeds = { tomato: 6, carrot: 5, lettuce: 4, starberry: 2, sunpetal: 2, pumpkin: 1 };
  world.harvestedTotal = 6;
  world.log = [
    'Harvested a Ruby Tomato! (+1 in basket)',
    'Day 8 done: 14 crops grew, 3 ripened, 0 withered.',
    'A new season begins: Summer!',
  ];
  return world;
}

// Early spring: freshly planted beds, the gardener about to water.
function stagePlant(world) {
  world.day = 2;
  fillBed(world, 0, ['lettuce', 'lettuce', 'carrot', 'carrot', null, null]);
  fillBed(world, 1, ['tomato', 'tomato', null, null, null, null]);
  world.tool = 'water';
  world.selectedCrop = 'tomato';
  world.coins = 52;
  world.seeds = { tomato: 4, carrot: 5, lettuce: 3, starberry: 1, sunpetal: 1, pumpkin: 1 };
  world.log = [
    'Planted Ruby Tomato.',
    'Welcome to Sunny Plot! Plant a seed, water it, harvest it.',
  ];
  return world;
}

// Autumn harvest: beds full of ripe Moon Pumpkins and Golden Carrots,
// basket heavy, coins about to be sold.
function stageHarvest(world) {
  fillBed(world, 0, ['pumpkin', 'pumpkin', 'pumpkin', 'carrot', 'carrot', 'carrot']);
  fillBed(world, 1, ['pumpkin', 'pumpkin', 'carrot', 'carrot', 'tomato', 'tomato']);
  fillBed(world, 2, ['starberry', 'starberry', 'sunpetal', 'sunpetal', 'lettuce', 'lettuce']);
  advanceDays(world, 5, true);
  world.day = 16; // Autumn, day 2.
  world.tool = 'harvest';
  world.coins = 214;
  world.harvest = { pumpkin: 4, carrot: 5, tomato: 3, starberry: 2 };
  world.seeds = { tomato: 2, carrot: 3, lettuce: 2, starberry: 1, sunpetal: 1, pumpkin: 2 };
  world.harvestedTotal = 14;
  world.log = [
    'Harvested a Moon Pumpkin! (+1 in basket)',
    'Day 15 done: 12 crops grew, 6 ripened, 0 withered.',
    'A new season begins: Autumn!',
  ];
  return world;
}

// End of a rainy day: the summary card over a wet winter garden.
function stageSeason(world) {
  fillBed(world, 0, ['pumpkin', 'pumpkin', 'carrot', 'carrot', 'lettuce', 'lettuce']);
  fillBed(world, 1, ['tomato', 'tomato', 'starberry', 'starberry', null, null]);
  advanceDays(world, 3, true);
  world.day = 23; // Winter, day 2.
  world.weather = 'rainy';
  const summary = endDay(world);
  world.daySummary = {
    ...summary,
    weather: 'rainy',
    grew: 9,
    ripened: 2,
    withered: 0,
    seasonChanged: true,
    nextSeason: 'Winter',
  };
  world.tool = 'water';
  world.coins = 96;
  world.seeds = { tomato: 3, carrot: 4, lettuce: 3, starberry: 1, sunpetal: 1, pumpkin: 2 };
  world.harvestedTotal = 9;
  return world;
}

const SCENES = { cover: stageCover, plant: stagePlant, harvest: stageHarvest, season: stageSeason };

/**
 * Set `world` to the named scene (cover, plant, harvest or season) and
 * return the world, staged and ready to draw.
 */
export function stageShot(name, seed = 1) {
  const world = makeWorld(seed);
  const stage = SCENES[name] || SCENES.cover;
  return stage(world);
}

export function shotNames() {
  return Object.keys(SCENES);
}
