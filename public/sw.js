/* ATHEER LABS SQL offline v16 — © 2026 أثير محمد عبدالله قاسم
   عند التثبيت: يخزّن صفحة المعمل وملفات البناء (JS/CSS/WASM/بيانات المحرك)
   المستخرجة من فهرس الصفحة، ليعمل SQL دون إنترنت بعد أول زيارة ناجحة. */
'use strict';
var CACHE='atheer-sql-v29';
function putAll(cache, urls){
  return Promise.all(urls.map(function(a){
    return fetch(a,{cache:'reload'}).then(function(r){return r&&r.ok?cache.put(a,r):null}).catch(function(){});
  }));
}
function assetUrls(html){
  var urls={}, m, re=/(?:src|href)="(.\/assets\/[^"]+)"/g;
  while((m=re.exec(html))){ urls[m[1]]=1; }
  return Object.keys(urls);
}
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return putAll(c,['./','./index.html','./atheer-sync.js','./curriculum.html','./exercises.html','./levels.html','./feedback.html','./errors.html']).then(function(){
      return fetch('./index.html').then(function(r){return r&&r.ok?r.text():''}).catch(function(){return ''}).then(function(html){
        var assets=assetUrls(html||'');
        return putAll(c,assets).then(function(){
          return Promise.all(assets.filter(function(a){return /\.js$/.test(a)}).map(function(a){
            return c.match(a).then(function(r){return r?r.text():''}).catch(function(){return ''}).then(function(js){
              var extra={}, m, re=/([A-Za-z0-9_.-]+\.(?:wasm|data|js|css))/g;
              while((m=re.exec(js||''))){ extra['./assets/'+m[1]]=1; }
              return putAll(c,Object.keys(extra).filter(function(u){return assets.indexOf(u)<0}));
            });
          }));
        });
      });
    });
  }).then(function(){return self.skipWaiting()}))});
/* Only this lab's caches (atheer-sql-*) are pruned: the Python lab shares
   this origin, and its caches must survive SQL activation. */
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ns){return Promise.all(ns.map(function(n){return (n===CACHE||n.indexOf('atheer-sql-')!==0)?null:caches.delete(n)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){var r=e.request;if(r.method!=='GET')return;var u;try{u=new URL(r.url)}catch(x){return}
 if(u.origin!==self.location.origin)return;
 var key=u.origin+u.pathname;
 function store(res){if(res&&res.ok){var cl=res.clone();caches.open(CACHE).then(function(cache){cache.put(key,cl)})}return res}
 if(r.mode==='navigate'||/\.(html|js|json)$/.test(u.pathname)){
   e.respondWith(fetch(r).then(store).catch(function(){return caches.match(key,{ignoreSearch:true}).then(function(h){return h||caches.match('./index.html')})}));
   return;
 }
 e.respondWith(caches.match(key,{ignoreSearch:true}).then(function(hit){var fresh=fetch(r).then(store).catch(function(){return hit});return hit||fresh}));
});

/* storage-v2 retrigger: no functional change */
