(() => {
'use strict';
const $ = id => document.getElementById(id);
const SUPABASE_URL = 'https://vwapnekvffclveogeqkm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UORFUZH0Su-B8Z0ORLAh6g_JJBv4K1Q';
const client = window.supabase?.createClient ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
const state = { user:null, authMode:'login', pendingPhone:'', conversations:[], activeConversationId:null, activePeer:null, realtime:null, searchTimer:null };
const toast = message => { const el=$('toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2800); };
function authMessage(message,isError=false){$('authMessage').textContent=message;$('authMessage').style.color=isError?'#e58d99':'var(--accent2)';}
function setAuthMode(mode){state.authMode=mode;const signup=mode==='signup';$('loginTab').classList.toggle('active',!signup);$('signupTab').classList.toggle('active',signup);$('authNameWrap').hidden=!signup;$('authTitle').textContent=signup?'ساخت حساب AZi Wish':'ورود به Gaop';$('authSubmit').textContent=signup?'ثبت‌نام':'ورود';$('authPassword').autocomplete=signup?'new-password':'current-password';authMessage(signup?'با ایمیل یا شماره تلفن و رمز عبور ثبت‌نام کنید.':'با اطلاعات حساب AZi Wish وارد شوید.');}
function showApp(user){state.user=user;$('authScreen').hidden=true;document.querySelector('.app-shell').classList.remove('hidden');$('accountBtn').textContent=(user.user_metadata?.display_name||user.email||user.phone||'A').trim()[0].toUpperCase();loadTheme();startRealtime();}
function showAuth(){state.user=null;state.activeConversationId=null;state.activePeer=null;stopRealtime();document.querySelector('.app-shell').classList.add('hidden');$('authScreen').hidden=false;}
async function submitAuth(){
 if(!client){authMessage('کتابخانه اتصال بارگذاری نشد؛ اینترنت را بررسی و صفحه را تازه کنید.',true);return;}
 const identifier=$('authIdentifier').value.trim(),password=$('authPassword').value,name=$('authName').value.trim();
 if(!identifier||!password){authMessage('ایمیل/شماره و رمز عبور را کامل کنید.',true);return;}
 if(password.length<6){authMessage('رمز عبور باید حداقل ۶ نویسه داشته باشد.',true);return;}
 const isEmail=identifier.includes('@');if(!isEmail&&!/^\+[1-9]\d{7,14}$/.test(identifier)){authMessage('شماره را با کد کشور وارد کنید؛ نمونه: +937XXXXXXXX',true);return;}
 $('authSubmit').disabled=true;$('authSubmit').textContent='در حال بررسی…';
 try{
  let result;
  if(state.authMode==='signup'){
   if(!name){authMessage('نام نمایشی را وارد کنید.',true);return;}
   const username=name.toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,24);
   const payload={password,options:{data:{display_name:name,full_name:name,username}}};
   if(isEmail)payload.email=identifier;else payload.phone=identifier;
   result=await client.auth.signUp(payload);if(result.error)throw result.error;
   if(result.data.session){showApp(result.data.user);await loadConversations();toast('حساب ایجاد شد.');}
   else if(isEmail){$('authOtpWrap').hidden=true;$('verifyOtpBtn').hidden=true;authMessage('درخواست ثبت‌نام ثبت شد. صندوق ایمیل و پوشه هرزنامه را بررسی کنید؛ پس از تأیید وارد شوید.');}
   else{state.pendingPhone=identifier;$('authOtpWrap').hidden=false;$('verifyOtpBtn').hidden=false;authMessage('کد تأیید درخواست شد. ارسال پیامک به تنظیمات ارائه‌دهنده SMS وابسته است.');}
  }else{
   result=await client.auth.signInWithPassword(isEmail?{email:identifier,password}:{phone:identifier,password});
   if(result.error)throw result.error;showApp(result.data.user);await loadConversations();toast('ورود انجام شد.');
  }
 }catch(error){authMessage(error.message||'ورود یا ثبت‌نام انجام نشد.',true);}
 finally{$('authSubmit').disabled=false;$('authSubmit').textContent=state.authMode==='signup'?'ثبت‌نام':'ورود';}
}
async function verifyPhoneOtp(){
 const token=$('authOtp').value.trim();if(!state.pendingPhone||!token){authMessage('شماره و کد تأیید را وارد کنید.',true);return;}
 try{$('verifyOtpBtn').disabled=true;const {data,error}=await client.auth.verifyOtp({phone:state.pendingPhone,token,type:'sms'});if(error)throw error;showApp(data.user);await loadConversations();toast('شماره تلفن تأیید شد.');$('authOtpWrap').hidden=true;$('verifyOtpBtn').hidden=true;}
 catch(error){authMessage(error.message||'تأیید شماره انجام نشد.',true);}finally{$('verifyOtpBtn').disabled=false;}
}
function openModal(){$('modalBackdrop').classList.remove('hidden');$('newContactName').value='';$('contactResults').innerHTML='';$('newContactName').focus();}
function closeModal(){$('modalBackdrop').classList.add('hidden');}
function escapeText(value){return String(value??'');}
function renderContactList(){
 const host=$('contactList');host.innerHTML='';
 if(!state.conversations.length){host.innerHTML='<div class="empty-contacts"><span>✉</span><b>هنوز گفت‌وگویی ندارید</b><small>برای آغاز، پیام تازه را انتخاب کنید و نام کاربری مخاطب را جست‌وجو کنید.</small></div>';return;}
 const query=$('searchInput').value.trim().toLocaleLowerCase();
 const filtered=state.conversations.filter(c=>(c.peer.display_name+' '+c.peer.username).toLocaleLowerCase().includes(query));
 if(!filtered.length){host.innerHTML='<div class="empty-contacts"><b>مخاطبی پیدا نشد</b></div>';return;}
 filtered.forEach(c=>{
  const b=document.createElement('button');b.type='button';b.className='contact-result'+(c.id===state.activeConversationId?' active':'');b.style.cssText='width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:12px 9px;border:0;border-bottom:1px solid var(--line);background:transparent;color:var(--text);cursor:pointer;border-radius:10px';
  const avatar=document.createElement('span');avatar.textContent=(c.peer.display_name||c.peer.username||'A').trim()[0].toUpperCase();avatar.style.cssText='width:38px;height:38px;flex:0 0 38px;border-radius:50%;display:grid;place-items:center;background:var(--panel2);color:var(--accent);font-weight:bold';
  const label=document.createElement('span');label.style.cssText='min-width:0;display:block';const strong=document.createElement('b');strong.textContent=c.peer.display_name||c.peer.username;strong.style.display='block';const small=document.createElement('small');small.textContent='@'+c.peer.username;small.style.color='var(--muted)';label.append(strong,small);b.append(avatar,label);b.addEventListener('click',()=>openConversation(c.id,c.peer));host.appendChild(b);
 });
}
async function loadConversations(){
 if(!state.user)return;
 const uid=state.user.id;
 const [a,b]=await Promise.all([
  client.from('direct_conversations').select('id,user_a,user_b,created_at').eq('user_a',uid).order('created_at',{ascending:false}),
  client.from('direct_conversations').select('id,user_a,user_b,created_at').eq('user_b',uid).order('created_at',{ascending:false})
 ]);
 if(a.error||b.error){toast('خواندن فهرست گفت‌وگوها ناموفق بود: '+(a.error||b.error).message);return;}
 const rows=[...(a.data||[]),...(b.data||[])];rows.sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));
 if(!rows.length){state.conversations=[];renderContactList();return;}
 const peerIds=[...new Set(rows.map(r=>r.user_a===uid?r.user_b:r.user_a))];
 const {data:profiles,error}=await client.from('profiles').select('id,username,display_name,avatar_url').in('id',peerIds);
 if(error){toast('دریافت مشخصات مخاطبین ناموفق بود: '+error.message);return;}
 const byId=new Map((profiles||[]).map(p=>[p.id,p]));
 state.conversations=rows.map(r=>({id:r.id,peer:byId.get(r.user_a===uid?r.user_b:r.user_a)})).filter(c=>c.peer);
 renderContactList();
}
async function searchPeople(){
 const query=$('newContactName').value.trim(),host=$('contactResults');host.innerHTML='';
 if(query.length<2){host.textContent='برای جست‌وجو دست‌کم دو نویسه وارد کنید.';return;}
 host.textContent='در حال جست‌وجو…';
 const safe=query.replace(/[%,()]/g,' ').trim();if(!safe){host.textContent='عبارت جست‌وجو معتبر نیست.';return;}
 const [u,d]=await Promise.all([
  client.from('profiles').select('id,username,display_name,avatar_url').ilike('username','%'+safe+'%').limit(10),
  client.from('profiles').select('id,username,display_name,avatar_url').ilike('display_name','%'+safe+'%').limit(10)
 ]);
 if(u.error||d.error){host.textContent='جست‌وجو انجام نشد: '+(u.error||d.error).message;return;}
 const matches=new Map();[...(u.data||[]),...(d.data||[])].forEach(p=>{if(p.id!==state.user.id)matches.set(p.id,p);});
 host.innerHTML='';
 if(!matches.size){host.textContent='کاربری با این نام یا شناسه پیدا نشد.';return;}
 matches.forEach(profile=>{
  const button=document.createElement('button');button.type='button';button.className='secondary-btn';button.style.cssText='width:100%;display:flex;justify-content:space-between;align-items:center;margin-top:7px;text-align:right';
  const label=document.createElement('span');label.textContent=(profile.display_name||profile.username)+' · @'+profile.username;
  const action=document.createElement('small');action.textContent='شروع گفتگو';button.append(label,action);
  button.addEventListener('click',()=>startDirectConversation(profile));host.appendChild(button);
 });
}
async function startDirectConversation(profile){
 try{
  const {data,error}=await client.rpc('open_direct_conversation',{target_user:profile.id});
  if(error)throw error;
  closeModal();await loadConversations();await openConversation(data,profile);
 }catch(error){toast('ایجاد گفت‌وگو ناموفق بود: '+error.message);}
}
function stopRealtime(){if(state.realtime&&client){client.removeChannel(state.realtime);state.realtime=null;}}
function startRealtime(){if(!client||!state.user||state.realtime)return;state.realtime=client.channel('gaop-user-inbox').on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},payload=>{loadConversations();if(payload.new.conversation_id===state.activeConversationId)renderMessage(payload.new);}).subscribe(status=>{if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')toast('اتصال زنده پیام‌ها قطع شد؛ اینترنت را بررسی کنید.');});}
function renderMessage(message){
 const area=$('messagesArea');if(area.querySelector('[data-message-id="'+message.id+'"]'))return;
 const node=document.createElement('div');node.className='message-bubble'+(message.sender_id===state.user.id?' mine':'');node.dataset.messageId=message.id;
 node.textContent=message.deleted_for_everyone_at?'این پیام حذف شده است':message.body;
 const meta=document.createElement('small');meta.textContent=new Date(message.created_at).toLocaleTimeString('fa-AF',{hour:'2-digit',minute:'2-digit'});node.appendChild(meta);area.appendChild(node);area.scrollTop=area.scrollHeight;
}
async function loadMessages(conversationId){
 const area=$('messagesArea');area.innerHTML='<div class="date-pill">گفت‌وگو</div>';
 const {data,error}=await client.from('direct_messages').select('id,conversation_id,sender_id,body,created_at,deleted_for_everyone_at').eq('conversation_id',conversationId).order('created_at',{ascending:false}).limit(200);
 if(error){toast('دریافت پیام‌ها ناموفق بود: '+error.message);return;}
 (data||[]).reverse().forEach(renderMessage);area.scrollTop=area.scrollHeight;
}
async function openConversation(id,peer){
 state.activeConversationId=id;state.activePeer=peer;$('chatName').textContent=peer.display_name||peer.username;$('chatAvatar').textContent=(peer.display_name||peer.username||'A').trim()[0].toUpperCase();$('chatStatus').textContent='پیام‌رسانی آنلاین';$('welcomeState').classList.add('hidden');$('conversation').classList.remove('hidden');$('messageInput').focus();
 await loadMessages(id);renderContactList();
}
async function sendMessage(){
 const input=$('messageInput'),body=input.value.trim();if(!body)return;
 if(!state.activeConversationId){toast('ابتدا یک گفت‌وگوی واقعی انتخاب کنید.');return;}
 if(body.length>4000){toast('حداکثر طول پیام ۴۰۰۰ نویسه است.');return;}
 $('sendBtn').disabled=true;
 try{
  const {data,error}=await client.from('direct_messages').insert({conversation_id:state.activeConversationId,sender_id:state.user.id,body}).select('id,conversation_id,sender_id,body,created_at,deleted_for_everyone_at').single();
  if(error)throw error;renderMessage(data);input.value='';
 }catch(error){toast('ارسال پیام ناموفق بود: '+error.message);}
 finally{$('sendBtn').disabled=false;}
}
function showFile(file){if(!file)return;$('attachmentPreview').classList.remove('hidden');$('attachmentPreview').textContent='فایل انتخاب شد: '+file.name+' · آپلود هنوز وصل نشده است.';toast('انتخاب فایل انجام شد؛ آپلود در مرحله بعد پیاده‌سازی می‌شود.');}
let recorder=null,recordStream=null,recordChunks=[];
async function toggleRecording(){
 if(recorder&&recorder.state==='recording'){recorder.stop();$('recordBtn').classList.remove('recording');$('recordBtn').textContent='🎙';return;}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('ضبط صدا در این مرورگر پشتیبانی نمی‌شود.');return;}
 try{recordStream=await navigator.mediaDevices.getUserMedia({audio:true});recordChunks=[];recorder=new MediaRecorder(recordStream);recorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data);};recorder.onstop=()=>{const blob=new Blob(recordChunks,{type:recorder.mimeType||'audio/webm'}),url=URL.createObjectURL(blob);const preview=$('attachmentPreview');preview.classList.remove('hidden');preview.innerHTML='صدای ضبط‌شده (فقط پیش‌نمایش محلی): <audio controls></audio>';preview.querySelector('audio').src=url;recordStream?.getTracks().forEach(t=>t.stop());};recorder.start();$('recordBtn').classList.add('recording');$('recordBtn').textContent='■';}catch(e){toast('دسترسی به میکروفون داده نشد.');}
}
function shareLocation(){if(!navigator.geolocation){toast('موقعیت مکانی پشتیبانی نمی‌شود.');return;}navigator.geolocation.getCurrentPosition(pos=>{const url='https://maps.google.com/?q='+pos.coords.latitude.toFixed(5)+','+pos.coords.longitude.toFixed(5);$('messageInput').value=url;toast('پیوند موقعیت در کادر پیام قرار گرفت؛ برای ارسال دکمه ارسال را بزنید.');},()=>toast('دسترسی موقعیت رد شد یا دریافت موقعیت ممکن نشد.'),{enableHighAccuracy:true,timeout:12000});}
function loadTheme(){const saved=localStorage.getItem('gaop-theme');document.body.classList.toggle('dark',saved==='dark');}
$('loginTab').addEventListener('click',()=>setAuthMode('login'));$('signupTab').addEventListener('click',()=>setAuthMode('signup'));$('authSubmit').addEventListener('click',submitAuth);$('authPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();});$('verifyOtpBtn').addEventListener('click',verifyPhoneOtp);
$('accountBtn').addEventListener('click',async()=>{if(!client)return;await client.auth.signOut();showAuth();authMessage('از حساب خارج شدید.');});
$('newChatBtn').addEventListener('click',openModal);$('startChatBtn').addEventListener('click',openModal);$('createChatBtn').addEventListener('click',searchPeople);$('newContactName').addEventListener('input',()=>{clearTimeout(state.searchTimer);state.searchTimer=setTimeout(searchPeople,450);});$('cancelModal').addEventListener('click',closeModal);$('modalClose').addEventListener('click',closeModal);$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});
$('sendBtn').addEventListener('click',sendMessage);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMessage();}});$('fileBtn').addEventListener('click',()=>$('fileInput').click());$('imageBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*';$('fileInput').click();});$('fileInput').addEventListener('change',e=>showFile(e.target.files[0]));$('recordBtn').addEventListener('click',toggleRecording);$('locationBtn').addEventListener('click',shareLocation);$('audioCallBtn').addEventListener('click',()=>toast('تماس صوتی تا اتصال سرور صدور توکن LiveKit فعال نیست.'));$('videoCallBtn').addEventListener('click',()=>toast('تماس تصویری تا اتصال سرور صدور توکن LiveKit فعال نیست.'));$('detailsBtn').addEventListener('click',()=>toast('شناسه مخاطب: @'+(state.activePeer?.username||'')));$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('dark');localStorage.setItem('gaop-theme',document.body.classList.contains('dark')?'dark':'light');});$('searchInput').addEventListener('input',renderContactList);
async function init(){
 loadTheme();if(!client){authMessage('اتصال Supabase در دسترس نیست.',true);return;}
 const {data:{session},error}=await client.auth.getSession();if(error){authMessage(error.message,true);return;}
 if(session){showApp(session.user);await loadConversations();}else showAuth();
 client.auth.onAuthStateChange((event,session)=>{if(session&&event==='SIGNED_IN'){showApp(session.user);loadConversations();}if(!session&&event==='SIGNED_OUT')showAuth();});
 if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
init();
})();