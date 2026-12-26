/* ATHEER LABS SQL offline — © 2026 أثير محمد عبدالله قاسم */
'use strict';
var CACHE='atheer-sql-v2';
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(['./','./index.html','./atheer-sync.js'].map(function(a){return fetch(a,{cache:'reload'}).then(function(r){return r&&r.ok?c.put(a,r):null}).catch(function(){})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ns){return Promise.all(ns.map(function(n){return n===CACHE?null:caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET')return;var u;try{u=new URL(r.url)}catch(x){return}
 if(u.origin!==self.location.origin)return;
 var key=u.origin+u.pathname;
 if(r.mode==='navigate'){e.respondWith(fetch(r).then(function(res){if(res&&res.ok){var c=res.clone();caches.open(CACHE).then(function(cache){cache.put(key,c)})}return res}).catch(function(){return caches.match(key,{ignoreSearch:true}).then(function(h){return h||caches.match('./index.html')})}));return}
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(function(hit){var fresh=fetch(r).then(function(res){if(res&&res.ok){var c=res.clone();caches.open(CACHE).then(function(cache){cache.put(key,c)})}return res}).catch(function(){return hit});return hit||fresh}));
});
