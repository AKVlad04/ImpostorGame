// Efectele sonore: calculate pe loc, ca la o masă de joc din lemn și carton. Fără fișiere, deci merg și offline. Dacă telefonul nu poate, jocul rămâne mut, fără erori.
// O lovitură: [la ce secundă, frecvența, cât se stinge, tăria, câtă frecare (0–1), cu cât alunecă tonul]
const SOUNDS = {
  clic: [[0, 1250, .007, .5, .5]],
  alege: [[0, 640, .022, .6, .15], [0, 960, .014, .3, 0]],
  accesoriu: [[0, 900, .03, .35, .9], [.05, 520, .028, .5, .1, 1.5]],
  palarie: [[0, 700, .05, .3, 1], [.03, 260, .05, .5, .1, 1.8]],
  carte: [[0, 1500, .035, .3, 1], [.045, 2100, .03, .35, 1], [.1, 800, .012, .6, .6]],
  vot: [[0, 1100, .02, .3, 1], [.09, 170, .05, .9, .15], [.09, 640, .012, .3, .3]],
  rasturnare: [[0, 1500, .012, .3, 1], [.07, 1600, .012, .35, 1], [.13, 1700, .012, .4, 1], [.18, 1800, .012, .45, 1], [.22, 1900, .012, .5, 1], [.3, 190, .07, .9, .2], [.3, 760, .02, .35, .2]],
  timp: [[0, 520, .035, .7, .1], [.17, 520, .035, .7, .1], [.34, 390, .06, .8, .1]],
  verdict: [[0, 130, .06, .8, .15], [.14, 130, .06, .8, .15], [.32, 98, .16, 1, .1], [.32, 392, .09, .3, 0], [.32, 588, .06, .2, 0]],
};
export const NAMES = Object.keys(SOUNDS);
export function render(name, rate) {
  const hits = SOUNDS[name], out = new Float32Array(Math.ceil(rate * Math.max(...hits.map(h => h[0] + h[2] * 7)))); let seed = 7;
  for (const [at, f, decay, loud, rub, slide = 1] of hits) {
    const from = Math.floor(at * rate), n = Math.floor(decay * 7 * rate); let phase = 0, low = 0;
    for (let i = 0; i < n && from + i < out.length; i++) {
      const t = i / rate, env = Math.exp(-t / decay) * Math.min(1, t / .0015) * Math.min(1, (n - i) / 64); seed = seed * 16807 % 2147483647; low += (seed / 1073741823.5 - 1 - low) * Math.min(1, f / rate * 6); phase += f * slide ** (t / (decay * 3)) / rate;
      out[from + i] += loud * env * ((1 - rub) * Math.sin(2 * Math.PI * phase) + rub * low * 1.6);
    }
  }
  const top = out.reduce((m, x) => Math.max(m, Math.abs(x)), 0); return out.map(x => x / top * .8);
}

// settings() = setările de acum. Contextul audio se face abia la prima atingere: așa cer Safari și Chrome.
export function createSound(settings) {
  const Context = window.AudioContext || window.webkitAudioContext, ready = {}; let ctx = null, now = null, last = 0;
  function start(name, volume) {
    if (now) { now.gain.gain.setTargetAtTime(0, ctx.currentTime, .006); now.node.stop(ctx.currentTime + .04); } // un singur sunet deodată: cel vechi se stinge
    if (!ready[name]) { const d = render(name, ctx.sampleRate); (ready[name] = ctx.createBuffer(1, d.length, ctx.sampleRate)).getChannelData(0).set(d); }
    const node = ctx.createBufferSource(), gain = ctx.createGain(), me = { node, gain }; node.buffer = ready[name]; gain.gain.value = (volume / 100) ** 1.5; node.connect(gain).connect(ctx.destination); node.onended = () => { gain.disconnect(); if (now === me) now = null; }; node.start(); now = me;
  }
  const quiet = p => p?.catch?.(() => {});
  document.addEventListener('visibilitychange', () => { try { if (ctx) quiet(document.hidden ? ctx.suspend() : ctx.resume()); } catch { /* fără sunet */ } });
  return {
    play(name) {
      const { sound, volume } = settings(), at = performance.now(); if (!sound || !volume || !Context || document.hidden || at - last < 35) return; last = at;
      try {
        if (!ctx) { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; ctx = new Context({ latencyHint: 'interactive' }); } // ambient: nu oprește muzica pusă deja pe telefon și ascultă de butonul de mut
        if (ctx.state === 'running') start(name, volume); else quiet(ctx.resume().then(() => { if (performance.now() - at < 300 && !document.hidden) start(name, volume); })); // un sunet întârziat nu mai are rost
      } catch { /* fără sunet */ }
    },
  };
}
