import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
const allowedOrigins=new Set(["https://azizullahezati27-bot.github.io","http://localhost:5500","http://127.0.0.1:5500"]);
const corsHeaders=(origin:string|null)=>({
 "Access-Control-Allow-Origin":!origin||origin==="null"?"*":allowedOrigins.has(origin)?origin:"https://azizullahezati27-bot.github.io",
 "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type",
 "Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"
});
const reply=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{
 status,headers:{...corsHeaders(origin),"Content-Type":"application/json","Cache-Control":"no-store"}
});
function toBase64(bytes:Uint8Array):string{let binary="";for(const byte of bytes)binary+=String.fromCharCode(byte);return btoa(binary)}
async function createTurnCredential(username:string,secret:string):Promise<string>{
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-1"},false,["sign"]);
 return toBase64(new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(username))));
}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("Origin");
 if(req.method==="OPTIONS")return new Response("ok",{headers:corsHeaders(origin)});
 if(req.method!=="POST")return reply({error:"روش درخواست پشتیبانی نمی‌شود."},405,origin);
 try{
  const authorization=req.headers.get("Authorization")??"";
  if(!authorization.startsWith("Bearer "))return reply({error:"برای تماس ابتدا وارد حساب شوید."},401,origin);
  const supabaseUrl=Deno.env.get("SUPABASE_URL"),anonKey=Deno.env.get("SUPABASE_ANON_KEY");
  const turnUrlsRaw=Deno.env.get("TURN_URLS")??"",turnSecret=Deno.env.get("TURN_SHARED_SECRET")??"";
  if(!supabaseUrl||!anonKey)return reply({error:"تنظیمات احراز هویت سرور کامل نیست."},503,origin);
  if(!turnUrlsRaw||!turnSecret)return reply({error:"سرویس TURN هنوز پیکربندی نشده است؛ مدیر باید TURN_URLS و TURN_SHARED_SECRET را در Supabase ثبت کند."},503,origin);
  const turnUrls=turnUrlsRaw.split(",").map(v=>v.trim()).filter(Boolean);
  if(!turnUrls.length||turnUrls.some(url=>!/^turns?:/i.test(url)))return reply({error:"نشانی‌های TURN معتبر نیستند."},503,origin);
  const supabase=createClient(supabaseUrl,anonKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user)return reply({error:"نشست کاربری معتبر نیست؛ دوباره وارد شوید."},401,origin);
  const body=await req.json().catch(()=>({}));
  const conversationId=typeof body.conversationId==="string"?body.conversationId:"";
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId))return reply({error:"شناسهٔ گفتگوی خصوصی معتبر نیست."},400,origin);
  const {data:conversation,error:conversationError}=await supabase.from("direct_conversations").select("user_a,user_b").eq("id",conversationId).maybeSingle();
  if(conversationError||!conversation||(conversation.user_a!==user.id&&conversation.user_b!==user.id))return reply({error:"شما عضو این گفتگوی خصوصی نیستید."},403,origin);
  const expiresAt=Math.floor(Date.now()/1000)+3600,username=expiresAt+":"+user.id;
  const credential=await createTurnCredential(username,turnSecret);
  return reply({iceServers:[
   {urls:["stun:stun.l.google.com:19302","stun:stun1.l.google.com:19302"]},
   {urls:turnUrls,username,credential}
  ],expiresAt,credentialType:"temporary"},200,origin);
 }catch(error){console.error("azi-call-ice-config error",error);return reply({error:"ساخت اعتبارنامهٔ امن تماس ناموفق شد."},500,origin)}
});
