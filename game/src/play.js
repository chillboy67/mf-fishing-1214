'use strict';
/* Lanternwater play: the day loop and every state of the cast.
   Aim at a spot, charge the cast, watch the bobber, strike on the plunge,
   then read the fish — hold to reel, ease off when it surges — land it in
   the creel, sell at the tackle shop, upgrade the gear, and close the day
   with the market cart. Keyboard and mouse both drive everything. */
window.LW = window.LW || {};

LW.SHOP_ITEMS = [
  { id: 'rod1', name: 'Split-Cane Rod', price: 120, desc: 'faster reel, surer strike', kind: 'rod', tier: 1 },
  { id: 'rod2', name: 'Carbon Rod', price: 340, desc: 'fastest reel of all', kind: 'rod', tier: 2 },
  { id: 'line1', name: 'Braided Line', price: 90, desc: 'holds far more tension', kind: 'line', tier: 1 },
  { id: 'line2', name: 'Silk-Steel Line', price: 260, desc: 'nearly unbreakable', kind: 'line', tier: 2 },
  { id: 'creel1', name: 'Big Creel', price: 80, desc: 'carry 14 fish', kind: 'creel', tier: 1 },
  { id: 'creel2', name: 'Market Hamper', price: 210, desc: 'carry 22 fish', kind: 'creel', tier: 2 },
  { id: 'lantern', name: 'Dock Lantern', price: 150, desc: 'dusk fish gather to it', kind: 'lantern', tier: 1 },
  { id: 'spoon', name: 'Spoon Lure', price: 60, desc: 'pike & trout love it', kind: 'bait', bait: 'spoon' },
  { id: 'glowworm', name: 'Glowworm Jar', price: 45, desc: 'for catfish, koi, moonmoth', kind: 'bait', bait: 'glowworm' },
];

LW.BAITS = [
  { id: 'crumb', name: 'Bread Crumb', hint: 'small fish love it' },
  { id: 'spoon', name: 'Spoon Lure', hint: 'for pike and trout' },
  { id: 'glowworm', name: 'Glowworm', hint: 'for dusk fish' },
];

LW.Game = function (canvas) {
  this.canvas = canvas;
  this.ctx = canvas.getContext('2d');
  this.sound = new LW.Sound();
  this.rnd = Math.random;
  this.t = 0;
  this.day = 1;
  this.hour = 6.4;
  this.weather = 'calm';
  this.coins = 60;
  this.creel = [];
  this.dayCatch = [];
  this.speciesLog = {};
  this.gear = { rod: 0, line: 0, creel: 0, lantern: false };
  this.baitsOwned = { crumb: true };
  this.bait = 'crumb';
  this.mode = 'title';
  this.spotIdx = 1;
  this.power = 0;
  this.powerDir = 1;
  this.castAnim = 0;
  this.bobber = { x: 0, y: 0, vx: 0, vy: 0, targetX: 0 };
  this.wait = null;
  this.hooked = null;
  this.catchCard = null;
  this.banner = null;
  this.particles = [];
  this.ripples = [];
  this.floaters = [];
  this.rings = [];
  this.ambient = [];
  this.buttons = [];
  this.held = false;
  this.paused = false;
  this.shot = 0;
  this.gullTimer = 9;
  this.summary = null;
  for (var i = 0; i < 7; i++) this.ambient.push(this.newAmbient(true));
  for (var r = 0; r < 3; r++) this.rings.push(this.newRing());
  this.bindInput();
};

LW.Game.prototype.newAmbient = function (anywhere) {
  var dir = this.rnd() < 0.5 ? 1 : -1;
  return {
    species: LW.SPECIES[Math.floor(this.rnd() * 6)],
    x: anywhere ? 380 + this.rnd() * 860 : (dir > 0 ? 340 : 1300),
    y: LW.WATER_Y + 46 + this.rnd() * 170,
    len: 46 + this.rnd() * 70,
    dir: dir,
    speed: 14 + this.rnd() * 26,
    phase: this.rnd() * 6.28,
  };
};

