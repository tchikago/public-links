const CACHE='pratigi-up19-20261223-v2';
const root=new URL('./',self.location.href).href;
const assets=['manifest.webmanifest','up-192.png','up-512.png'].map(name=>root+name);
async function refresh(cache){
 const response=await fetch(root,{cache:'no-store'});
 if(!response.ok||!(response.headers.get('content-type')||'').includes('text/html'))throw Error('HTTP '+response.status);
 const html=await response.clone().text();
 if(!html.includes('name="pratigi-offline"')||!html.includes('</html>'))throw Error('Página incompleta');
 const page=new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}});
 await cache.put(root,page.clone());
 return page;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 await Promise.all([refresh(cache),cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))]);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith('pratigi-up19-')&&name!==CACHE)await caches.delete(name);
 await self.clients.claim();
})()));
self.addEventListener('message',event=>{
 if(event.data==='check'&&event.ports[0])event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 event.ports[0].postMessage(!!await cache.match(root));
 })())
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);url.search='';url.hash='';
 if(request.method!=='GET')return;
 if(assets.includes(url.href)){
 event.respondWith(caches.open(CACHE).then(async c=>await c.match(url.href)||fetch(request)));
 return;
 }
 if(url.href!==root&&url.href!==root+'index.html'&&url.href!==root.slice(0,-1))return;
 const cache=caches.open(CACHE);
 const network=cache.then(refresh);
 event.waitUntil(network.catch(()=>{}));
 event.respondWith((async()=>{
 const fallback=await (await cache).match(root);
 if(!fallback)return network;
 return Promise.race([network.catch(()=>fallback),new Promise(resolve=>setTimeout(()=>resolve(fallback),1800))]);
 })());
});