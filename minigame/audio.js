(function () {
  'use strict';

  var audioCtx = null;
  var muted = false;

  function ensureContext() {
    if (muted) return null;
    try {
      if (!audioCtx) {
        var Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(function () {});
      }
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function playNoiseBurst(ctx, duration, filterFreq, gainVal, filterType) {
    var bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.8);
    }
    var src = ctx.createBufferSource();
    src.buffer = buffer;

    var filter = ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
    filter.Q.setValueAtTime(1.4, ctx.currentTime);

    var gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  function playTone(ctx, freqStart, freqEnd, duration, type, gainVal, delay) {
    var start = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainVal, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  var TetAudio = {
    unlock: function () {
      ensureContext();
    },

    isMuted: function () {
      return muted;
    },

    toggleMute: function () {
      muted = !muted;
      if (!muted) {
        this.playClick();
      }
      return muted;
    },

    playClick: function () {
      var ctx = ensureContext();
      if (!ctx) return;
      playTone(ctx, 640, 420, 0.06, 'sine', 0.12, 0);
    },

    playSwing: function () {
      var ctx = ensureContext();
      if (!ctx) return;
      playNoiseBurst(ctx, 0.09, 520, 0.07, 'lowpass');
      playTone(ctx, 260, 140, 0.07, 'sine', 0.04, 0);
    },

    playPotBreak: function (type) {
      var ctx = ensureContext();
      if (!ctx) return;

      if (type === 'gray') {
        playTone(ctx, 180, 92, 0.24, 'sawtooth', 0.14, 0);
        playTone(ctx, 145, 72, 0.22, 'square', 0.07, 0.04);
        playNoiseBurst(ctx, 0.14, 300, 0.12, 'lowpass');
        return;
      }

      if (type === 'gold') {
        // Ceramic crack + festive pentatonic gong + sparkling chimes
        playNoiseBurst(ctx, 0.15, 1900, 0.24, 'bandpass');
        playTone(ctx, 196, 130, 0.28, 'triangle', 0.22, 0);
        var chime = [523.25, 659.25, 783.99, 1046.5, 1318.5];
        for (var i = 0; i < chime.length; i++) {
          playTone(ctx, chime[i], chime[i] * 1.01, 0.28, 'sine', 0.11, i * 0.045);
        }
        return;
      }

      // Red or Blue clay pot break
      playNoiseBurst(ctx, 0.13, type === 'blue' ? 1650 : 1350, 0.24, 'bandpass');
      playNoiseBurst(ctx, 0.09, 2800, 0.14, 'highpass');
      playTone(ctx, type === 'blue' ? 240 : 185, 88, 0.15, 'triangle', 0.2, 0);
      playTone(ctx, type === 'blue' ? 587.33 : 523.25, type === 'blue' ? 880 : 783.99, 0.11, 'sine', 0.08, 0.02);
    },

    playDrumTick: function (isRush) {
      var ctx = ensureContext();
      if (!ctx) return;
      if (isRush) {
        playTone(ctx, 165, 65, 0.11, 'triangle', 0.22, 0);
        playNoiseBurst(ctx, 0.05, 900, 0.1, 'bandpass');
        playTone(ctx, 320, 180, 0.06, 'sine', 0.08, 0.12);
      } else {
        playTone(ctx, 132, 58, 0.12, 'triangle', 0.15, 0);
        playNoiseBurst(ctx, 0.04, 650, 0.06, 'bandpass');
      }
    },

    playFanfare: function () {
      var ctx = ensureContext();
      if (!ctx) return;
      // Vietnamese celebratory pentatonic motif: C - D - E - G - A - C
      var notes = [
        { f: 523.25, t: 0.0, d: 0.18 },
        { f: 587.33, t: 0.11, d: 0.18 },
        { f: 659.25, t: 0.22, d: 0.18 },
        { f: 783.99, t: 0.34, d: 0.28 },
        { f: 1046.5, t: 0.50, d: 0.45 }
      ];
      for (var i = 0; i < notes.length; i++) {
        playTone(ctx, notes[i].f, notes[i].f, notes[i].d, 'triangle', 0.14, notes[i].t);
        playTone(ctx, notes[i].f * 0.5, notes[i].f * 0.5, notes[i].d, 'sine', 0.07, notes[i].t);
      }
    }
  };

  window.TetAudio = TetAudio;
})();