LW.Game.prototype.newRing = function () {
  return { x: 400 + this.rnd() * 780, drift: (this.rnd() - 0.5) * 7, phase: this.rnd() * 6.28 };
};

LW.Game.prototype.creelCap = function () { return [8, 14, 22][this.gear.creel]; };
LW.Game.prototype.creelValue = function () {
  return this.creel.reduce(function (sum, c) { return sum + c.value; }, 0);
};
LW.Game.prototype.tensionCap = function () { return [100, 135, 175][this.gear.line]; };
LW.Game.prototype.reelSpeed = function () { return [3.1, 4.0, 5.1][this.gear.rod]; };
LW.Game.prototype.strikeWindow = function () { return [0.85, 1.05, 1.3][this.gear.rod]; };

LW.Game.prototype.say = function (text, sub, seconds) {
  this.banner = { text: text, sub: sub || '', until: this.t + (seconds || 2.6) };
};

LW.Game.prototype.splashAt = function (x, y, count, power) {
  for (var i = 0; i < count; i++) {
    var a = -Math.PI / 2 + (this.rnd() - 0.5) * 1.5;
    var sp = (60 + this.rnd() * 190) * (power || 1);
    this.particles.push({
      x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 0.45 + this.rnd() * 0.5, age: 0, r: 1.6 + this.rnd() * 3.2,
    });
  }
  this.ripples.push({ x: x, y: y + 3, r: 6, age: 0, life: 1.5 });
  this.ripples.push({ x: x, y: y + 3, r: 2, age: -0.22, life: 1.5 });
};

/* ---------------- input ---------------- */

LW.Game.prototype.bindInput = function () {
  var self = this;
  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    self.sound.wake();
    self.key(e.code, true);
  });
  window.addEventListener('keyup', function (e) { self.key(e.code, false); });
  this.canvas.addEventListener('pointerdown', function (e) {
    self.sound.wake();
    var p = self.pointerPos(e);
    if (self.clickButton(p.x, p.y)) return;
    self.held = true;
    self.press();
  });
  window.addEventListener('pointerup', function () {
    if (self.held) { self.held = false; self.release(); }
  });
  this.canvas.addEventListener('pointermove', function (e) {
    var p = self.pointerPos(e);
    self.mouseX = p.x; self.mouseY = p.y;
  });
};

LW.Game.prototype.pointerPos = function (e) {
  var rect = this.canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * LW.W / rect.width,
    y: (e.clientY - rect.top) * LW.H / rect.height,
  };
};

LW.Game.prototype.clickButton = function (x, y) {
  for (var i = 0; i < this.buttons.length; i++) {
    var b = this.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.action();
      return true;
    }
  }
  return false;
};

LW.Game.prototype.key = function (code, down) {
  if (code === 'KeyM' && down) { this.sound.setMuted(!this.sound.muted); return; }
  if (code === 'KeyP' && down && this.mode !== 'title') { this.paused = !this.paused; return; }
  if (this.paused) return;
  if (down && (code === 'ArrowLeft' || code === 'KeyA')) this.moveSpot(-1);
  if (down && (code === 'ArrowRight' || code === 'KeyD')) this.moveSpot(1);
  if (down && code === 'KeyQ') this.cycleBait();
  if (down && (code === 'KeyB' || code === 'Tab')) this.toggleShop();
  if (down && code === 'KeyS' && this.mode === 'shop') this.sellCreel();
  if (down && this.mode === 'shop' && code.indexOf('Digit') === 0) {
    var idx = parseInt(code.slice(5), 10) - 1;
    if (LW.SHOP_ITEMS[idx]) this.buy(LW.SHOP_ITEMS[idx]);
  }
  if (code === 'Space' || code === 'Enter') {
    if (down) { this.held = true; this.press(); }
    else if (this.held) { this.held = false; this.release(); }
  }
};

LW.Game.prototype.moveSpot = function (dir) {
  if (this.mode !== 'aim') return;
  this.spotIdx = Math.max(0, Math.min(LW.SPOTS.length - 1, this.spotIdx + dir));
  this.sound.nibble();
};

