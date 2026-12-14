'use strict';
/* Drawing the fish. One painter, ten species: body depth, tail shape and
   markings come from the species table, so a pike reads long and green, a
   bream broad and copper, the moonmoth pale with wing fins. Fish face +x
   before the caller's flip; wag bends the tail for swimming. */
window.LW = window.LW || {};

LW.fishShape = function (species) {
  switch (species.mark) {
    case 'long': return { depth: 0.20, tail: 0.30, head: 0.30 };
    case 'deep': return { depth: 0.52, tail: 0.24, head: 0.22 };
    case 'whiskers': return { depth: 0.34, tail: 0.22, head: 0.34 };
    case 'armour': return { depth: 0.30, tail: 0.34, head: 0.36 };
    case 'moon': return { depth: 0.44, tail: 0.30, head: 0.24 };
    case 'patches': return { depth: 0.40, tail: 0.28, head: 0.24 };
    default: return { depth: 0.38, tail: 0.27, head: 0.25 };
  }
};

LW.drawFish = function (ctx, species, x, y, len, opts) {
  opts = opts || {};
  var shape = LW.fishShape(species);
  var h = len * shape.depth;
  var wag = (opts.wag || 0) * len * 0.06;
  var sil = opts.silhouette;
  var body = sil ? 'rgba(16,44,58,0.55)' : species.body;
  var back = sil ? 'rgba(10,32,44,0.55)' : species.back;
  var belly = sil ? 'rgba(22,54,70,0.5)' : species.belly;
  var fin = sil ? 'rgba(14,40,54,0.5)' : species.fin;

  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;

  var nose = len * 0.5, tailBase = -len * (0.5 - shape.tail);
  var tailTip = -len * 0.5;

  /* tail fin, forked, swinging with the wag */
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailBase, 0);
  ctx.quadraticCurveTo(tailTip, -h * 0.85 + wag, tailTip + len * 0.05, -h * 0.72 + wag);
  ctx.quadraticCurveTo(tailBase - len * 0.08, wag * 0.6, tailTip + len * 0.05, h * 0.72 + wag);
  ctx.quadraticCurveTo(tailTip, h * 0.85 + wag, tailBase, 0);
  ctx.fill();

  /* body: a smooth lens, deeper toward the head */
  var grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
  grad.addColorStop(0, back);
  grad.addColorStop(0.45, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  ctx.bezierCurveTo(len * 0.28, -h * 0.62, -len * 0.05, -h * 0.55, tailBase, -h * 0.10);
  ctx.quadraticCurveTo(tailBase - len * 0.03, 0, tailBase, h * 0.10);
  ctx.bezierCurveTo(-len * 0.05, h * 0.55, len * 0.28, h * 0.62, nose, 0);
  ctx.fill();

  /* markings, clipped to the body */
  if (!sil) {
    ctx.save();
    ctx.clip();
    LW.fishMarkings(ctx, species, len, h);
    ctx.restore();
  }

  /* dorsal + pectoral fins */
  ctx.fillStyle = fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.48);
  ctx.quadraticCurveTo(-len * 0.02, -h * (species.mark === 'moon' ? 1.15 : 0.82), -len * 0.20, -h * 0.40);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.34, len * 0.16, -h * 0.48);
  ctx.fill();
  ctx.beginPath();
  var pec = species.mark === 'moon' ? 0.34 : 0.18;
  ctx.moveTo(len * 0.22, h * 0.12);
  ctx.quadraticCurveTo(len * 0.05, h * (0.12 + pec), -len * 0.04, h * 0.30);
  ctx.quadraticCurveTo(len * 0.10, h * 0.30, len * 0.22, h * 0.12);
  ctx.fill();
  ctx.globalAlpha /= 0.9;

  /* gill curve + eye + mouth */
  if (!sil) {
    ctx.strokeStyle = 'rgba(20,40,45,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.30, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#14242b';
    ctx.beginPath();
    ctx.arc(len * 0.36, -h * 0.14, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(len * 0.37, -h * 0.18, Math.max(0.7, len * 0.011), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,45,0.5)';
    ctx.beginPath();
    ctx.moveTo(nose - len * 0.01, h * 0.05);
    ctx.quadraticCurveTo(nose - len * 0.07, h * 0.10, nose - len * 0.11, h * 0.06);
    ctx.stroke();
  }
  ctx.restore();
};

LW.fishMarkings = function (ctx, species, len, h) {
  var i, x;
  ctx.globalAlpha = 0.55;
  if (species.mark === 'bars') {
    ctx.fillStyle = species.back;
    for (i = 0; i < 5; i++) {
      x = len * (0.24 - i * 0.13);
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'stripe') {
    ctx.fillStyle = species.fin;
    ctx.fillRect(-len * 0.3, -h * 0.07, len * 0.72, h * 0.14);
  } else if (species.mark === 'spots') {
    ctx.fillStyle = '#b84e2e';
    var seeds = [0.30, 0.18, 0.05, -0.08, -0.20, 0.24, 0.10, -0.03, -0.15, 0.36];
    for (i = 0; i < seeds.length; i++) {
      ctx.beginPath();
      ctx.arc(len * seeds[i], h * ((i % 3) - 1) * 0.22, len * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(240,150,90,0.5)';
    ctx.fillRect(-len * 0.3, -h * 0.10, len * 0.75, h * 0.20);
  } else if (species.mark === 'patches') {
    ctx.fillStyle = '#e8843c';
    var blobs = [[0.28, -0.15, 0.11], [0.05, 0.12, 0.13], [-0.16, -0.10, 0.10], [0.38, 0.10, 0.07]];
    for (i = 0; i < blobs.length; i++) {
      ctx.beginPath();
      ctx.ellipse(len * blobs[i][0], h * blobs[i][1], len * blobs[i][2], h * blobs[i][2] * 2.1, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'long') {
    ctx.fillStyle = 'rgba(230,238,200,0.7)';
    for (i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.ellipse(len * (0.32 - i * 0.085), h * ((i % 2) ? 0.16 : -0.14), len * 0.028, h * 0.09, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.mark === 'armour') {
    ctx.fillStyle = 'rgba(240,244,246,0.65)';
    for (i = 0; i < 6; i++) {
      x = len * (0.30 - i * 0.115);
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.30);
      ctx.lineTo(x + len * 0.035, 0);
      ctx.lineTo(x, h * 0.30);
      ctx.lineTo(x - len * 0.035, 0);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species.mark === 'moon') {
    ctx.fillStyle = 'rgba(250,246,220,0.9)';
    ctx.beginPath();
    ctx.arc(len * 0.02, -h * 0.05, h * 0.30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.arc(len * 0.09, -h * 0.12, h * 0.26, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.mark === 'whiskers') {
    ctx.strokeStyle = 'rgba(30,40,46,0.8)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    for (i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.06 * i);
      ctx.quadraticCurveTo(len * 0.62, h * (0.10 + 0.16 * i), len * 0.72, h * (0.02 + 0.30 * i));
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
};
