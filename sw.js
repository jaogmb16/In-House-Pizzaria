/* ─────────────────────────────
   In House — Service Worker
   Cache básico para modo offline
─────────────────────────────── */
const CACHE_NAME = 'inhouse-v1';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './manifest.json',
  './img/pizza_margherita.png',
  './img/pizza_pepperoni.png',
  './img/pizza_quatro_queijos.png',
  './img/pizza_frango_catupiry.png',
  './img/pizza_calabresa.png',
  './img/pizza_portuguesa.png',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800;900&display=swap',
  'https://cdn.jsdelivr.net/npm/remixicon@4.2.0/fonts/remixicon.css',
];

/* Instalação — pre-cache dos assets principais */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

/* Ativação — limpa caches antigos */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* Fetch — Cache-first para assets locais, Network-first para outros */
self.addEventListener('fetch', event => {
  const { request } = event;

  // Ignora requisições não-GET e requisições para APIs externas (WhatsApp)
  if (request.method !== 'GET' || request.url.includes('api.whatsapp.com')) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        // Armazena no cache apenas respostas válidas de origens confiáveis
        if (response && response.status === 200 && response.type !== 'opaque') {
          const cloned = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, cloned));
        }
        return response;
      });
    }).catch(() => {
      // Fallback offline: retorna index.html para navegação
      if (request.mode === 'navigate') return caches.match('./index.html');
    })
  );
});
