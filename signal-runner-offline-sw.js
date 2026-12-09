/* SIGNAL RUNNER public game shell only. No API responses, credentials or profile data. */
const CACHE='ornivaise-runner-shell-v1';
const SHELL=new URL('./signal-runner.html',self.location.href).href;
async function verifiedShell(response){
 if(!response.ok||response.redirected||!(response.headers.get('content-type')||'').includes('text/html'))throw new Error('invalid_shell');
 if(!(await response.clone().text()).includes('id="runnerOfflineStart"'))throw new Error('old_shell');
 return response;
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const response=await verifiedShell(await fetch(SHELL,{cache:'reload',credentials:'omit'}));
 await (await caches.open(CACHE)).put(SHELL,response);
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('ornivaise-runner-shell-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||request.mode!=='navigate'||url.origin!==self.location.origin||url.pathname!==new URL(SHELL).pathname)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),4500);
  try{
   const response=await fetch(request,{signal:controller.signal,cache:'no-cache'});
   // Always honor a real successful online deployment, including a rollback.
   if(!response.ok&&response.status>=500)throw new Error('server_unavailable');
   if(response.ok){
    try{await verifiedShell(response);await cache.put(SHELL,response.clone())}catch(e){}
   }
   return response;
  }catch(error){
   const cached=await cache.match(SHELL);
   if(cached)return cached;
   return new Response('SIGNAL RUNNER: connect to the internet to load the game.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }finally{clearTimeout(timer)}
 })());
});
