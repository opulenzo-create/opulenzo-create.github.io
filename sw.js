const CACHE='mms-20261205-isolated';
const STATIC=['./','./index.html','./styles.css?v=20261005-1630','./mms-stability.js?v=20261005-1630','./mms-security2.js?v=20261005-1630','./mms-calls3.js?v=20261005-1630','./app.js?v=20261005-1630','./crypto-core.js?v=20261005-1630','./crypto-core.js?v=20260929-1618','./mms-access3.js?v=20261005-1630','./mms-createfix.js?v=20261005-1630','./guest.html','./guest.js','./manifest.webmanifest?v=20261005-1630','./icon.svg?v=20261005-1630'];
const scope=self.registration.scope;
const pages=new Map(['./','./index.html','./guest.html'].map(p=>[new URL(p,scope).pathname,new URL(p,scope).href]));
const assets=new Set(STATIC.map(p=>new URL(p,scope).pathname));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(STATIC)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mms-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function mmsFetch(request,key){
  const cache=await caches.open(CACHE).catch(()=>null);
  try{
    const response=await fetch(request,{cache:'no-store'});
    if(response.ok&&cache){try{await cache.put(key,response.clone())}catch{}}
    return response;
  }catch(error){
    const saved=cache?await cache.match(key):undefined;
    if(saved)return saved;
    throw error;
  }
}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
  // The root worker must never handle Postflow, Brainboost or other sibling applications.
  if(e.request.mode==='navigate'){
    const key=pages.get(u.pathname);
    if(!key)return;
    e.respondWith(mmsFetch(e.request,key));
    return;
  }
  if(!assets.has(u.pathname))return;
  e.respondWith(mmsFetch(e.request,e.request));
});
