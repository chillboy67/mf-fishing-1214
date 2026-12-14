'use strict';
/* Lanternwater boot: wire the canvas to the game, run the frame loop, and
   honour ?shot=N, which stages four fixed moments of a real day (sunset
   leap, the bite, the shop ledger, the market cart) so the entry's
   screenshots are honest renders of this code. */
window.LW = window.LW || {};

LW.seededRandom = function (seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

LW.speciesById = function (id) {
  return LW.SPECIES.find(function (s) { return s.id === id; });
};

LW.fakeCatch = function (id, kg, value, trophy) {
  var sp = LW.speciesById(id);
  return {
    species: sp, kg: kg, cm: Math.round(14 + Math.cbrt(kg) * 26),
    value: value, trophy: !!trophy,
  };
};

LW.stageShot = function (game, n) {
  game.shot = n;
  game.rnd = LW.seededRandom(20261214 + n * 7919);
  game.ambient = [];
  for (var i = 0; i < 7; i++) game.ambient.push(game.newAmbient(true));
  game.rings = [game.newRing(), game.newRing(), game.newRing()];
  game.banner = null;

  if (n === 1) {
    /* cover: sunset, a lantern koi leaping on a tight line */
    game.hour = 19.05;
    game.weather = 'calm';
    game.day = 3;
    game.coins = 386;
    game.gear = { rod: 1, line: 1, creel: 1, lantern: true };
    game.bait = 'glowworm';
    game.baitsOwned = { crumb: true, spoon: true, glowworm: true };
    game.creel = [
      LW.fakeCatch('perch', 0.62, 11), LW.fakeCatch('roach', 0.44, 9),
      LW.fakeCatch('bream', 1.7, 24), LW.fakeCatch('trout', 1.9, 52),
      LW.fakeCatch('pike', 3.4, 68), LW.fakeCatch('perch', 0.8, 14),
      LW.fakeCatch('koi', 2.2, 118),
    ];
    game.mode = 'reel';
    game.hooked = {
      species: LW.speciesById('koi'), dist: 9.5, startDist: 30,
      tension: 92, stamina: 60, phase: 'surge', phaseT: 99,
      x: 700, y: LW.WATER_Y + 40, jump: 0.42, jumpT: 99, wagPhase: 1.2,
    };
    game.splashAt(700, LW.WATER_Y + 6, 46, 1.35);
    game.splashAt(640, LW.WATER_Y + 8, 18, 0.8);
    game.say('A LANTERN KOI!', 'hold to reel — ease off when it surges', 99);
  } else if (n === 2) {
    /* morning: the bobber plunges, a pike shadow under it */
    game.hour = 7.3;
    game.weather = 'calm';
    game.day = 1;
    game.coins = 96;
    game.creel = [LW.fakeCatch('minnow', 0.18, 5), LW.fakeCatch('perch', 0.55, 10)];
    game.mode = 'wait';
    game.spotIdx = 0;
    game.bobber = { x: 468, y: LW.WATER_Y + 4, vx: 0, vy: 0, targetX: 468 };
    game.wait = {
      phase: 'bite', timer: 0, pool: [], spot: LW.SPOTS[0], inRing: true,
      nibbles: [], species: LW.speciesById('pike'), biteLeft: 99,
      shadowX: 512, shadowY: LW.WATER_Y + 52,
    };
    game.splashAt(468, LW.WATER_Y + 6, 30, 1.05);
    game.say('The bobber plunges!', 'a big shadow turns under it…', 99);
  } else if (n === 3) {
    /* dusk at the tackle shop: creel itemised, gear for sale */
    game.hour = 18.4;
    game.weather = 'breezy';
    game.day = 2;
    game.coins = 214;
    game.gear = { rod: 1, line: 0, creel: 0, lantern: false };
    game.baitsOwned = { crumb: true, spoon: true };
    game.bait = 'spoon';
    game.creel = [
      LW.fakeCatch('perch', 0.62, 11), LW.fakeCatch('roach', 0.44, 9),
      LW.fakeCatch('bream', 1.7, 24), LW.fakeCatch('trout', 2.4, 71, true),
      LW.fakeCatch('pike', 3.4, 68), LW.fakeCatch('minnow', 0.21, 5),
      LW.fakeCatch('perch', 0.8, 14),
    ];
    game.mode = 'shop';
  } else if (n === 4) {
    /* nightfall ledger: what the day was worth, and the species log */
    game.hour = 20.7;
    game.weather = 'calm';
    game.day = 3;
    game.coins = 642;
    game.gear = { rod: 1, line: 1, creel: 1, lantern: true };
    game.speciesLog = {
      minnow: { count: 14, bestKg: 0.27 }, perch: { count: 11, bestKg: 0.86 },
      roach: { count: 6, bestKg: 0.61 }, bream: { count: 5, bestKg: 2.1 },
      trout: { count: 3, bestKg: 2.4 }, pike: { count: 2, bestKg: 4.8 },
      koi: { count: 1, bestKg: 2.2 }, catfish: { count: 1, bestKg: 5.6 },
    };
    game.dayCatch = [
      LW.fakeCatch('perch', 0.62, 11), LW.fakeCatch('bream', 1.7, 24),
      LW.fakeCatch('trout', 2.4, 71, true), LW.fakeCatch('pike', 4.8, 96),
      LW.fakeCatch('koi', 2.2, 118), LW.fakeCatch('catfish', 5.6, 88),
      LW.fakeCatch('perch', 0.8, 14), LW.fakeCatch('roach', 0.5, 10),
    ];
    game.summary = {
      day: 3, catches: game.dayCatch.slice(), sold: 202,
      best: game.dayCatch[4],
      totalValue: game.dayCatch.reduce(function (s, c) { return s + c.value; }, 0),
    };
    game.mode = 'summary';
  }
};

LW.boot = function () {
  var canvas = document.getElementById('lake');
  if (!canvas || !canvas.getContext) {
    document.body.className = 'no-canvas';
    return;
  }
  var game = new LW.Game(canvas);
  window.lanternwater = game;
  var params = new URLSearchParams(window.location.search);
  var shot = parseInt(params.get('shot') || '0', 10);
  if (shot >= 1 && shot <= 4) LW.stageShot(game, shot);

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw();
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', LW.boot);
} else {
  LW.boot();
}
