/* Gentle Web Audio garden sound effects & mute toggle. */
(function(){
  "use strict";

  const STORAGE_KEY = "littleGarden.sound.v1";
  let enabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "0") enabled = false;
  } catch (e) {}

  let ctx = null;
  let noiseBuf = null;

  function ensureCtx(){
    if (!enabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx){
      try { ctx = new AudioCtx(); }
      catch (e) { return null; }
    }
    if (ctx.state === "suspended"){
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function getNoiseBuffer(ac){
    if (noiseBuf && noiseBuf.sampleRate === ac.sampleRate) return noiseBuf;
    const len = Math.floor(ac.sampleRate * 0.25);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noiseBuf = buf;
    return buf;
  }

  function tone(freq, opts){
    const ac = ensureCtx();
    if (!ac) return;
    const o = opts || {};
    const now = ac.currentTime + (o.delay || 0);
    const dur = o.dur || 0.14;
    const vol = o.vol || 0.08;
    const type = o.type || "sine";

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (o.slideTo){
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, o.slideTo), now + dur);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function breeze(vol, dur){
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = getNoiseBuffer(ac);

    const filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + dur);
    filter.Q.value = 1.4;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(vol || 0.035, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  const GardenSound = {
    isEnabled(){ return enabled; },
    setEnabled(val){
      enabled = Boolean(val);
      try { localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0"); } catch (e) {}
      updateToggleUI();
      if (enabled) this.unlock();
    },
    toggle(){
      this.setEnabled(!enabled);
      return enabled;
    },
    tap(){
      tone(520, { type: "triangle", dur: 0.065, vol: 0.055, slideTo: 390 });
    },
    whoosh(){
      breeze(0.03, 0.18);
      tone(440, { type: "sine", dur: 0.13, vol: 0.04, slideTo: 587 });
    },
    step(delta){
      if (delta > 0) tone(660, { type: "triangle", dur: 0.09, vol: 0.065, slideTo: 784 });
      else tone(420, { type: "triangle", dur: 0.09, vol: 0.055, slideTo: 330 });
    },
    bloom(){
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        tone(f, { type: "triangle", delay: i * 0.065, dur: 0.24, vol: 0.075 });
      });
    },
    crown(){
      const notes = [587.33, 739.99, 880, 1174.66];
      notes.forEach((f, i) => {
        tone(f, { type: "sine", delay: i * 0.045, dur: 0.28, vol: 0.07 });
      });
    },
    pinKey(){
      tone(680, { type: "sine", dur: 0.055, vol: 0.05 });
    },
    unlock(){
      tone(587.33, { type: "triangle", dur: 0.14, vol: 0.07 });
      tone(880, { type: "triangle", delay: 0.08, dur: 0.22, vol: 0.07 });
    },
    error(){
      tone(220, { type: "sawtooth", dur: 0.11, vol: 0.045, slideTo: 180 });
      tone(185, { type: "sawtooth", delay: 0.11, dur: 0.14, vol: 0.045, slideTo: 150 });
    },
    saved(){
      tone(659.25, { type: "sine", dur: 0.12, vol: 0.05 });
      tone(880, { type: "sine", delay: 0.07, dur: 0.16, vol: 0.05 });
    },
    welcome(){
      breeze(0.035, 0.22);
      [523.25, 659.25, 783.99].forEach((f, i) => {
        tone(f, { type: "sine", delay: 0.04 + i * 0.07, dur: 0.28, vol: 0.06 });
      });
    }
  };

  const ICON_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const ICON_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="m21 9-6 6"/><path d="m15 9 6 6"/></svg>';

  function updateToggleUI(){
    const btn = document.getElementById("soundToggle");
    if (!btn) return;
    btn.classList.toggle("is-muted", !enabled);
    btn.setAttribute("aria-pressed", enabled ? "true" : "false");
    btn.setAttribute("aria-label", enabled ? "Mute garden sounds" : "Turn on garden sounds");
    btn.title = enabled ? "Sound on (click to mute)" : "Sound muted (click to turn on)";
    btn.innerHTML = `${enabled ? ICON_ON : ICON_OFF}<span>${enabled ? "Sound" : "Muted"}</span>`;
  }

  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("soundToggle");
    if (btn){
      updateToggleUI();
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        GardenSound.toggle();
      });
    }
  });

  window.GardenSound = GardenSound;
})();
