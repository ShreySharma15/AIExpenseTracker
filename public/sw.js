const CACHE = "expense-tracker-offline-v3-stash";
const SHELL = "/offline.html";

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([new Request(SHELL, { cache: "reload" }),new Request('/stash-icon.svg',{cache:'reload'})])));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("expense-tracker-offline-") && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || event.request.mode !== "navigate"
    || url.origin !== self.location.origin || !["/", "/login", "/transactions", "/add", "/search", "/people", "/insights", "/categories", "/reports", "/settings", "/notifications", "/telegram", "/export", "/help"].includes(url.pathname)) return;
  event.respondWith(fetch(event.request, { cache: "no-store" }).catch(async () =>
    (await caches.open(CACHE)).match(SHELL).then(shell => shell ?? Response.error())
  ));
});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')void self.skipWaiting();});

// Provider payloads contain generic text unless the owner explicitly opted in.
// Never cache payloads, credentials, financial data or authenticated responses.
function safeNotificationPath(value) {
  try {const url=new URL(value,self.location.origin);return url.origin===self.location.origin&&["/add","/insights","/notifications"].includes(url.pathname)?url.pathname+url.search:"/notifications";}
  catch{return "/notifications";}
}
self.addEventListener("push",event=>{
  let payload;try{payload=event.data?.json();}catch{payload=null;}
  if(!payload||typeof payload.body!=="string"||payload.body.length>1000)return;
  const path=safeNotificationPath(payload.url);
  const image=typeof payload.image==="string"&&/^\/notification-art\/[a-z0-9-]+\.png$/u.test(payload.image)?payload.image:undefined;
  event.waitUntil(self.registration.showNotification("Stash",{body:payload.body,icon:"/stash-icon-192.png",badge:"/stash-monochrome.svg",image,
    tag:typeof payload.tag==="string"&&/^[a-z0-9-]{1,80}$/iu.test(payload.tag)?payload.tag:undefined,renotify:false,
    data:{path},actions:[{action:"open",title:"Open Stash"},{action:"add",title:"Add expense"}]}));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();const path=event.action==="add"?"/add?tab=expense":safeNotificationPath(event.notification.data?.path);
  event.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(async clients=>{
    for(const client of clients)if(new URL(client.url).origin===self.location.origin){await client.navigate(path);return client.focus();}
    return self.clients.openWindow(path);
  }));
});
