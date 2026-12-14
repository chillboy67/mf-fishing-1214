'use strict';
/* Lanternwater sound: every noise is synthesised with WebAudio — water,
   splashes, the reel, gulls, a soft evening pad. No audio files at all.
   The context only starts after the player's first press (browser rule). */
window.LW = window.LW || {};

LW.Sound = function () {
  this.ctx = null;
  this.master = null;
  this.muted = false;
  this.reelNode = null;
};

LW.Sound.prototype.wake = function () {
  if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  this.ctx = new AC();
  this.master = this.ctx.createGain();
  this.master.gain.value = this.muted ? 0 : 0.5;
  this.master.connect(this.ctx.destination);
  this.startWater();
};

LW.Sound.prototype.setMuted = function (m) {
  this.muted = m;
  if (this.master) this.master.gain.value = m ? 0 : 0.5;
};

LW.Sound.prototype.noiseBuffer = function (seconds) {
  var n = Math.floor(this.ctx.sampleRate * seconds);
  var buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
  var d = buf.getChannelData(0);
  for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return buf;
};

/* The lake itself: slow filtered noise, breathing like small waves. */
LW.Sound.prototype.startWater = function () {
  var src = this.ctx.createBufferSource();
  src.buffer = this.noiseBuffer(4);
  src.loop = true;
  var filt = this.ctx.createBiquadFilter();
  filt.type = 'lowpass'; filt.frequency.value = 420;
  var gain = this.ctx.createGain(); gain.gain.value = 0.05;
  var lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.09;
  var lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filt); filt.connect(gain); gain.connect(this.master);
  src.start(); lfo.start();
};

LW.Sound.prototype.tone = function (freq, dur, type, vol, slideTo, delay) {
  if (!this.ctx) return;
  var t0 = this.ctx.currentTime + (delay || 0);
  var osc = this.ctx.createOscillator();
  var gain = this.ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.15, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(this.master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
};

LW.Sound.prototype.splash = function (big) {
  if (!this.ctx) return;
  var src = this.ctx.createBufferSource();
  src.buffer = this.noiseBuffer(0.5);
  var filt = this.ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(big ? 700 : 1100, this.ctx.currentTime);
  filt.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.35);
  var gain = this.ctx.createGain();
  gain.gain.setValueAtTime(big ? 0.4 : 0.18, this.ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + (big ? 0.55 : 0.3));
  src.connect(filt); filt.connect(gain); gain.connect(this.master);
  src.start();
};

LW.Sound.prototype.castWhoosh = function () {
  if (!this.ctx) return;
  var src = this.ctx.createBufferSource();
  src.buffer = this.noiseBuffer(0.4);
  var filt = this.ctx.createBiquadFilter();
  filt.type = 'bandpass'; filt.Q.value = 2.5;
  filt.frequency.setValueAtTime(500, this.ctx.currentTime);
  filt.frequency.exponentialRampToValueAtTime(2400, this.ctx.currentTime + 0.22);
  filt.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.4);
  var gain = this.ctx.createGain();
  gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.42);
  src.connect(filt); filt.connect(gain); gain.connect(this.master);
  src.start();
};

LW.Sound.prototype.plip = function () { this.tone(620, 0.12, 'sine', 0.12, 180); };
LW.Sound.prototype.nibble = function () { this.tone(880, 0.07, 'triangle', 0.06, 520); };
LW.Sound.prototype.biteAlarm = function () {
  this.tone(1175, 0.14, 'triangle', 0.16);
  this.tone(1568, 0.2, 'triangle', 0.16, null, 0.09);
  this.splash(true);
};
LW.Sound.prototype.strike = function () { this.tone(300, 0.16, 'sawtooth', 0.05, 900); };
LW.Sound.prototype.snap = function () {
  this.tone(1400, 0.1, 'square', 0.1, 200);
  this.tone(220, 0.4, 'sine', 0.12, 90, 0.05);
};
LW.Sound.prototype.catchJingle = function (rare) {
  var notes = rare ? [523, 659, 784, 1047, 1319] : [523, 659, 784];
  for (var i = 0; i < notes.length; i++) this.tone(notes[i], 0.34, 'triangle', 0.14, null, i * 0.09);
};
LW.Sound.prototype.coin = function () {
  this.tone(1568, 0.1, 'square', 0.05);
  this.tone(2093, 0.22, 'square', 0.05, null, 0.07);
};
LW.Sound.prototype.gull = function () {
  this.tone(1350, 0.28, 'sawtooth', 0.028, 950);
  this.tone(1250, 0.24, 'sawtooth', 0.022, 900, 0.34);
};
LW.Sound.prototype.bell = function () { this.tone(784, 1.1, 'sine', 0.1); this.tone(1175, 0.9, 'sine', 0.05); };

/* Reel clicks while winding; rate follows how fast line comes in. */
LW.Sound.prototype.reelTick = function () { this.tone(2100, 0.03, 'square', 0.035, 1500); };
LW.Sound.prototype.dragScream = function () { this.tone(2600, 0.09, 'sawtooth', 0.03, 2300); };
