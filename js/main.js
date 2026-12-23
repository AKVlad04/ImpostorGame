// Pornirea aplicației publicate, cu motorul și cuvintele ei.
import { createApp } from './app.js';
import { CONTENT, PAIRS } from './content.js';
import { createEngine } from './engine/index.js';
import { createPwa } from './pwa.js';
import { createStorage } from './storage.js';

createApp(document.getElementById('app'), { engine: createEngine({ content: CONTENT, pairs: PAIRS }), storage: createStorage(() => localStorage), pwa: createPwa() });
