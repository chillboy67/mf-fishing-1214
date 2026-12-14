'use strict';
/* Painting Lanternwater: sky and water that change with the hour, the dock,
   the angler, reeds, the buoy, rain and lantern light. Everything is drawn
   with canvas paths — no images. Layout constants live here so play.js and
   the painter agree on where the waterline and the dock are. */
window.LW = window.LW || {};

LW.W = 1280;
LW.H = 720;
LW.WATER_Y = 438;          /* the surface line */
LW.DOCK_Y = 452;           /* top of the dock planks */
LW.ANGLER_X = 252;         /* where the angler stands */
LW.ROD_HAND = { x: 286, y: 356 };

/* Colour keyframes through the day; palette() blends between neighbours. */
LW.DAY_KEYS = [
  { h: 5.0,  sky: ['#2c3e63', '#7a6a8f', '#e8a37c'], water: ['#3d6a7d', '#17394a'], hill: '#33455e', sun: '#ffb37c', glow: 0.55 },
  { h: 7.5,  sky: ['#5d9ec9', '#a8cfe0', '#f6dfae'], water: ['#4d93a8', '#1d4f63'], hill: '#4a6b74', sun: '#ffd98a', glow: 0.7 },
  { h: 12.5, sky: ['#3f8fd2', '#8ec9e8', '#d8f0ee'], water: ['#3fa3b8', '#17586e'], hill: '#527a72', sun: '#fff3c4', glow: 0.85 },
  { h: 17.0, sky: ['#4d84c4', '#a9c4dd', '#f9d976'], water: ['#41879e', '#1b4c60'], hill: '#4c6a68', sun: '#ffdf8a', glow: 0.8 },
  { h: 19.2, sky: ['#4a4a86', '#c96f7d', '#ffb36b'], water: ['#52748c', '#22384f'], hill: '#3c445f', sun: '#ff9a52', glow: 1.0 },
  { h: 20.6, sky: ['#232a52', '#5a4a7d', '#c97a6b'], water: ['#33506b', '#16283d'], hill: '#2b3350', sun: '#ff8a5c', glow: 0.7 },
  { h: 22.5, sky: ['#101736', '#26305e', '#4a4a72'], water: ['#24425c', '#0f2233'], hill: '#1d2742', sun: '#e8ecf5', glow: 0.35 },
];

LW.hexRgb = function (hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
};
LW.mix = function (a, b, t) {
  var ca = LW.hexRgb(a), cb = LW.hexRgb(b);
  var r = Math.round(ca[0] + (cb[0] - ca[0]) * t);
  var g = Math.round(ca[1] + (cb[1] - ca[1]) * t);
  var bl = Math.round(ca[2] + (cb[2] - ca[2]) * t);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
};

LW.palette = function (hour) {
  var keys = LW.DAY_KEYS;
  var a = keys[0], b = keys[keys.length - 1], t = 0, i;
  if (hour <= keys[0].h) { a = b = keys[0]; }
  else if (hour >= keys[keys.length - 1].h) { a = b = keys[keys.length - 1]; }
  else {
    for (i = 0; i < keys.length - 1; i++) {
      if (hour >= keys[i].h && hour <= keys[i + 1].h) {
        a = keys[i]; b = keys[i + 1];
        t = (hour - a.h) / (b.h - a.h);
        break;
      }
    }
  }
  return {
    sky: [LW.mix(a.sky[0], b.sky[0], t), LW.mix(a.sky[1], b.sky[1], t), LW.mix(a.sky[2], b.sky[2], t)],
    water: [LW.mix(a.water[0], b.water[0], t), LW.mix(a.water[1], b.water[1], t)],
    hill: LW.mix(a.hill, b.hill, t),
    sun: LW.mix(a.sun, b.sun, t),
    glow: a.glow + (b.glow - a.glow) * t,
    dark: Math.max(0, Math.min(1, (hour - 19.4) / 1.8)) + Math.max(0, Math.min(1, (6.2 - hour) / 1.2)),
  };
};

/* Sun travels an arc; after 20:00 it is the moon, pale and high. */
LW.sunPos = function (hour) {
  var t = Math.max(0, Math.min(1, (hour - 5.2) / 15.2));
  return {
    x: 120 + t * 1040,
    y: LW.WATER_Y - 40 - Math.sin(t * Math.PI) * 300,
    moon: hour > 20.4,
  };
};