LW.Game.prototype.cycleBait = function () {
  if (this.mode !== 'aim' && this.mode !== 'shop') return;
  var owned = LW.BAITS.filter(function (b) { return this.baitsOwned[b.id]; }, this);
  var i = owned.findIndex(function (b) { return b.id === this.bait; }, this);
  this.bait = owned[(i + 1) % owned.length].id;
  this.say('Bait: ' + this.baitName(), this.baitHint(), 1.6);
};

LW.Game.prototype.baitName = function () {
  var b = LW.BAITS.find(function (x) { return x.id === this.bait; }, this);
  return b ? b.name : this.bait;
};
LW.Game.prototype.baitHint = function () {
  var b = LW.BAITS.find(function (x) { return x.id === this.bait; }, this);
  return b ? b.hint : '';
};

LW.Game.prototype.toggleShop = function () {
  if (this.mode === 'aim') this.mode = 'shop';
  else if (this.mode === 'shop') this.mode = 'aim';
};

/* The one-button heart of the game: what a press means depends on state. */
LW.Game.prototype.press = function () {
  if (this.paused) return;
  if (this.mode === 'title') { this.mode = 'aim'; this.say('Day ' + this.day + ' on Lanternwater', 'pick a spot, hold SPACE to charge your cast', 3.2); return; }
  if (this.mode === 'summary') { this.nextDay(); return; }
  if (this.mode === 'catch') { this.mode = 'aim'; this.catchCard = null; return; }
  if (this.mode === 'aim') {
    if (this.creel.length >= this.creelCap()) {
      this.say('Creel is full!', 'press B to open the shop and sell your catch', 2.6);
      return;
    }
    this.mode = 'charge';
    this.power = 0;
    this.powerDir = 1;
    return;
  }
  if (this.mode === 'wait') {
    if (this.wait && this.wait.phase === 'bite') this.strike();
    else this.reelInEmpty('Too soon — the bobber comes back empty');
    return;
  }
  /* reel: holding is read directly from this.held */
};

LW.Game.prototype.release = function () {
  if (this.mode === 'charge') this.cast();
};

/* ---------------- the cast ---------------- */

LW.Game.prototype.cast = function () {
  var spot = LW.SPOTS[this.spotIdx];
  var spread = 150;
  var targetX = spot.x + (this.power - 0.55) * spread * 2 + (this.rnd() - 0.5) * 26;
  targetX = Math.max(370, Math.min(1225, targetX));
  this.bobber = { x: LW.ROD_HAND.x + 90, y: 300, vx: 0, vy: 0, targetX: targetX, fromX: LW.ROD_HAND.x + 90, fromY: 300, flight: 0 };
  this.mode = 'cast';
  this.castAnim = 0.0001;
  this.sound.castWhoosh();
};

LW.Game.prototype.landBobber = function () {
  var x = this.bobber.targetX;
  this.bobber.x = x;
  this.bobber.y = LW.WATER_Y + 4;
  this.splashAt(x, LW.WATER_Y + 4, 16, 0.7);
  this.sound.plip();
  var inRing = this.rings.some(function (r) { return Math.abs(r.x - x) < 52; });
  var spot = this.spotForX(x);
  this.spotIdx = LW.SPOTS.indexOf(spot);
  var pool = LW.bitePool(spot.id, this.hour, this.bait, this.gear.lantern);
  var rate = pool.reduce(function (s, p) { return s + p.weight; }, 0);
  var waitSec = 15 / Math.max(0.7, rate);
  if (inRing) waitSec *= 0.45;
  if (this.weather === 'rain') waitSec *= 0.75;
  if (this.weather === 'breezy') waitSec *= 1.15;
  waitSec = Math.max(2.2, Math.min(13, waitSec * (0.7 + this.rnd() * 0.7)));
  this.wait = {
    phase: 'waiting', timer: waitSec, pool: pool, spot: spot, inRing: inRing,
    nibbles: [waitSec * 0.45, waitSec * 0.75], species: null, biteLeft: 0,
    shadowX: x + (this.rnd() < 0.5 ? -190 : 190), shadowY: LW.WATER_Y + 52,
  };
  this.mode = 'wait';
  if (inRing) this.say('Right in a feeding ring!', 'something down there is hungry', 2.2);
};

