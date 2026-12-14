'use strict';
/* Drawing a frame of Lanternwater: the lake from scene.js, then the line,
   bobber and hooked fish, then the interface — HUD, banner, title, tackle
   shop, catch card and the day's ledger. Buttons are registered while
   drawing so mouse clicks land where the eye sees them. */
window.LW = window.LW || {};

LW.roundRect = function (ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

LW.panel = function (ctx, x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(10,32,44,' + (alpha === undefined ? 0.82 : alpha) + ')';
  LW.roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
};

LW.Game.prototype.rodTip = function () {
  var hand = LW.ROD_HAND;
  if (this.mode === 'charge') {
    return { x: hand.x + 150 - this.power * 130, y: hand.y - 190 + this.power * 60 };
  }
  if (this.mode === 'cast') {
    var s = Math.sin(Math.min(1, this.castAnim) * Math.PI);
    return { x: hand.x + 60 + s * 190, y: hand.y - 200 + s * 130 };
  }
  if (this.mode === 'reel' && this.hooked) {
    var bend = this.hooked.tension / this.tensionCap();
    return { x: hand.x + 205 - bend * 26, y: hand.y - 168 + bend * 118 };
  }
  if (this.mode === 'wait') {
    return { x: hand.x + 198, y: hand.y - 172 + Math.sin(this.t * 1.4) * 3 };
  }
  return { x: hand.x + 192, y: hand.y - 178 + Math.sin(this.t * 1.1) * 4 };
};

LW.Game.prototype.draw = function () {
  var ctx = this.ctx;
  this.buttons = [];
  var st = {
    t: this.t, hour: this.hour, weather: this.weather,
    pal: LW.palette(this.hour), ambient: this.ambient,
    creelCount: this.creel.length, lantern: this.gear.lantern,
    casting: this.mode === 'cast', castAnim: Math.min(1, this.castAnim),
  };
  this.st = st;

  LW.drawSky(ctx, st);
  LW.drawWater(ctx, st);
  this.drawFeedRings(ctx);
  this.drawRipples(ctx);
  LW.drawReeds(ctx, st, 372, 9, 96);
  LW.drawReeds(ctx, st, 1186, 7, 74);
  LW.drawBuoy(ctx, st);
  this.drawLineAndBobber(ctx);
  LW.drawDock(ctx, st);
  var bend = (this.mode === 'reel' && this.hooked) ? this.hooked.tension / this.tensionCap() : 0;
  LW.drawAngler(ctx, st, this.rodTip(), bend);
  this.drawParticles(ctx);
  if (this.weather === 'rain') LW.drawRain(ctx, st);
  LW.drawFireflies(ctx, st);

  if (this.mode !== 'title') this.drawHud(ctx);
  if (this.banner && this.mode !== 'title') this.drawBanner(ctx);
  if (this.mode === 'aim' || this.mode === 'charge') this.drawAim(ctx);
  if (this.mode === 'wait') this.drawWait(ctx);
  if (this.mode === 'reel') this.drawReel(ctx);
  if (this.mode === 'catch' && this.catchCard) this.drawCatchCard(ctx);
  if (this.mode === 'shop') this.drawShop(ctx);
  if (this.mode === 'summary' && this.summary) this.drawSummary(ctx);
  if (this.mode === 'title') this.drawTitle(ctx);
  if (this.paused) this.drawPaused(ctx);
  this.drawFloaters(ctx);
};

LW.Game.prototype.drawFeedRings = function (ctx) {
  if (this.mode !== 'aim' && this.mode !== 'charge' && this.mode !== 'cast') return;
  for (var i = 0; i < this.rings.length; i++) {
    var r = this.rings[i];
    var pulse = 0.5 + 0.5 * Math.sin(this.t * 2.6 + r.phase);
    ctx.strokeStyle = 'rgba(255,224,150,' + (0.35 + 0.4 * pulse) + ')';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(r.x, LW.WATER_Y + 10, 40 + pulse * 9, 9 + pulse * 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,150,' + (0.16 + 0.2 * pulse) + ')';
    ctx.beginPath();
    ctx.ellipse(r.x, LW.WATER_Y + 10, 24 + pulse * 6, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    /* rising bubbles where fish are feeding */
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (var b = 0; b < 3; b++) {
      var by = LW.WATER_Y + 26 - ((this.t * 22 + b * 13 + r.phase * 9) % 24);
      ctx.beginPath();
      ctx.arc(r.x - 14 + b * 14, by, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

LW.Game.prototype.drawRipples = function (ctx) {
  for (var i = 0; i < this.ripples.length; i++) {
    var r = this.ripples[i];
    if (r.age < 0) continue;
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, 0.55 * (1 - r.age / r.life)) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
};

LW.Game.prototype.drawLineAndBobber = function (ctx) {
  var tip = this.rodTip();
  var target = null, taut = 0;
  if (this.mode === 'cast' || this.mode === 'wait') target = { x: this.bobber.x, y: this.bobber.y };
  if (this.mode === 'reel' && this.hooked) {
    target = this.hookedFishPos();
    taut = this.hooked.tension / this.tensionCap();
    this.drawHookedFish(ctx);
  }
  if (!target) return;
  var sag = (1 - taut) * Math.min(46, Math.abs(target.x - tip.x) * 0.08);
  ctx.strokeStyle = 'rgba(240,248,250,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();

  if (this.mode === 'cast' || this.mode === 'wait') this.drawBobber(ctx);
};

LW.Game.prototype.drawBobber = function (ctx) {
  var b = this.bobber;
  var dip = 0;
  if (this.mode === 'wait' && this.wait) {
    if (this.wait.phase === 'bite') dip = 15;
    else dip = Math.sin(this.t * 2.2) * 2.5;
  }
  var y = b.y + dip;
  /* the circling shadow of the interested fish */
  if (this.mode === 'wait' && this.wait) {
    var w = this.wait;
    var species = w.species || LW.SPECIES[1];
    LW.drawFish(ctx, species, w.shadowX, w.shadowY, 92, {
      flip: w.shadowX > b.x, wag: Math.sin(this.t * 7), silhouette: true, alpha: 0.75,
    });
  }
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.arc(b.x, y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(b.x, y, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(b.x - 1.6, y - 20, 3.2, 12);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(b.x, y - 21, 3.4, 0, Math.PI * 2);
  ctx.fill();
  if (this.mode === 'wait' && this.wait && this.wait.phase === 'bite') {
    var pop = 1 + Math.sin(this.t * 18) * 0.12;
    ctx.save();
    ctx.translate(b.x, y - 74);
    ctx.scale(pop, pop);
    ctx.font = '900 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#8a2f1d';
    ctx.strokeText('!', 0, 22);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('!', 0, 22);
    ctx.restore();
  }
};

/* Where the hooked fish is on screen, leaping or not — line and fish agree. */
LW.Game.prototype.hookedFishPos = function () {
  var h = this.hooked;
  if (h.jump > 0) {
    var jt = 1 - h.jump / 0.85;
    return { x: h.x, y: LW.WATER_Y - Math.sin(jt * Math.PI) * 118 };
  }
  return { x: h.x, y: h.y };
};

LW.Game.prototype.drawHookedFish = function (ctx) {
  var h = this.hooked;
  var len = 86 + Math.cbrt(h.species.kg[1]) * 34;
  if (h.jump > 0) {
    /* mid-leap: the whole fish clear of the water, arcing */
    var jt = 1 - h.jump / 0.85;
    var jy = this.hookedFishPos().y;
    LW.drawFish(ctx, h.species, h.x, jy, len, {
      flip: true, wag: Math.sin(this.t * 16), tilt: (jt - 0.5) * 1.5,
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(h.x, LW.WATER_Y + 8, 52, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    LW.drawFish(ctx, h.species, h.x, h.y, len, {
      flip: true, wag: Math.sin(this.t * (h.phase === 'surge' ? 13 : 8) + h.wagPhase),
      alpha: 0.92,
    });
    if (h.phase === 'surge') {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (var i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(h.x - 40 + i * 20, LW.WATER_Y + 6 + Math.sin(this.t * 14 + i * 2) * 3, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
};

LW.Game.prototype.drawParticles = function (ctx) {
  ctx.fillStyle = 'rgba(235,248,252,0.9)';
  for (var i = 0; i < this.particles.length; i++) {
    var p = this.particles[i];
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

LW.Game.prototype.drawFloaters = function (ctx) {
  ctx.font = '700 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (var i = 0; i < this.floaters.length; i++) {
    var f = this.floaters[i];
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.8);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
};

/* ---------------- interface ---------------- */

LW.Game.prototype.clockText = function () {
  var hh = Math.floor(this.hour);
  var mm = Math.floor((this.hour - hh) * 60);
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
};

LW.Game.prototype.drawHud = function (ctx) {
  LW.panel(ctx, 16, 14, 1248, 58, 0.9);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe2aa';
  ctx.font = '800 25px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('LANTERNWATER', 36, 52);
  ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf4f2';
  var weatherName = { calm: 'Calm', breezy: 'Breezy', rain: 'Rain' }[this.weather];
  ctx.fillText('Day ' + this.day + '   ' + this.clockText() + '   ' + weatherName, 300, 51);

  /* sun-arc clock */
  var arcX = 640, arcY = 56;
  ctx.strokeStyle = 'rgba(255,226,170,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(arcX, arcY, 34, Math.PI, Math.PI * 2);
  ctx.stroke();
  var dayFrac = Math.max(0, Math.min(1, (this.hour - 6) / 15.5));
  var ang = Math.PI + dayFrac * Math.PI;
  ctx.fillStyle = this.hour > 19.6 ? '#dfe6f5' : '#ffd166';
  ctx.beginPath();
  ctx.arc(arcX + Math.cos(ang) * 34, arcY + Math.sin(ang) * 34, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.font = '700 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(this.coins + ' coins', 1244, 40);
  ctx.font = '600 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('creel ' + this.creel.length + '/' + this.creelCap() + ' fish · worth ' + this.creelValue() + 'c', 1244, 64);
  ctx.textAlign = 'left';
};

LW.Game.prototype.drawBanner = function (ctx) {
  var b = this.banner;
  ctx.textAlign = 'center';
  ctx.font = '800 34px "Trebuchet MS", Verdana, sans-serif';
  var w = Math.max(ctx.measureText(b.text).width, b.sub ? ctx.measureText(b.sub).width * 0.62 : 0) + 64;
  LW.panel(ctx, 640 - w / 2, 86, w, b.sub ? 84 : 58, 0.92);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(b.text, 640, 126);
  if (b.sub) {
    ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#bfe3d8';
    ctx.fillText(b.sub, 640, 156);
  }
  ctx.textAlign = 'left';
};

LW.Game.prototype.hintBar = function (ctx, text) {
  ctx.font = '600 19px "Trebuchet MS", Verdana, sans-serif';
  var w = ctx.measureText(text).width + 48;
  LW.panel(ctx, 640 - w / 2, 664, w, 42, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf4f2';
  ctx.fillText(text, 640, 692);
  ctx.textAlign = 'left';
};

LW.Game.prototype.drawAim = function (ctx) {
  var spot = LW.SPOTS[this.spotIdx];
  /* spot marker + name over the water */
  var mx = spot.x;
  ctx.strokeStyle = 'rgba(255,209,102,0.9)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.ellipse(mx, LW.WATER_Y + 12, 92, 17, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.font = '800 23px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(8,28,40,0.75)';
  ctx.strokeText(spot.name, mx, LW.WATER_Y - 34);
  ctx.fillStyle = '#ffe2aa';
  ctx.fillText(spot.name, mx, LW.WATER_Y - 34);
  ctx.font = '600 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.strokeText(spot.blurb, mx, LW.WATER_Y - 12);
  ctx.fillStyle = '#d8efe8';
  ctx.fillText(spot.blurb, mx, LW.WATER_Y - 12);
  /* arrows to neighbouring spots */
  ctx.fillStyle = 'rgba(255,226,170,0.9)';
  ctx.font = '800 30px "Trebuchet MS", Verdana, sans-serif';
  if (this.spotIdx > 0) ctx.fillText('◀', mx - 122, LW.WATER_Y + 4);
  if (this.spotIdx < LW.SPOTS.length - 1) ctx.fillText('▶', mx + 122, LW.WATER_Y + 4);
  ctx.textAlign = 'left';

  if (this.mode === 'charge') {
    var bw = 420, bx = 640 - bw / 2, by = 596;
    LW.panel(ctx, bx - 16, by - 40, bw + 32, 84, 0.8);
    ctx.textAlign = 'center';
    ctx.font = '800 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffe2aa';
    ctx.fillText('CAST POWER — release to throw', 640, by - 12);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    LW.roundRect(ctx, bx, by, bw, 22, 11);
    ctx.fill();
    var grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#7fd4a8');
    grad.addColorStop(0.6, '#ffd166');
    grad.addColorStop(1, '#e86a4a');
    ctx.fillStyle = grad;
    if (this.power > 0.02) {
      LW.roundRect(ctx, bx, by, bw * this.power, 22, 11);
      ctx.fill();
    }
    ctx.textAlign = 'left';
  } else {
    this.hintBar(ctx, '◀ ▶ choose spot · hold SPACE / mouse to cast · Q bait (' + this.baitName() + ') · B tackle shop');
  }
};

LW.Game.prototype.drawWait = function (ctx) {
  if (this.wait && this.wait.phase === 'bite') {
    this.hintBar(ctx, 'STRIKE! Press SPACE or click — now!');
  } else {
    this.hintBar(ctx, 'Watch the bobber… strike when it plunges. (SPACE reels in early)');
  }
};

LW.Game.prototype.drawReel = function (ctx) {
  var h = this.hooked;
  if (!h) return;
  var cap = this.tensionCap();
  var frac = h.tension / cap;
  var bw = 560, bx = 640 - bw / 2, by = 600;
  LW.panel(ctx, bx - 20, by - 52, bw + 40, 108, 0.82);
  ctx.textAlign = 'center';
  ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = h.phase === 'surge' ? '#ff9a7a' : '#ffe2aa';
  var label = h.phase === 'surge' ? 'IT SURGES — ease off!' :
    h.phase === 'tired' ? 'It is tiring — reel now!' : 'Hold to reel it in';
  ctx.fillText(label, 640, by - 20);
  /* tension bar */
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  LW.roundRect(ctx, bx, by, bw, 24, 12);
  ctx.fill();
  var grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#7fd4a8');
  grad.addColorStop(0.62, '#ffd166');
  grad.addColorStop(0.85, '#e86a4a');
  grad.addColorStop(1, '#c92f1d');
  ctx.fillStyle = grad;
  if (frac > 0.015) {
    LW.roundRect(ctx, bx, by, bw * Math.min(1, frac), 24, 12);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.85, by - 3);
  ctx.lineTo(bx + bw * 0.85, by + 27);
  ctx.stroke();
  ctx.font = '700 17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf4f2';
  ctx.fillText('LINE TENSION', bx + 74, by + 18);
  /* distance to the dock */
  var distFrac = Math.max(0, Math.min(1, 1 - h.dist / (h.startDist + 4)));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  LW.roundRect(ctx, bx, by + 34, bw, 13, 7);
  ctx.fill();
  ctx.fillStyle = '#8ec9e8';
  if (distFrac > 0.015) {
    LW.roundRect(ctx, bx, by + 34, bw * distFrac, 13, 7);
    ctx.fill();
  }
  ctx.fillStyle = '#dff2fa';
  ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('fish ' + Math.max(0, h.dist).toFixed(0) + ' m out', 640, by + 45);
  ctx.textAlign = 'left';
};

LW.Game.prototype.stars = function (ctx, x, y, rarity) {
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  for (var i = 0; i < 5; i++) {
    ctx.fillStyle = i < rarity ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.fillText('★', x + (i - 2) * 24, y);
  }
  ctx.textAlign = 'left';
};

LW.Game.prototype.drawCatchCard = function (ctx) {
  var c = this.catchCard;
  var x = 640 - 300, y = 128, w = 600, h = 392;
  ctx.fillStyle = 'rgba(6,20,30,0.45)';
  ctx.fillRect(0, 0, LW.W, LW.H);
  LW.panel(ctx, x, y, w, h, 0.94);
  ctx.textAlign = 'center';
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText(c.isNew ? '★ NEW SPECIES FOR THE LOG ★' : 'CAUGHT!', 640, y + 42);
  ctx.font = '900 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(c.species.name, 640, y + 92);
  this.stars(ctx, 640, y + 126, c.species.rarity);
  /* the fish itself, big, over a ripple */
  ctx.strokeStyle = 'rgba(142,201,232,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(640, y + 232, 190, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  LW.drawFish(ctx, c.species, 640, y + 205, 330, { wag: Math.sin(this.t * 5) * 0.7 });
  ctx.font = '700 25px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf4f2';
  ctx.fillText(c.kg.toFixed(2) + ' kg · ' + c.cm + ' cm' + (c.trophy ? ' · TROPHY!' : ''), 640, y + 292);
  ctx.font = 'italic 600 19px Georgia, serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('“' + c.species.note + '”', 640, y + 324);
  ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(c.released ? 'creel full — released, but logged' :
    'worth ' + c.value + ' coins · creel ' + this.creel.length + '/' + this.creelCap() +
    ' (' + this.creelValue() + 'c)', 640, y + 360);
  ctx.textAlign = 'left';
  this.hintBar(ctx, 'SPACE / click to cast again · B to sell at the shop');
};

LW.Game.prototype.drawShop = function (ctx) {
  var self = this;
  ctx.fillStyle = 'rgba(6,20,30,0.55)';
  ctx.fillRect(0, 0, LW.W, LW.H);
  var x = 120, y = 96, w = 1040, h = 528;
  LW.panel(ctx, x, y, w, h, 0.95);
  ctx.textAlign = 'left';
  ctx.font = '900 36px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe2aa';
  ctx.fillText('Tackle Shop & Catch Log', x + 34, y + 52);
  ctx.font = '700 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'right';
  ctx.fillText(this.coins + ' coins', x + w - 34, y + 52);
  ctx.textAlign = 'left';

  /* left: the creel, itemised — what the day is worth so far */
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('Your creel (' + this.creel.length + '/' + this.creelCap() + ')', x + 34, y + 96);
  ctx.font = '600 18px "Trebuchet MS", Verdana, sans-serif';
  if (!this.creel.length) {
    ctx.fillStyle = 'rgba(234,244,242,0.6)';
    ctx.fillText('empty — the lake is waiting', x + 34, y + 128);
  }
  var shown = this.creel.slice(-9);
  for (var i = 0; i < shown.length; i++) {
    var c = shown[i];
    var ly = y + 128 + i * 30;
    LW.drawFish(ctx, c.species, x + 62, ly - 6, 54, {});
    ctx.fillStyle = '#eaf4f2';
    ctx.fillText(c.species.name, x + 100, ly);
    ctx.fillStyle = 'rgba(234,244,242,0.65)';
    ctx.fillText(c.kg.toFixed(2) + ' kg', x + 300, ly);
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'right';
    ctx.fillText(c.value + 'c', x + 452, ly);
    ctx.textAlign = 'left';
  }
  var sellY = y + h - 78;
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe2aa';
  ctx.fillText('Creel worth ' + this.creelValue() + ' coins', x + 34, sellY - 14);
  this.shopButton(ctx, x + 34, sellY, 300, 46, 'Sell all fish  (S)', this.creel.length > 0, function () { self.sellCreel(); });

  /* right: gear for sale */
  var gx = x + 520;
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('Gear & bait', gx, y + 96);
  for (var j = 0; j < LW.SHOP_ITEMS.length; j++) {
    (function (item, row) {
      var iy = y + 112 + row * 44;
      var owned = self.owns(item);
      var locked = !owned && item.kind !== 'bait' && item.kind !== 'lantern' && self.gear[item.kind] !== item.tier - 1;
      ctx.fillStyle = owned ? 'rgba(127,212,168,0.13)' : 'rgba(255,255,255,0.05)';
      LW.roundRect(ctx, gx, iy, 486, 40, 9);
      ctx.fill();
      ctx.font = '700 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = owned ? '#7fd4a8' : locked ? 'rgba(234,244,242,0.45)' : '#eaf4f2';
      ctx.fillText((row + 1) + '. ' + item.name, gx + 14, iy + 26);
      ctx.font = '600 14.5px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(191,227,216,0.75)';
      ctx.fillText(item.desc, gx + 196, iy + 26);
      ctx.textAlign = 'right';
      ctx.font = '800 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = owned ? '#7fd4a8' : (self.coins >= item.price ? '#ffd166' : '#e86a4a');
      ctx.fillText(owned ? 'owned' : item.price + 'c', gx + 472, iy + 26);
      ctx.textAlign = 'left';
      if (!owned) self.buttons.push({ x: gx, y: iy, w: 486, h: 40, action: function () { self.buy(item); } });
    })(LW.SHOP_ITEMS[j], j);
  }
  this.hintBar(ctx, '1–9 buy · S sell creel · Q bait (' + this.baitName() + ') · B / Tab back to the dock');
};

LW.Game.prototype.shopButton = function (ctx, x, y, w, h, label, enabled, action) {
  ctx.fillStyle = enabled ? '#2e7d5b' : 'rgba(255,255,255,0.12)';
  LW.roundRect(ctx, x, y, w, h, 11);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.font = '800 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = enabled ? '#eafff2' : 'rgba(234,244,242,0.5)';
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
  ctx.textAlign = 'left';
  if (enabled) this.buttons.push({ x: x, y: y, w: w, h: h, action: action });
};

LW.Game.prototype.drawSummary = function (ctx) {
  var s = this.summary;
  ctx.fillStyle = 'rgba(6,20,30,0.5)';
  ctx.fillRect(0, 0, LW.W, LW.H);
  var x = 240, y = 84, w = 800, h = 552;
  LW.panel(ctx, x, y, w, h, 0.95);
  ctx.textAlign = 'center';
  ctx.font = '900 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe2aa';
  ctx.fillText('Day ' + s.day + ' — the market cart', 640, y + 58);
  ctx.font = '600 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText(s.catches.length + ' fish caught · worth ' + s.totalValue + ' coins · creel sold for ' + s.sold + 'c', 640, y + 92);

  if (s.best) {
    ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('Best of the day: ' + s.best.species.name + ' — ' + s.best.kg.toFixed(2) + ' kg, ' + s.best.value + 'c', 640, y + 130);
    LW.drawFish(ctx, s.best.species, 640, y + 186, 206, { wag: Math.sin(this.t * 4) * 0.6 });
  } else {
    ctx.font = 'italic 600 21px Georgia, serif';
    ctx.fillStyle = '#bfe3d8';
    ctx.fillText('Not a single fish. The lake keeps its secrets another day.', 640, y + 170);
  }

  /* the species log: every fish in the lake, found or still a silhouette */
  ctx.font = '800 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('Species log', 640, y + 266);
  for (var i = 0; i < LW.SPECIES.length; i++) {
    var sp = LW.SPECIES[i];
    var log = this.speciesLog[sp.id];
    var cx = x + 86 + (i % 5) * 158;
    var cy = y + 312 + Math.floor(i / 5) * 100;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    LW.roundRect(ctx, cx - 72, cy - 44, 144, 92, 10);
    ctx.fill();
    if (log) {
      LW.drawFish(ctx, sp, cx, cy - 8, 104, {});
      ctx.font = '700 14.5px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#eaf4f2';
      ctx.fillText(sp.name, cx, cy + 28);
      ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(191,227,216,0.8)';
      ctx.fillText('×' + log.count + ' · best ' + log.bestKg.toFixed(2) + ' kg', cx, cy + 44);
    } else {
      LW.drawFish(ctx, sp, cx, cy - 8, 104, { silhouette: true });
      ctx.font = '700 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = 'rgba(234,244,242,0.45)';
      ctx.fillText('? ? ?', cx, cy + 30);
    }
  }
  ctx.font = '800 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Purse: ' + this.coins + ' coins', 640, y + h - 24);
  ctx.textAlign = 'left';
  this.hintBar(ctx, 'SPACE / click — sleep, then fish day ' + (this.day + 1));
};

LW.Game.prototype.drawTitle = function (ctx) {
  ctx.textAlign = 'center';
  ctx.font = '900 104px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(8,32,46,0.85)';
  ctx.strokeText('LANTERNWATER', 640, 196);
  var grad = ctx.createLinearGradient(0, 110, 0, 200);
  grad.addColorStop(0, '#fff3d6');
  grad.addColorStop(1, '#ffc46b');
  ctx.fillStyle = grad;
  ctx.fillText('LANTERNWATER', 640, 196);
  ctx.font = 'italic 600 27px Georgia, serif';
  ctx.fillStyle = '#eaf6f2';
  ctx.lineWidth = 6;
  ctx.strokeText('a day on the dock — cast, strike, reel, sell, upgrade', 640, 244);
  ctx.fillText('a day on the dock — cast, strike, reel, sell, upgrade', 640, 244);

  var lines = [
    '◀ ▶  pick a spot: reed shallows, open water, or the deep channel',
    'Hold SPACE to charge the cast — land in a golden feeding ring',
    'Strike the instant the bobber plunges, then read the fish:',
    'hold to reel, ease off when it surges, or the line will snap',
    'Dawn trout, dusk koi, a sturgeon older than the dock…',
    'Sell the creel, buy better gear, fill the species log',
  ];
  LW.panel(ctx, 282, 282, 716, 252, 0.84);
  ctx.font = '600 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#eaf4f2';
  for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], 640, 326 + i * 34);

  var pulse = 0.75 + 0.25 * Math.sin(this.t * 3.4);
  ctx.font = '900 32px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(255,209,102,' + pulse + ')';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(8,32,46,0.8)';
  ctx.strokeText('Press SPACE or click to fish', 640, 612);
  ctx.fillText('Press SPACE or click to fish', 640, 612);
  ctx.textAlign = 'left';
};

LW.Game.prototype.drawPaused = function (ctx) {
  ctx.fillStyle = 'rgba(6,20,30,0.55)';
  ctx.fillRect(0, 0, LW.W, LW.H);
  ctx.textAlign = 'center';
  ctx.font = '900 54px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffe2aa';
  ctx.fillText('Paused', 640, 340);
  ctx.font = '600 21px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#bfe3d8';
  ctx.fillText('P to resume · M mute', 640, 382);
  ctx.textAlign = 'left';
};
