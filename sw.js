var CACHE_NAME = 'lof-monitor-v1';
var CACHE_FILES = [
    'lof_test2.2.html',
    'manifest.json',
    'icon-192.png',
    'icon-512.png'
];

self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(CACHE_FILES).catch(function(e) {
                console.error('Cache addAll failed:', e);
            });
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(names) {
            return Promise.all(
                names.filter(function(name) {
                    return name !== CACHE_NAME;
                }).map(function(name) {
                    return caches.delete(name);
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', function(event) {
    var url = new URL(event.request.url);

    // Never cache API requests - always fetch fresh
    if (url.hostname === 'qt.gtimg.cn' || url.hostname === 'api.allorigins.win') {
        event.respondWith(fetch(event.request));
        return;
    }

    // For static files: cache-first, then network
    event.respondWith(
        caches.match(event.request).then(function(cached) {
            if (cached) return cached;
            return fetch(event.request).then(function(response) {
                if (response.ok && url.origin === self.location.origin) {
                    var clone = response.clone();
                    caches.open(CACHE_NAME).then(function(cache) {
                        cache.put(event.request, clone);
                    });
                }
                return response;
            }).catch(function() {
                // Offline: return cached main page as fallback
                return caches.match('lof_test2.2.html');
            });
        })
    );
});