LW.Game.prototype.spotForX = function (x) {
  if (x < 600) return LW.SPOTS[0];
  if (x < 935) return LW.SPOTS[1];
  return LW.SPOTS[2];
};

LW.Game.prototype.reelInEmpty = function (msg) {
  this.mode = 'aim';
  this.wait = null;
  this.say(msg, 'hold SPACE to cast again', 2.2);
};

LW.Game.prototype.strike = function () {
  var species = this.wait.species;
  this.sound.strike();
  this.splashAt(this.bobber.x, LW.WATER_Y + 4, 26, 1);
  var dist = 12 + (this.bobber.x - 370) / 855 * 26;
  this.hooked = {
    species: species, dist: dist, startDist: dist, tension: 34,
    stamina: 55 + species.fight * 55, phase: 'run', phaseT: 0.9 + this.rnd() * 0.8,
    x: this.bobber.x, y: LW.WATER_Y + 40, jump: 0, jumpT: 2 + this.rnd() * 3,
    wagPhase: this.rnd() * 6.28,
  };
  this.wait = null;
  this.mode = 'reel';
  this.say('Hooked!', 'hold to reel — ease off when it surges', 2.0);
};

/* ---------------- shop & day ---------------- */

LW.Game.prototype.owns = function (item) {
  if (item.kind === 'bait') return !!this.baitsOwned[item.bait];
  if (item.kind === 'lantern') return this.gear.lantern;
  return this.gear[item.kind] >= item.tier;
};

LW.Game.prototype.buy = function (item) {
  if (this.owns(item)) return;
  if (item.kind !== 'bait' && item.kind !== 'lantern' && this.gear[item.kind] !== item.tier - 1) {
    this.say('Buy the earlier ' + item.kind + ' first', '', 1.8);
    return;
  }
  if (this.coins < item.price) {
    this.say('Not enough coins', 'sell your catch first — it is worth ' + this.creelValue() + 'c', 2.0);
    return;
  }
  this.coins -= item.price;
  if (item.kind === 'bait') { this.baitsOwned[item.bait] = true; this.bait = item.bait; }
  else if (item.kind === 'lantern') this.gear.lantern = true;
  else this.gear[item.kind] = item.tier;
  this.sound.coin();
  this.say(item.name + ' is yours', item.desc, 2.2);
};

LW.Game.prototype.sellCreel = function () {
  if (!this.creel.length) { this.say('The creel is empty', 'catch something first', 1.8); return; }
  var value = this.creelValue();
  var count = this.creel.length;
  this.coins += value;
  this.creel = [];
  this.sound.coin();
  this.say('Sold ' + count + ' fish for ' + value + ' coins', 'the tackle shop thanks you', 2.4);
};

LW.Game.prototype.endDay = function () {
  var sold = this.creelValue();
  this.coins += sold;
  var best = null;
  this.dayCatch.forEach(function (c) { if (!best || c.value > best.value) best = c; });
  this.summary = {
    day: this.day, catches: this.dayCatch.slice(), sold: sold, best: best,
    totalValue: this.dayCatch.reduce(function (s, c) { return s + c.value; }, 0),
  };
  this.creel = [];
  this.mode = 'summary';
  this.wait = null;
  this.hooked = null;
  this.sound.bell();
};

LW.Game.prototype.nextDay = function () {
  this.day++;
  this.hour = 6.4;
  this.dayCatch = [];
  this.summary = null;
  var roll = this.rnd();
  this.weather = roll < 0.55 ? 'calm' : (roll < 0.8 ? 'breezy' : 'rain');
  this.mode = 'aim';
  this.say('Day ' + this.day + ' — ' + this.weather + ' skies',
    this.weather === 'rain' ? 'rain stirs the fish up' :
    this.weather === 'breezy' ? 'wind pushes the bobber; cast upwind' :
    'dawn trout rise in the mist', 3.2);
};

