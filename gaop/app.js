(() => {
'use strict';
const $ = id => document.getElementById(id);
const SUPABASE_URL = 'https://vwapnekvffclveogeqkm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_UORFUZH0Su-B8Z0ORLAh6g_JJBv4K1Q';
const clientReady = Boolean(window.supabase?.createClient);
const client = clientReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;
const state = {contact:'',recording:false,recorder:null,chunks:[],stream:null,authMode:'login',pendingPhone:''};
const toast = message => {const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2800);};
function authMessage(message,isError=false){$('authMessage').textContent=message;$('authMessage').style.color=isError?'#e58d99':'var(--accent2)';}
function setAuthMode(mode){state.authMode=mode;const signup=mode==='signup';$('loginTab').classList.toggle('active',!signup);$('signupTab').classList.toggle('active',signup);$('authNameWrap').hidden=!signup;$('authTitle').textContent=signup?'ساخت حساب AZi Wish':'ورود به Gaop';$('authSubmit').textContent=signup?'ثبت‌نام':'ورود';$('authPassword').autocomplete=signup?'new-password':'current-password';authMessage(signup?'با ایمیل یا شماره تلفن و رمز عبور ثبت‌نام کنید.':'با اطلاعات حساب AZi Wish وارد شوید.');}
function showApp(user){$('authScreen').hidden=true;document.querySelector('.app-shell').classList.remove('hidden');$('accountBtn').textContent=(user.user_metadata?.display_name||user.email||user.phone||'A').trim()[0].toUpperCase();loadTheme();}
function showAuth(){document.querySelector('.app-shell').classList.add('hidden');$('authScreen').hidden=false;}
async function submitAuth(){if(!client){authMessage('کتابخانه اتصال بارگذاری نشد؛ اینترنت را بررسی و صفحه را تازه کنید.',true);return;}
const identifier=$('authIdentifier').value.trim(),password=$('authPassword').value,name=$('authName').value.trim();
if(!identifier||!password){authMessage('ایمیل/شماره و رمز عبور را کامل کنید.',true);return;}
if(password.length<6){authMessage('رمز عبور باید حداقل ۶ نویسه داشته باشد.',true);return;}
const isEmail=identifier.includes('@');if(!isEmail&&!/^\+[1-9]\d{7,14}$/.test(identifier)){authMessage('شماره را با کد کشور وارد کنید؛ نمونه: +937XXXXXXXX',true);return;}
$('authSubmit').disabled=true;$('authSubmit').textContent='در حال بررسی…';
try{
let result;
if(state.authMode==='signup'){
if(!name){authMessage('نام نمایشی را وارد کنید.',true);return;}
const payload={password,options:{data:{display_name:name,full_name:name,username:name.toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,24)}}};
if(isEmail)payload.email=identifier;else payload.phone=identifier;
result=await client.auth.signUp(payload);
if(result.error)throw result.error;
if(result.data.session){showApp(result.data.user);await loadConversations();toast('حساب ایجاد شد.');}
else if(isEmail){$('authOtpWrap').hidden=true;$('verifyOtpBtn').hidden=true;authMessage('درخواست ثبت‌نام ثبت شد. صندوق ایمیل و پوشه هرزنامه را بررسی کنید؛ پس از تأیید دوباره وارد شوید.');}
else{state.pendingPhone=identifier;$('authOtpWrap').hidden=false;$('verifyOtpBtn').hidden=false;authMessage('کد تأیید درخواست شد. اگر پیامک نرسید، تنظیمات ارائه‌دهنده SMS در Supabase باید بررسی شود.');}
}else{
result=await client.auth.signInWithPassword(isEmail?{email:identifier,password}:{phone:identifier,password});
if(result.error)throw result.error;
showApp(result.data.user);await loadConversations();toast('ورود انجام شد.');
}
}catch(error){authMessage(error.message||'ورود یا ثبت‌نام انجام نشد.',true);}
finally{$('authSubmit').disabled=false;$('authSubmit').textContent=state.authMode==='signup'?'ثبت‌نام':'ورود';}
}
async function verifyPhoneOtp(){const token=$('authOtp').value.trim();if(!state.pendingPhone||!token){authMessage('شماره و کد تأیید را وارد کنید.',true);return;}try{$('verifyOtpBtn').disabled=true;const {data,error}=await client.auth.verifyOtp({phone:state.pendingPhone,token,type:'sms'});if(error)throw error;showApp(data.user);await loadConversations();toast('شماره تلفن تأیید شد.');$('authOtpWrap').hidden=true;$('verifyOtpBtn').hidden=true;}catch(error){authMessage(error.message||'تأیید شماره انجام نشد.',true);}finally{$('verifyOtpBtn').disabled=false;}}
function openModal(){$('modalBackdrop').classList.remove('hidden');$('newContactName').focus();}
function closeModal(){$('modalBackdrop').classList.add('hidden');}
async function beginChat(name){state.contact=name;$('chatName').textContent=name;$('chatAvatar').textContent=(name.trim()[0]||'A').toUpperCase();$('chatStatus').textContent='گفت‌وگو';$('welcomeState').classList.add('hidden');$('conversation').classList.remove('hidden');$('messageInput').focus();closeModal();}
function addBubble(text){const area=$('messagesArea'),bubble=document.createElement('div');bubble.className='message-bubble mine';bubble.textContent=text;const meta=document.createElement('small');meta.textContent='پیش‌نویس محلی · هنوز ارسال نشده';bubble.appendChild(meta);area.appendChild(bubble);area.scrollTop=area.scrollHeight;}
function sendDraft(){const input=$('messageInput'),value=input.value.trim();if(!value)return;if(!state.contact){toast('ابتدا یک گفت‌وگو ایجاد کنید.');return;}addBubble(value);input.value='';toast('این پیام هنوز به سرور متصل نیست.');}
function showFile(file){if(!file)return;$('attachmentPreview').classList.remove('hidden');$('attachmentPreview').textContent='فایل آماده: '+file.name+' · '+Math.max(1,Math.round(file.size/1024))+' KB · هنوز ارسال نشده';toast('فایل انتخاب شد؛ آپلود در مرحله بعد وصل می‌شود.');}
async function toggleRecording(){if(state.recording){state.recorder.stop();state.recording=false;$('recordBtn').classList.remove('recording');$('recordBtn').textContent='🎙';return;}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('ضبط صدا در این مرورگر پشتیبانی نمی‌شود.');return;}try{state.stream=await navigator.mediaDevices.getUserMedia({audio:true});state.chunks=[];state.recorder=new MediaRecorder(state.stream);state.recorder.ondataavailable=e=>{if(e.data.size)state.chunks.push(e.data);};state.recorder.onstop=()=>{const blob=new Blob(state.chunks,{type:state.recorder.mimeType||'audio/webm'}),url=URL.createObjectURL(blob);$('attachmentPreview').classList.remove('hidden');$('attachmentPreview').innerHTML='صدای ضبط‌شده آماده است · <audio controls></audio> · ارسال نشده';$('attachmentPreview').querySelector('audio').src=url;state.stream?.getTracks().forEach(t=>t.stop());toast('صدا فقط در همین دستگاه آمادهٔ بازبینی است.');};state.recorder.start();state.recording=true;$('recordBtn').classList.add('recording');$('recordBtn').textContent='■';toast('ضبط آغاز شد؛ برای پایان دوباره دکمه را بزنید.');}catch(e){toast('دسترسی به میکروفون داده نشد.');}}
function callNotice(kind){toast(kind+' تا راه‌اندازی سرور صدور توکن LiveKit فعال نیست.');}
function shareLocation(){if(!navigator.geolocation){toast('موقعیت مکانی پشتیبانی نمی‌شود.');return;}toast('در انتظار اجازه موقعیت مکانی…');navigator.geolocation.getCurrentPosition(pos=>{const lat=pos.coords.latitude.toFixed(5),lon=pos.coords.longitude.toFixed(5),url='https://maps.google.com/?q='+lat+','+lon;addBubble('موقعیت مکانی: '+url);toast('پیوند ساخته شد؛ هنوز برای مخاطب ارسال نشده است.');},()=>toast('دسترسی موقعیت رد شد یا دریافت موقعیت ممکن نشد.'),{enableHighAccuracy:true,timeout:12000});}
function loadTheme(){if(localStorage.getItem('gaop-theme')==='light')document.body.classList.add('light');}
$('loginTab').addEventListener('click',()=>setAuthMode('login'));$('signupTab').addEventListener('click',()=>setAuthMode('signup'));$('authSubmit').addEventListener('click',submitAuth);$('authPassword').addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();});$('verifyOtpBtn').addEventListener('click',verifyPhoneOtp);
$('accountBtn').addEventListener('click',async()=>{if(!client)return;await client.auth.signOut();showAuth();authMessage('از حساب خارج شدید.');});
$('newChatBtn').addEventListener('click',openModal);$('startChatBtn').addEventListener('click',openModal);$('createChatBtn').addEventListener('click',()=>{const name=$('newContactName').value.trim();if(!name){toast('نام یا شناسهٔ مخاطب را وارد کنید.');return;}beginChat(name);});$('cancelModal').addEventListener('click',closeModal);$('modalClose').addEventListener('click',closeModal);$('modalBackdrop').addEventListener('click',e=>{if(e.target===$('modalBackdrop'))closeModal();});$('sendBtn').addEventListener('click',sendDraft);$('messageInput').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendDraft();}});$('fileBtn').addEventListener('click',()=>$('fileInput').click());$('imageBtn').addEventListener('click',()=>{$('fileInput').accept='image/*,video/*';$('fileInput').click();});$('fileInput').addEventListener('change',e=>showFile(e.target.files[0]));$('recordBtn').addEventListener('click',toggleRecording);$('locationBtn').addEventListener('click',shareLocation);$('audioCallBtn').addEventListener('click',()=>callNotice('تماس صوتی'));$('videoCallBtn').addEventListener('click',()=>callNotice('تماس تصویری'));$('detailsBtn').addEventListener('click',()=>toast('جزئیات مخاطب پس از اتصال پیام‌رسان نمایش داده می‌شود.'));$('themeBtn').addEventListener('click',()=>{document.body.classList.toggle('light');localStorage.setItem('gaop-theme',document.body.classList.contains('light')?'light':'dark');});
async function loadConversations(){/* messaging integration follows after auth validation */}
async function init(){loadTheme();if(!client){authMessage('اتصال Supabase در دسترس نیست.',true);return;}const {data:{session}}=await client.auth.getSession();if(session){showApp(session.user);await loadConversations();}else showAuth();client.auth.onAuthStateChange((event,session)=>{if(session&&event==='SIGNED_IN')showApp(session.user);if(!session&&event==='SIGNED_OUT')showAuth();});if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});}
init();
})();