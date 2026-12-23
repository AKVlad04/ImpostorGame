// Instalarea, starea offline și actualizările. Singurul loc care vorbește cu service worker-ul (sw.js). Fără el, jocul merge ca înainte, din browser.
const CHECK = 36e5, PATIENCE = 60000; // ms: cât de des se caută o versiune nouă, cât se așteaptă un răspuns

export function createPwa() {
  const sw = navigator.serviceWorker, ios = 'standalone' in navigator, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let prompt = null, reg = null, going = false, checked = Date.now(), tell = () => {};
  let state = { install: ios && !standalone ? 'ios' : '', offline: sw ? 'pregatire' : '', update: false, build: '' }; // install: 'nativ' = telefonul are fereastra lui; offline: 'pregatire', 'gata', 'lipsa', '' = browserul nu poate
  const set = patch => { state = { ...state, ...patch }; tell(state); };
  const ask = (worker, what) => new Promise(ok => { const { port1, port2 } = new MessageChannel(); port1.onmessage = e => ok(e.data); setTimeout(ok, PATIENCE, {}); worker.postMessage(what, [port2]); });

  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; set({ install: 'nativ' }); }); // fără bannerul browserului: invitația stă în Setări
  addEventListener('appinstalled', () => { prompt = null; set({ install: '' }); });

  async function look() {
    set({ update: !!reg.waiting && !!reg.active });
    if (reg.active) { const { ready, build = '' } = await ask(reg.active, 'verifica'); set({ offline: ready ? 'gata' : 'lipsa', build }); } else if (!reg.installing && !reg.waiting) set({ offline: 'lipsa' });
  }
  const follow = worker => worker?.addEventListener('statechange', look);
  const refresh = () => { checked = Date.now(); reg.update().catch(() => {}).then(look); }; // fără internet rămâne versiunea de acum
  return {
    // Se cheamă după primul ecran. f(stare) la fiecare schimbare.
    async start(f) {
      tell = f; tell(state); if (ios && !standalone) splash(); if (standalone) navigator.storage?.persist?.().catch(() => {});
      if (!sw) return;
      sw.addEventListener('controllerchange', () => { if (going) location.reload(); }); // numai la „Actualizează”
      try { reg = await sw.register(new URL('sw.js', location.href), { updateViaCache: 'none' }); } catch { return set({ offline: 'lipsa' }); }
      follow(reg.installing); reg.addEventListener('updatefound', () => follow(reg.installing)); look();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checked > CHECK) refresh(); }); // aplicația instalată poate sta deschisă zile întregi
      addEventListener('online', refresh);
    },
    async install() { const p = prompt; if (!p) return; prompt = null; set({ install: '' }); await p.prompt(); },
    // false = mai e deschisă o fereastră a jocului
    async update() { if (!reg?.waiting) return true; going = true; const { ok } = await ask(reg.waiting, 'actualizeaza'); if (!ok) going = false; return !!ok; },
  };
}

// iPhone-ul arată la pornire imaginea asta, nu culoarea din manifest; trebuie să aibă exact mărimea ecranului, deci se desenează pe loc, înainte de instalare.
function splash() {
  const r = devicePixelRatio, [w, h] = [Math.min(screen.width, screen.height), Math.max(screen.width, screen.height)];
  for (const [side, x, y] of [['portrait', w, h], ['landscape', h, w]]) {
    const c = document.createElement('canvas'), l = document.createElement('link'); c.width = x * r; c.height = y * r; const t = c.getContext('2d'); t.fillStyle = getComputedStyle(document.documentElement).backgroundColor; t.fillRect(0, 0, c.width, c.height);
    l.rel = 'apple-touch-startup-image'; l.media = `(orientation: ${side})`; l.href = c.toDataURL(); c.width = c.height = 0; document.head.append(l);
  }
}
