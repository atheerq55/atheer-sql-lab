/* ATHEER LABS SQL offline — © 2026 أثير محمد عبدالله قاسم */
'use strict';
var CACHE='atheer-sql-v10';
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(['./','./index.html','./atheer-sync.js'].map(function(a){return fetch(a,{cache:'reload'}).then(function(r){return r&&r.ok?c.put(a,r):null}).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ns){return Promise.all(ns.map(function(n){return n===CACHE?null:caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET')return;var u;try{u=new URL(r.url)}catch(x){return}
 if(u.origin!==self.location.origin)return;
 var key=u.origin+u.pathname;
 function store(res){if(res&&res.ok){var c=res.clone();caches.open(CACHE).then(function(cache){cache.put(key,c)})}return res}
 /* HTML/JS/JSON: network first so fixes are never trapped in stale cache;
    hashed assets and the WASM/data bundle: cache first for fast boot. */
 if(r.mode==='navigate'||/\.(html|js|json)$/.test(u.pathname)){
   e.respondWith(fetch(r).then(store).catch(function(){return caches.match(key,{ignoreSearch:true}).then(function(h){return h||caches.match('./index.html')})}));
   return;
 }
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(function(hit){var fresh=fetch(r).then(store).catch(function(){return hit});return hit||fresh}));
});
