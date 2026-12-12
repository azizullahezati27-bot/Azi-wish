'use strict';
const CACHE_NAME='aziwish-shell-20261212-19';
const SHELL_ASSETS=[
 './','./index.html','./videos.html','./about.html','./notifications.html','./notification-badges.js','./auth.html','./contacts.html','./friends.html','./messages.html',
 './community.html','./culture.html','./market.html','./profile.html','./settings.html',
 './students.html','./communication.html','./live.html','./location.html','./voice-rooms.html',
 './help.html','./privacy.html','./terms.html','./manifest.json','./icon.svg',
 './interactions.css','./sections.css','./interactions.js','./app-preferences.js','./language.js',
 './auth-guard.js','./supabase-config.js','./community-videos.js','./creator-dashboard.js','./shorts-feed.js','./profile-videos.js','./messenger.js','./calls.js','./poetry.js'
];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(SHELL_ASSETS)).catch(()=>{}).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('aziwish-shell-')&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(/\/(?:rest\/v1|auth\/v1|storage\/v1|functions\/v1)\//.test(url.pathname))return;
 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{
   if(response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
   return response;
  }).catch(()=>caches.match(request).then(cached=>cached||caches.match('./index.html'))));
  return;
 }
 if(/\.(?:js|css|svg|png|jpe?g|webp|gif|avif|ico|woff2?|ttf|json)$/i.test(url.pathname)){
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
   const cached=await cache.match(request,{ignoreSearch:true});
   const refresh=fetch(request).then(response=>{if(response.ok&&response.type==='basic'){cache.put(request,response.clone());cache.put(new Request(url.origin+url.pathname),response.clone());}return response}).catch(()=>cached);
   return cached||refresh;
  }));
 }
});

self.addEventListener('push',event=>{
 let data={};
 try{data=event.data?event.data.json():{}}catch(_){data={body:event.data?event.data.text():''}}
 const title=String(data.title||'AZi').slice(0,80);
 const body=String(data.body||'You have a new notification in AZi.').slice(0,180);
 const target=new URL(data.url||'./notifications.html',self.location.href);
 const appRoot=new URL('./',self.location.href);
 if(target.origin!==self.location.origin||!target.pathname.startsWith(appRoot.pathname))target.href=new URL('notifications.html',appRoot).href;
 event.waitUntil(self.registration.showNotification(title,{body,icon:new URL('icon.svg',appRoot).href,badge:new URL('icon.svg',appRoot).href,tag:String(data.tag||'azi-notification'),data:{url:target.href},renotify:false}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||'./notifications.html',self.location.href);
 const appRoot=new URL('./',self.location.href);
 if(target.origin!==self.location.origin||!target.pathname.startsWith(appRoot.pathname))target.href=new URL('notifications.html',appRoot).href;
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
  for(const client of clients){if(new URL(client.url).origin===self.location.origin){client.navigate(target.href);return client.focus()}}
  return self.clients.openWindow(target.href);
 }));
});