/* ---------------- update ---------------- */

LW.Game.prototype.update = function (dt) {
  if (this.paused) return;
  /* staged screenshot moments run in slow motion so the leap hangs */
  if (this.shot) dt *= 0.22;
  this.t += dt;
  var clockRuns = ['aim', 'charge', 'cast', 'wait', 'reel', 'catch'].indexOf(this.mode) >= 0;
  if (clockRuns && !this.shot) {
    this.hour += dt / 55;
    if (this.hour >= 21.5) { this.endDay(); return; }
  }
  if (this.banner && this.t > this.banner.until) this.banner = null;

  for (var i = 0; i < this.ambient.length; i++) {
    var a = this.ambient[i];
    a.x += a.dir * a.speed * dt;
    if (a.x < 320 || a.x > 1330) this.ambient[i] = this.newAmbient(false);
  }
  this.rings.forEach(function (r) {
    r.x += r.drift * dt;
    if (r.x < 390 || r.x > 1210) r.drift *= -1;
  });
  this.particles = this.particles.filter(function (p) {
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
    return p.age < p.life;
  });
  this.ripples = this.ripples.filter(function (r) {
    r.age += dt;
    if (r.age > 0) r.r += 46 * dt;
    return r.age < r.life;
  });
  this.floaters = this.floaters.filter(function (f) {
    f.age += dt; f.y -= 34 * dt;
    return f.age < 1.8;
  });

  this.gullTimer -= dt;
  if (this.gullTimer < 0) {
    this.gullTimer = 14 + this.rnd() * 22;
    if (this.hour < 19 && this.weather !== 'rain') this.sound.gull();
  }

  if (this.shot) return;
  if (this.mode === 'charge') {
    this.power += this.powerDir * dt * 0.85;
    if (this.power > 1) { this.power = 1; this.powerDir = -1; }
    if (this.power < 0) { this.power = 0; this.powerDir = 1; }
  }
  if (this.mode === 'cast') {
    this.castAnim += dt * 2.4;
    var b = this.bobber;
    b.flight += dt / 0.85;
    var ft = Math.min(1, b.flight);
    b.x = b.fromX + (b.targetX - b.fromX) * ft;
    b.y = b.fromY + (LW.WATER_Y + 4 - b.fromY) * ft - Math.sin(ft * Math.PI) * 150;
    if (b.flight >= 1) { this.castAnim = 0; this.landBobber(); }
  }
  if (this.mode === 'wait') this.updateWait(dt);
  if (this.mode === 'reel') this.updateReel(dt);
};

LW.Game.prototype.updateWait = function (dt) {
  var w = this.wait;
  if (!w) return;
  if (this.weather === 'breezy') this.bobber.x += dt * 7;
  /* the interested shadow circles in */
  var targetX = this.bobber.x + Math.sin(this.t * 0.9) * 46;
  w.shadowX += (targetX - w.shadowX) * Math.min(1, dt * 0.55);
  w.shadowY = LW.WATER_Y + 44 + Math.sin(this.t * 1.7) * 9;

  if (w.phase === 'waiting') {
    w.timer -= dt;
    if (w.nibbles.length && w.timer < w.nibbles[0]) {
      w.nibbles.shift();
      this.sound.nibble();
      this.ripples.push({ x: this.bobber.x, y: LW.WATER_Y + 7, r: 4, age: 0, life: 1.1 });
      this.floaters.push({ x: this.bobber.x, y: LW.WATER_Y - 44, text: '…', age: 0, color: '#eaf4f2' });
    }
    if (w.timer <= 0) {
      w.species = LW.pickFromPool(w.pool, this.rnd) || LW.SPECIES[0];
      w.phase = 'bite';
      w.biteLeft = this.strikeWindow();
      this.sound.biteAlarm();
      this.splashAt(this.bobber.x, LW.WATER_Y + 4, 20, 0.9);
    }
  } else if (w.phase === 'bite') {
    w.biteLeft -= dt;
    if (w.biteLeft <= 0) {
      /* missed: the fish spits the hook and sulks off; wait again, shorter */
      this.say('It got away…', 'strike the instant the bobber plunges', 2.2);
      w.phase = 'waiting';
      w.timer = 3 + this.rnd() * 5;
      w.nibbles = [w.timer * 0.55];
      w.shadowX = this.bobber.x + (this.rnd() < 0.5 ? -220 : 220);
    }
  }
};

