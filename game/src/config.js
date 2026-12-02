// Sunny Plot — crop, season and tuning data.
// Every number here is original tuning for this game only.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', boost: ['lettuce', 'starberry'] },
  { id: 'summer', name: 'Summer', color: '#f2b705', boost: ['tomato', 'sunpetal'] },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', boost: ['pumpkin', 'carrot'] },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', boost: ['pumpkin'] },
];

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀', dryRate: 2 },
  cloudy: { name: 'Cloudy', icon: '☁', dryRate: 1 },
  rainy: { name: 'Rainy', icon: '☂', dryRate: 0 },
};

// A crop: how many days it needs, what it sells for, and its look.
export const CROPS = {
  tomato: {
    id: 'tomato', name: 'Ruby Tomato', seedPrice: 6, sellPrice: 14,
    growDays: 3, color: '#e23b2e', leaf: '#3f9e4d', shape: 'round',
  },
  carrot: {
    id: 'carrot', name: 'Golden Carrot', seedPrice: 4, sellPrice: 9,
    growDays: 2, color: '#f28c13', leaf: '#57a639', shape: 'root',
  },
  lettuce: {
    id: 'lettuce', name: 'Emerald Lettuce', seedPrice: 3, sellPrice: 7,
    growDays: 2, color: '#69c24a', leaf: '#4d9c33', shape: 'leaf',
  },
  starberry: {
    id: 'starberry', name: 'Starberry', seedPrice: 8, sellPrice: 18,
    growDays: 4, color: '#d6336c', leaf: '#3f9e4d', shape: 'star',
  },
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', seedPrice: 9, sellPrice: 20,
    growDays: 4, color: '#f7c948', leaf: '#3f7d32', shape: 'flower',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Moon Pumpkin', seedPrice: 10, sellPrice: 26,
    growDays: 5, color: '#ef7d1a', leaf: '#2f7d32', shape: 'round',
  },
};

export const CROP_ORDER = ['tomato', 'carrot', 'lettuce', 'starberry', 'sunpetal', 'pumpkin'];

export const START_COINS = 40;
export const START_SEEDS = { tomato: 3, carrot: 3, lettuce: 3, starberry: 1, sunpetal: 1, pumpkin: 1 };
export const GOAL_COINS = 500;
export const MAX_MOISTURE = 3;
export const DRY_DAYS_TO_WITHER = 2;
export const STAGE_COUNT = 5; // seed, sprout, bush, bloom, ripe