LW.drawSky = function (ctx, st) {
  var pal = st.pal, sun = LW.sunPos(st.hour);
  var grad = ctx.createLinearGradient(0, 0, 0, LW.WATER_Y);
  grad.addColorStop(0, pal.sky[0]);
  grad.addColorStop(0.55, pal.sky[1]);
  grad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LW.W, LW.WATER_Y + 2);

  /* stars fade in with the dark */
  if (pal.dark > 0.15) {
    ctx.fillStyle = 'rgba(255,255,240,' + (0.75 * pal.dark) + ')';
    for (var i = 0; i < 90; i++) {
      var sx = (i * 173) % LW.W, sy = (i * 97) % 300;
      var tw = 0.6 + 0.4 * Math.sin(st.t * 2 + i * 1.7);
      ctx.globalAlpha = tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  /* sun / moon with a halo */
  var halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  halo.addColorStop(0, pal.sun);
  halo.addColorStop(0.18, 'rgba(255,200,120,' + (0.35 * pal.glow) + ')');
  halo.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.moon ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sun.moon) {
    ctx.fillStyle = 'rgba(180,190,215,0.5)';
    ctx.beginPath(); ctx.arc(sun.x - 8, sun.y - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sun.x + 7, sun.y + 9, 4, 0, Math.PI * 2); ctx.fill();
  }

  LW.drawClouds(ctx, st);
  LW.drawHills(ctx, st);
};

