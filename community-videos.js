'use strict';
(function(){
 const $=id=>document.getElementById(id),cfg=window.AZI_SUPABASE_CONFIG;
 const bucket='aziwish-user-videos';
 const host=$('communityVideos');
 if(!host)return;
 function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x}
 async function init(){
  if(!window.supabase||!cfg?.url||!cfg?.anonKey){host.textContent='اتصال به ویدئوهای جامعه در دسترس نیست.';return}
  const db=window.supabase.createClient(cfg.url,cfg.anonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data:auth,error:authError}=await db.auth.getSession();
  if(authError||!auth.session){host.textContent='برای دیدن ویدئوهای منتشرشده وارد حساب شوید.';return}
  const {data:videos,error}=await db.from('azi_user_videos')
   .select('id,user_id,object_path,title,description,mime_type,file_size,created_at')
   .eq('visibility','public').order('created_at',{ascending:false}).limit(40);
  if(error){host.textContent='دریافت ویدئوهای منتشرشده ناموفق بود: '+error.message;return}
  if(!videos?.length){host.textContent='هنوز ویدئوی عمومی نشر نشده است.';return}
  const ids=[...new Set(videos.map(v=>v.user_id))];
  const {data:profiles}=await db.from('profiles').select('id,display_name,username').in('id',ids);
  const people=new Map((profiles||[]).map(p=>[p.id,p.display_name||p.username||'عضو AZi Wish']));
  host.replaceChildren();
  for(const item of videos){
   const card=el('article','community-video-card');
   card.append(el('h3','',item.title||'ویدئوی بدون عنوان'));
   card.append(el('p','community-video-meta',(people.get(item.user_id)||'عضو AZi Wish')+' · '+new Date(item.created_at).toLocaleString()));
   if(item.description)card.append(el('p','community-video-description',item.description));
   const {data:signed,error:signError}=await db.storage.from(bucket).createSignedUrl(item.object_path,3600);
   if(signError||!signed?.signedUrl){card.append(el('p','community-video-meta','این ویدئو فعلاً قابل پخش نیست.'))}
   else {const video=el('video','community-video-player');video.src=signed.signedUrl;video.controls=true;video.preload='metadata';video.playsInline=true;card.append(video)}
   host.append(card);
  }
 }
 init();
})();