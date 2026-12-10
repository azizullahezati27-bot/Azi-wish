import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { AccessToken } from "npm:livekit-server-sdk@2.20.1";

const allowedOrigins = new Set([
  "https://azizullahezati27-bot.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
const corsHeaders = (origin: string | null) => {
  // Android WebView / file-based app shells can send no Origin or Origin: null.
  // Wildcard is safe here because valid Supabase JWT authentication is still required.
  const allowOrigin = !origin || origin === "null"
    ? "*"
    : allowedOrigins.has(origin)
      ? origin
      : "https://azizullahezati27-bot.github.io";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "POST") return reply({ error: "روش درخواست پشتیبانی نمی‌شود." }, 405, origin);

  try {
    const authorization = req.headers.get("Authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) return reply({ error: "برای ورود به پخش زنده ابتدا وارد حساب شوید." }, 401, origin);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const livekitApiKey = Deno.env.get("LIVEKIT_API_KEY");
    const livekitApiSecret = Deno.env.get("LIVEKIT_API_SECRET");
    if (!supabaseUrl || !anonKey) return reply({ error: "تنظیمات احراز هویت سرور کامل نیست." }, 503, origin);
    if (!livekitUrl || !livekitApiKey || !livekitApiSecret) return reply({ error: "کلیدهای LiveKit هنوز در Secrets سرور ثبت نشده‌اند." }, 503, origin);

    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return reply({ error: "نشست کاربری معتبر نیست؛ دوباره وارد شوید." }, 401, origin);

    const body = await req.json().catch(() => ({}));
    const roomCode = typeof body.roomCode === "string" ? body.roomCode.trim().toLowerCase() : "";
    if (!/^[a-f0-9]{32}$/.test(roomCode)) return reply({ error: "کد اتاق معتبر نیست." }, 400, origin);

    const isHost = user.app_metadata?.live_host === true;
    if (body.role === "host" && !isHost) return reply({ error: "حساب شما هنوز مجوز میزبانی پخش زنده ندارد." }, 403, origin);

    const token = new AccessToken(livekitApiKey, livekitApiSecret, {
      identity: user.id, name: "AZi Wish member", ttl: "5m",
    });
    token.addGrant({
      roomJoin: true, room: "azi-live-" + roomCode,
      canPublish: isHost && body.role === "host",
      canSubscribe: true,
      canPublishData: isHost && body.role === "host",
      roomAdmin: isHost && body.role === "host",
    });
    return reply({
      serverUrl: livekitUrl, token: await token.toJwt(),
      role: isHost && body.role === "host" ? "host" : "viewer",
      roomCode, expiresInSeconds: 300,
    }, 200, origin);
  } catch (error) {
    console.error("azi-live-token error", error);
    return reply({ error: "ساخت دسترسی پخش زنده ناموفق شد." }, 500, origin);
  }
});