LW.drawClouds = function (ctx, st) {
  var drift = (st.t * (st.weather === 'breezy' ? 14 : 5)) % 1500;
  var cloudTint = st.hour > 17.8 && st.hour < 20.4 ? '#f2b8a0' : '#ffffff';
  ctx.fillStyle = st.weather === 'rain' ? 'rgba(70,85,105,0.85)'
    : LW.mix(cloudTint, '#46538a', Math.min(1, st.pal.dark));
  var clouds = [[180, 92, 1.1], [520, 64, 0.8], [860, 110, 1.25], [1140, 70, 0.9], [360, 150, 0.65]];
  for (var i = 0; i < clouds.length; i++) {
    var cx = ((clouds[i][0] + drift * (0.6 + i * 0.12)) % 1500) - 110;
    var cy = clouds[i][1], s = clouds[i][2];
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 44 * s, cy + 8 * s, 48 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 48 * s, cy + 7 * s, 52 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 4 * s, cy - 16 * s, 46 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  /* distant birds, daytime only */
  if (st.pal.dark < 0.4 && st.weather !== 'rain') {
    ctx.strokeStyle = 'rgba(40,60,80,0.7)';
    ctx.lineWidth = 2;
    for (var b = 0; b < 4; b++) {
      var bx = ((st.t * 22 + b * 190) % 1500) - 110;
      var by = 120 + b * 26 + Math.sin(st.t * 1.3 + b) * 8;
      var flap = Math.sin(st.t * 7 + b * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
};

LW.drawHills = function (ctx, st) {
  ctx.fillStyle = st.pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, LW.WATER_Y);
  ctx.quadraticCurveTo(220, LW.WATER_Y - 130, 480, LW.WATER_Y - 74);
  ctx.quadraticCurveTo(760, LW.WATER_Y - 150, 1020, LW.WATER_Y - 80);
  ctx.quadraticCurveTo(1160, LW.WATER_Y - 120, LW.W, LW.WATER_Y - 60);
  ctx.lineTo(LW.W, LW.WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, LW.WATER_Y);
  ctx.quadraticCurveTo(340, LW.WATER_Y - 66, 700, LW.WATER_Y - 34);
  ctx.quadraticCurveTo(1010, LW.WATER_Y - 78, LW.W, LW.WATER_Y - 26);
  ctx.lineTo(LW.W, LW.WATER_Y);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  /* pine silhouettes on the far shore */
  ctx.fillStyle = st.pal.hill;
  for (var i = 0; i < 26; i++) {
    var px = 40 + i * 49 + (i % 3) * 9;
    var py = LW.WATER_Y - 26 - Math.sin(i * 0.7) * 16;
    var ph = 26 + (i % 4) * 7;
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - 8, py);
    ctx.lineTo(px + 8, py);
    ctx.closePath();
    ctx.fill();
  }
};

LW.drawWater = function (ctx, st) {
  var pal = st.pal, sun = LW.sunPos(st.hour);
  var grad = ctx.createLinearGradient(0, LW.WATER_Y, 0, LW.H);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(1, pal.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, LW.WATER_Y, LW.W, LW.H - LW.WATER_Y);

  /* light shafts under the surface */
  if (pal.dark < 0.7) {
    ctx.save();
    ctx.globalAlpha = 0.055 * (1 - pal.dark);
    ctx.fillStyle = '#fff6d8';
    for (var i = 0; i < 5; i++) {
      var lx = sun.x - 260 + i * 130 + Math.sin(st.t * 0.4 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(lx, LW.WATER_Y);
      ctx.lineTo(lx + 44, LW.WATER_Y);
      ctx.lineTo(lx + 120, LW.H);
      ctx.lineTo(lx + 30, LW.H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* lake bed: stones and weed silhouettes */
  ctx.fillStyle = 'rgba(8,30,40,0.35)';
  ctx.beginPath();
  ctx.moveTo(0, LW.H);
  for (var x = 0; x <= LW.W; x += 80) ctx.lineTo(x, LW.H - 26 - Math.sin(x * 0.011) * 16);
  ctx.lineTo(LW.W, LW.H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,70,60,0.55)';
  ctx.lineWidth = 4;
  for (var w = 0; w < 16; w++) {
    var wx = 60 + w * 79;
    var sway = Math.sin(st.t * 1.1 + w * 1.3) * 9;
    ctx.beginPath();
    ctx.moveTo(wx, LW.H - 18);
    ctx.quadraticCurveTo(wx + sway, LW.H - 70, wx + sway * 1.7, LW.H - 112 - (w % 3) * 18);
    ctx.stroke();
  }

  /* ambient fish shadows drifting under the surface */
  for (var f = 0; f < st.ambient.length; f++) {
    var a = st.ambient[f];
    LW.drawFish(ctx, a.species, a.x, a.y, a.len, {
      flip: a.dir < 0, wag: Math.sin(st.t * 6 + a.phase), silhouette: true,
      alpha: 0.5 + 0.2 * Math.sin(st.t + a.phase),
    });
  }

  /* sun glitter path on the surface */
  ctx.save();
  for (var g = 0; g < 70; g++) {
    var gy = LW.WATER_Y + 6 + (g % 14) * 17;
    var spread = 26 + (gy - LW.WATER_Y) * 0.85;
    var gx = sun.x + Math.sin(g * 12.9898) * spread + Math.sin(st.t * 2.4 + g * 2.1) * 14;
    var len = 12 + (g % 5) * 9;
    ctx.strokeStyle = 'rgba(255,236,190,' + (0.34 * pal.glow * (0.5 + 0.5 * Math.sin(st.t * 3 + g))) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(gx - len / 2, gy);
    ctx.lineTo(gx + len / 2, gy);
    ctx.stroke();
  }
  ctx.restore();

  /* surface wave lines */
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  for (var r = 0; r < 4; r++) {
    ctx.beginPath();
    for (var wx2 = 0; wx2 <= LW.W; wx2 += 16) {
      var wy = LW.WATER_Y + 3 + r * 13 + Math.sin(wx2 * 0.02 + st.t * (1.6 + r * 0.3)) * 2.4;
      if (wx2 === 0) ctx.moveTo(wx2, wy); else ctx.lineTo(wx2, wy);
    }
    ctx.globalAlpha = 0.5 - r * 0.1;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
};

LW.drawReeds = function (ctx, st, baseX, count, tall) {
  for (var i = 0; i < count; i++) {
    var x = baseX + i * 13 + Math.sin(i * 7.3) * 5;
    var hgt = tall * (0.75 + ((i * 37) % 10) / 22);
    var sway = Math.sin(st.t * 1.2 + i * 0.9) * (st.weather === 'breezy' ? 12 : 5);
    ctx.strokeStyle = i % 3 ? '#3f7a4e' : '#57955f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, LW.WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.4, LW.WATER_Y - hgt * 0.55, x + sway, LW.WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 1) {
      ctx.fillStyle = '#7a4a2a';
      ctx.beginPath();
      ctx.ellipse(x + sway, LW.WATER_Y - hgt - 8, 4.5, 15, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

LW.drawBuoy = function (ctx, st) {
  var x = 1148, y = LW.WATER_Y + 8 + Math.sin(st.t * 1.8) * 4;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 34 + Math.sin(st.t * 2.2) * 5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath();
  ctx.moveTo(x - 17, y + 14);
  ctx.lineTo(x - 9, y - 20);
  ctx.lineTo(x + 9, y - 20);
  ctx.lineTo(x + 17, y + 14);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4ead8';
  ctx.fillRect(x - 13, y - 4, 26, 8);
  ctx.fillStyle = '#8a3527';
  ctx.fillRect(x - 3, y - 34, 6, 15);
  var blink = (st.t % 2.4) < 0.35;
  ctx.fillStyle = blink ? '#ffe9a3' : '#a33c2c';
  ctx.beginPath();
  ctx.arc(x, y - 38, 6, 0, Math.PI * 2);
  ctx.fill();
  if (blink && st.pal.dark > 0.2) {
    var halo = ctx.createRadialGradient(x, y - 38, 2, x, y - 38, 46);
    halo.addColorStop(0, 'rgba(255,220,140,0.5)');
    halo.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 48, y - 86, 96, 96);
  }
};

LW.drawDock = function (ctx, st) {
  /* posts down into the water */
  ctx.fillStyle = '#5d4430';
  [70, 180, 292].forEach(function (px) { ctx.fillRect(px, LW.DOCK_Y, 16, 150); });
  ctx.fillStyle = 'rgba(30,50,60,0.35)';
  [70, 180, 292].forEach(function (px) { ctx.fillRect(px, LW.WATER_Y + 34, 16, 118); });
  /* planks */
  for (var i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#8a6a48' : '#96754f';
    ctx.fillRect(18 + i * 36, LW.DOCK_Y, 34, 15);
    ctx.fillStyle = 'rgba(60,40,22,0.5)';
    ctx.fillRect(18 + i * 36, LW.DOCK_Y + 12, 34, 3);
  }
  ctx.fillStyle = '#6e5439';
  ctx.fillRect(14, LW.DOCK_Y + 15, 330, 9);
  /* creel basket + tackle box on the boards */
  ctx.fillStyle = '#b08b57';
  ctx.beginPath();
  ctx.moveTo(96, LW.DOCK_Y);
  ctx.lineTo(104, LW.DOCK_Y - 34);
  ctx.lineTo(152, LW.DOCK_Y - 34);
  ctx.lineTo(160, LW.DOCK_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,64,34,0.8)';
  ctx.lineWidth = 2;
  for (var b = 0; b < 3; b++) {
    ctx.beginPath();
    ctx.moveTo(100 + b * 3, LW.DOCK_Y - 9 - b * 10);
    ctx.lineTo(156 - b * 3, LW.DOCK_Y - 9 - b * 10);
    ctx.stroke();
  }
  if (st.creelCount > 0) {
    LW.drawFish(ctx, LW.SPECIES[1], 128, LW.DOCK_Y - 36, 52, { tilt: -0.5, wag: Math.sin(st.t * 9) * 0.4 });
  }
  ctx.fillStyle = '#3f6b5e';
  ctx.fillRect(168, LW.DOCK_Y - 24, 52, 24);
  ctx.fillStyle = '#33584d';
  ctx.fillRect(168, LW.DOCK_Y - 24, 52, 7);
  ctx.fillStyle = '#d9c27a';
  ctx.fillRect(188, LW.DOCK_Y - 15, 12, 6);

  /* lantern posts: lit from dusk, or all day once bought */
  [46, 322].forEach(function (lx) {
    ctx.fillStyle = '#4c3a28';
    ctx.fillRect(lx - 3, LW.DOCK_Y - 118, 6, 118);
    ctx.fillRect(lx - 3, LW.DOCK_Y - 118, 22, 5);
    var lit = st.pal.dark > 0.12 || st.lantern;
    if (lit) {
      var flick = 0.85 + 0.15 * Math.sin(st.t * 11 + lx);
      var halo = ctx.createRadialGradient(lx + 16, LW.DOCK_Y - 100, 3, lx + 16, LW.DOCK_Y - 100, 105 * flick);
      halo.addColorStop(0, 'rgba(255,196,96,0.55)');
      halo.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(lx - 95, LW.DOCK_Y - 210, 220, 220);
      /* lantern light pooling on the water */
      ctx.fillStyle = 'rgba(255,190,100,0.16)';
      ctx.beginPath();
      ctx.ellipse(lx + 60, LW.WATER_Y + 44, 95, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2e2a26';
    ctx.fillRect(lx + 8, LW.DOCK_Y - 113, 16, 24);
    ctx.fillStyle = lit ? '#ffcf7d' : '#9db4b8';
    ctx.fillRect(lx + 11, LW.DOCK_Y - 110, 10, 18);
  });
};

/* The angler: mustard coat, wide hat, rod bending under load.
   rodTip comes from play.js; bend 0..1 pulls the tip toward the fish. */
LW.drawAngler = function (ctx, st, rodTip, bend) {
  var x = LW.ANGLER_X, feet = LW.DOCK_Y;
  var lean = bend * 7 + (st.casting ? Math.sin(st.castAnim * Math.PI) * -9 : 0);
  var hipY = feet - 62, shoulderY = feet - 112;

  /* legs + boots */
  ctx.strokeStyle = '#4a4238';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 12, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x + 15, feet - 4); ctx.stroke();
  ctx.fillStyle = '#33302c';
  ctx.fillRect(x - 22, feet - 7, 20, 7);
  ctx.fillRect(x + 8, feet - 7, 20, 7);

  /* coat */
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(x - 19, hipY + 16);
  ctx.quadraticCurveTo(x - 22 + lean, shoulderY + 8, x - 12 + lean, shoulderY - 4);
  ctx.lineTo(x + 15 + lean, shoulderY - 4);
  ctx.quadraticCurveTo(x + 23 + lean, shoulderY + 26, x + 19, hipY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(150,100,30,0.55)';
  ctx.fillRect(x + lean - 2, shoulderY, 4, 62);

  /* head + hat */
  var hx = x + 2 + lean, hy = shoulderY - 24;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath(); ctx.ellipse(hx + 2, hy - 9, 26, 6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx, hy - 15, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(hx - 15, hy - 16, 30, 4);
  ctx.fillStyle = '#33302c';
  ctx.beginPath(); ctx.arc(hx + 8, hy - 1, 2.2, 0, Math.PI * 2); ctx.fill();

  /* arms to the rod grip */
  var hand = LW.ROD_HAND;
  ctx.strokeStyle = '#c99334';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x + 10 + lean, shoulderY + 6);
  ctx.quadraticCurveTo(x + 30, shoulderY + 26, hand.x, hand.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 8 + lean, shoulderY + 8);
  ctx.quadraticCurveTo(x + 16, shoulderY + 38, hand.x - 14, hand.y + 12);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hand.x - 14, hand.y + 12, 6, 0, Math.PI * 2); ctx.fill();

  /* the rod: cork grip, reel, blank curving to the tip */
  ctx.strokeStyle = '#6e4f2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 20);
  ctx.lineTo(hand.x + 12, hand.y - 6);
  ctx.stroke();
  ctx.fillStyle = '#3c4650';
  ctx.beginPath(); ctx.arc(hand.x - 2, hand.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8cfd4';
  ctx.beginPath(); ctx.arc(hand.x - 2, hand.y + 12, 4, 0, Math.PI * 2); ctx.fill();

  var ctrlX = hand.x + (rodTip.x - hand.x) * 0.55;
  var ctrlY = Math.min(hand.y, rodTip.y) - 46 + bend * 66;
  var grad = ctx.createLinearGradient(hand.x, hand.y, rodTip.x, rodTip.y);
  grad.addColorStop(0, '#54402a');
  grad.addColorStop(1, '#2e4a3e');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(hand.x + 8, hand.y - 4);
  ctx.quadraticCurveTo(ctrlX, ctrlY, rodTip.x, rodTip.y);
  ctx.stroke();
  /* guide rings along the blank */
  ctx.fillStyle = '#d9dee2';
  for (var i = 1; i <= 4; i++) {
    var t = i / 5;
    var gx = (1 - t) * (1 - t) * (hand.x + 8) + 2 * (1 - t) * t * ctrlX + t * t * rodTip.x;
    var gy = (1 - t) * (1 - t) * (hand.y - 4) + 2 * (1 - t) * t * ctrlY + t * t * rodTip.y;
    ctx.beginPath(); ctx.arc(gx, gy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
};

LW.drawRain = function (ctx, st) {
  ctx.strokeStyle = 'rgba(200,225,240,0.45)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (var i = 0; i < 130; i++) {
    var rx = (i * 97 + st.t * 260) % (LW.W + 60) - 30;
    var ry = (i * 61 + st.t * 620) % LW.H;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 17);
  }
  ctx.stroke();
  /* rain rings on the surface */
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  for (var r = 0; r < 22; r++) {
    var px = (r * 211) % LW.W;
    var py = LW.WATER_Y + 12 + (r * 37) % 150;
    var pr = ((st.t * 26 + r * 7) % 15) + 2;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
};

LW.drawFireflies = function (ctx, st) {
  if (st.pal.dark < 0.35) return;
  for (var i = 0; i < 26; i++) {
    var fx = 60 + ((i * 149) % 1160) + Math.sin(st.t * 0.7 + i * 2.3) * 26;
    var fy = 300 + ((i * 83) % 170) + Math.cos(st.t * 0.9 + i * 1.7) * 16;
    var glow = Math.max(0, Math.sin(st.t * 1.6 + i * 2.9));
    ctx.fillStyle = 'rgba(255,230,140,' + (0.75 * glow * st.pal.dark) + ')';
    ctx.beginPath();
    ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
};
