const CACHE='littlejoy-shell-v14';
const SHELL=['./recorded-audio.mjs','./storybook-ui.mjs','./story-reader.mjs','./storybook-ui.css','./story-progress.mjs','./storybooks.json','./explore-ui.mjs','./explore-ui.css','./video-ui.mjs','./video-ui.css','./reference-ui.mjs','./reference-ui.css','./parent-ui.mjs','./parent-ui.css','./assets/ui/microphone.svg','./assets/ui/speaking-cover.svg','./assets/ui/today.svg','./assets/ui/word-cover.svg','./assets/ui/explore.svg','./assets/ui/baby.svg','./assets/ui/parent.svg','./assets/ui/cards.svg','./assets/ui/listen-cover.svg','./assets/caminandes-1.jpg','./assets/caminandes-2.jpg','./assets/caminandes-3.jpg','./','./index.html','./style.css','./app.mjs','./core.mjs','./usage.mjs','./content.mjs','./movies.json','./manifest.webmanifest','./assets/icon.svg','./assets/icon-180.png','./assets/icon-192.png','./assets/icon-512.png','./assets/movie-hero.jpg','./pronunciations.json'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(SHELL);const pronunciationResponse=await cache.match('./pronunciations.json');const pronunciations=await pronunciationResponse.json();await cache.addAll(Object.values(pronunciations).map(item=>'./'+item.src));await self.skipWaiting();})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('littlejoy-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==location.origin)return;
  if(/\.(mp4|webm|mp3)$/i.test(url.pathname)){event.respondWith(serveMedia(event.request));return;}
  event.respondWith(fetch(event.request).then(response=>{
    if(response.status===200&&response.type==='basic'){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}
    return response;
  }).catch(async()=>{
    const cached=await caches.match(event.request);
    if(cached)return cached;
    if(event.request.mode==='navigate')return (await caches.match('./index.html'))||new Response('请联网后重新打开。',{status:503});
    return new Response('',{status:503});
  }));
});

async function serveMedia(request){const cached=await caches.match(request.url);if(!cached)return fetch(request);const range=request.headers.get('range');if(!range)return cached;const data=await cached.arrayBuffer();const match=/^bytes=(\d*)-(\d*)$/.exec(range);if(!match)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${data.byteLength}`}});let start=match[1]?Number(match[1]):Math.max(0,data.byteLength-Number(match[2]));let end=match[1]&&match[2]?Math.min(Number(match[2]),data.byteLength-1):data.byteLength-1;if(start>end||start>=data.byteLength)return new Response(null,{status:416,headers:{'Content-Range':`bytes */${data.byteLength}`}});return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'video/mp4','Content-Range':`bytes ${start}-${end}/${data.byteLength}`,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});}
