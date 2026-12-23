// Hazardul motorului peste o singură sursă: u32() întoarce un întreg între 0 și 2^32 − 1. Testele îi dau una cu sămânță.
const buffer = new Uint32Array(64); let at = buffer.length;
const device = () => { if (at === buffer.length) { crypto.getRandomValues(buffer); at = 0; } return buffer[at++]; };

export function createRandom(u32 = device) {
  // 0…n − 1. Capătul care nu se împarte exact se trage din nou, altfel primele valori ar ieși puțin mai des.
  const int = n => { const limit = 2 ** 32 - 2 ** 32 % n; let x; do x = u32(); while (x >= limit); return x % n; };
  return {
    int,
    pick: list => list[int(list.length)],
    // k elemente distincte, uniform (Fisher–Yates parțial); lista rămâne neatinsă
    draw(list, k) { const a = [...list]; for (let i = 0; i < k; i++) { const j = i + int(a.length - i); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); },
    weighted(list, weight) { const w = list.map(weight); let x = u32() / 2 ** 32 * w.reduce((a, b) => a + b, 0); return list[Math.max(0, w.findIndex(v => (x -= v) < 0))]; },
  };
}