LW.Game.prototype.updateReel = function (dt) {
  var h = this.hooked;
  if (!h) return;
  var sp = h.species;
  h.phaseT -= dt;
  if (h.phaseT <= 0) {
    if (h.phase === 'run') { h.phase = 'surge'; h.phaseT = 0.75 + this.rnd() * 0.65; this.sound.dragScream(); }
    else if (h.phase === 'surge') { h.phase = 'tired'; h.phaseT = 1.1 + this.rnd() * 0.9; }
    else { h.phase = 'run'; h.phaseT = 0.9 + this.rnd() * 1.1; }
  }
  var surging = h.phase === 'surge';
  var tired = h.phase === 'tired';
  var cap = this.tensionCap();

  if (this.held) {
    var gain = (tired ? 1.25 : 1) * this.reelSpeed() * (1 - h.tension / (cap * 1.7));
    h.dist -= gain * dt;
    h.tension += (13 + sp.fight * 15) * (surging ? 2.5 : 1) * dt;
    h.stamina -= dt * (tired ? 9 : 4.5);
    if (Math.random() < dt * 9) this.sound.reelTick();
  } else {
    h.tension -= 30 * dt;
    if (surging) h.dist += sp.surge * 4.6 * dt;
    else if (!tired) h.dist += sp.surge * 1.1 * dt;
    h.stamina += dt * 1.6;
  }
  if (surging && Math.random() < dt * 7) {
    this.splashAt(h.x, LW.WATER_Y + 6, 7, 0.8);
    this.sound.splash(false);
  }
  h.tension = Math.max(0, h.tension);
  h.dist = Math.min(h.startDist + 6, h.dist);

  /* the fish's place in the water follows its distance from the dock */
  var frac = Math.max(0, Math.min(1, h.dist / 40));
  h.x = 360 + frac * 820 + Math.sin(this.t * 2.6 + h.wagPhase) * 22;
  h.y = LW.WATER_Y + 34 + frac * 60 + Math.sin(this.t * 3.1) * 8;

  /* jumps when close: a flash of the fish and a tension warning */
  h.jumpT -= dt;
  if (h.jumpT <= 0 && h.dist < 17 && h.jump <= 0) {
    h.jump = 0.85;
    h.jumpT = 2.6 + this.rnd() * 3.4;
    this.splashAt(h.x, LW.WATER_Y + 4, 22, 1.1);
    this.sound.splash(true);
  }
  if (h.jump > 0) h.jump -= dt;

  if (h.tension >= cap) {
    this.sound.snap();
    this.splashAt(h.x, LW.WATER_Y + 4, 30, 1.2);
    this.say('The line snapped!', 'ease off while it surges — or buy stronger line (B)', 2.8);
    this.hooked = null;
    this.mode = 'aim';
    return;
  }
  if (h.dist <= 1.6 || h.stamina <= -30) this.landFish();
};

LW.Game.prototype.landFish = function () {
  var h = this.hooked;
  var caught = LW.rollCatch(h.species, this.rnd);
  this.hooked = null;
  this.splashAt(360, LW.WATER_Y + 6, 34, 1.25);
  this.sound.splash(true);
  this.sound.catchJingle(caught.species.rarity >= 4 || caught.trophy);
  var log = this.speciesLog[caught.species.id] || { count: 0, bestKg: 0 };
  caught.isNew = log.count === 0;
  log.count++;
  log.bestKg = Math.max(log.bestKg, caught.kg);
  this.speciesLog[caught.species.id] = log;
  this.dayCatch.push(caught);
  if (this.creel.length < this.creelCap()) this.creel.push(caught);
  else caught.released = true;
  this.catchCard = caught;
  this.mode = 'catch';
};
