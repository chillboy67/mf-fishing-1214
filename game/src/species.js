'use strict';
/* Lanternwater species table.
   Every fish that swims in the lake: where it feeds (spot), when it feeds
   (hours), how it fights on the line, what it is worth, and the colours and
   markings fishpaint.js needs to draw it. Spots: reeds (shallows), open
   (mid-water), deep (the channel by the buoy). */
window.LW = window.LW || {};

LW.SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', x: 430, blurb: 'warm shallows, quick small fish' },
  { id: 'open',  name: 'Open Water',    x: 760, blurb: 'the broad middle of the lake' },
  { id: 'deep',  name: 'Deep Channel',  x: 1085, blurb: 'cold dark water by the buoy' },
];

LW.SPECIES = [
  { id: 'minnow', name: 'Pale Minnow', spot: ['reeds', 'open'], hours: [5, 21], rarity: 1,
    kg: [0.05, 0.3], price: 4, fight: 0.25, surge: 0.2, bite: 2.2,
    body: '#c8d8ce', back: '#7fa08e', belly: '#eef4ec', fin: '#9db8a6', mark: 'stripe', note: 'barely a mouthful, but honest' },
  { id: 'perch', name: 'Amber Perch', spot: ['reeds', 'open'], hours: [6, 20], rarity: 1,
    kg: [0.2, 0.9], price: 9, fight: 0.45, surge: 0.35, bite: 1.7,
    body: '#e0a83e', back: '#a86f1e', belly: '#f6dd9e', fin: '#d97b2f', mark: 'bars', note: 'stripes like late sunlight' },
  { id: 'roach', name: 'Silver Roach', spot: ['open'], hours: [5, 22], rarity: 1,
    kg: [0.15, 0.7], price: 8, fight: 0.4, surge: 0.3, bite: 1.9,
    body: '#c3d2dc', back: '#6d8a9c', belly: '#f2f7f9', fin: '#c65b4a', mark: 'plain', note: 'flashes when it turns' },
  { id: 'bream', name: 'Copper Bream', spot: ['open', 'deep'], hours: [7, 19], rarity: 2,
    kg: [0.6, 2.4], price: 16, fight: 0.6, surge: 0.3, bite: 1.2,
    body: '#b98a52', back: '#7d5a30', belly: '#e8d3a8', fin: '#8a6a3e', mark: 'deep', note: 'broad as a dinner plate' },
  { id: 'trout', name: 'Ember Trout', spot: ['open', 'deep'], hours: [5, 10], rarity: 3, dawn: true,
    kg: [0.5, 2.8], price: 34, fight: 0.95, surge: 0.75, bite: 1.0,
    body: '#8fae9b', back: '#4d7263', belly: '#f0e6cf', fin: '#c96a3a', mark: 'spots', note: 'only rises while the mist lasts' },
  { id: 'pike', name: 'Reed Pike', spot: ['reeds', 'deep'], hours: [6, 21], rarity: 3,
    kg: [1.2, 6.5], price: 42, fight: 1.15, surge: 0.9, bite: 0.8,
    body: '#6f8f57', back: '#41592f', belly: '#dde3c2', fin: '#5c7a45', mark: 'long', note: 'a green torpedo with teeth' },
  { id: 'catfish', name: 'Mudwhisker', spot: ['deep'], hours: [18, 24], rarity: 3, dusk: true,
    kg: [1.5, 9.0], price: 48, fight: 1.25, surge: 0.55, bite: 0.9,
    body: '#5d6b74', back: '#39454d', belly: '#c9cfc4', fin: '#48555e', mark: 'whiskers', note: 'comes up when the lanterns light' },
  { id: 'koi', name: 'Lantern Koi', spot: ['reeds', 'open'], hours: [17, 23], rarity: 4, dusk: true,
    kg: [0.8, 3.6], price: 95, fight: 0.9, surge: 0.6, bite: 0.55,
    body: '#f2e7d5', back: '#e8dcc4', belly: '#fbf6ea', fin: '#e8843c', mark: 'patches', note: 'glows amber under the dock lamps' },
  { id: 'sturgeon', name: 'Old Channel Sturgeon', spot: ['deep'], hours: [5, 23], rarity: 5,
    kg: [6, 22], price: 180, fight: 1.7, surge: 0.8, bite: 0.4,
    body: '#7b8894', back: '#4a565f', belly: '#d8dde0', fin: '#5d6a73', mark: 'armour', note: 'older than the dock itself' },
  { id: 'moonfish', name: 'Moonmoth Fish', spot: ['open', 'deep'], hours: [19, 24], rarity: 5, dusk: true,
    kg: [0.4, 1.8], price: 160, fight: 1.05, surge: 1.0, bite: 0.45,
    body: '#b9c8e8', back: '#7286b8', belly: '#eef2fd', fin: '#93a8d8', mark: 'moon', note: 'wings like a moth, eyes like lamps' },
];

/* Which species can bite right now: right spot, right hours, bait leaning.
   Returns weighted list; heavier weight = likelier bite. */
LW.bitePool = function (spotId, hour, baitId, lantern) {
  var pool = [];
  for (var i = 0; i < LW.SPECIES.length; i++) {
    var s = LW.SPECIES[i];
    if (s.spot.indexOf(spotId) < 0) continue;
    var h = hour;
    var inHours = h >= s.hours[0] && h <= s.hours[1];
    if (!inHours) continue;
    var w = s.bite;
    if (s.dawn && h > 8.5) w *= 0.25;
    if (s.dusk && h < 18) w *= 0.2;
    if (s.dusk && lantern) w *= 2.4;
    if (baitId === 'glowworm' && s.dusk) w *= 2.6;
    if (baitId === 'glowworm' && !s.dusk) w *= 0.6;
    if (baitId === 'spoon' && (s.id === 'pike' || s.id === 'trout')) w *= 2.4;
    if (baitId === 'crumb' && s.rarity <= 2) w *= 2.0;
    if (baitId === 'crumb' && s.rarity >= 4) w *= 0.5;
    pool.push({ species: s, weight: w });
  }
  return pool;
};

LW.pickFromPool = function (pool, rnd) {
  var total = 0, i;
  for (i = 0; i < pool.length; i++) total += pool[i].weight;
  if (total <= 0) return null;
  var roll = rnd() * total;
  for (i = 0; i < pool.length; i++) {
    roll -= pool[i].weight;
    if (roll <= 0) return pool[i].species;
  }
  return pool[pool.length - 1].species;
};

/* A caught fish: size rolls toward the small end; price scales with size. */
LW.rollCatch = function (species, rnd) {
  var t = Math.pow(rnd(), 1.6);
  var kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  var big = t > 0.86;
  var value = Math.round(species.price * (0.55 + 1.5 * t) * (big ? 1.6 : 1));
  return {
    species: species, kg: Math.round(kg * 100) / 100,
    cm: Math.round(14 + Math.cbrt(kg) * 26), value: value, trophy: big,
  };
};
