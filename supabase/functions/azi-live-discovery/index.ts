import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { RoomServiceClient } from "npm:livekit-server-sdk@2.20.1";

const allowedOrigins = new Set([
  "https://azizullahezati27-bot.github.io",
  "http://localhost:5500",
  "http://127.0.0.1:5500",
]);
const corsHeaders = (origin: string | null) => ({
  "Access-Control-Allow-Origin": !origin || origin === "null" ? "*" :
    allowedOrigins.has(origin) ? origin : "https://azizullahezati27-bot.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Vary": "Origin",
});
const reply = (body: unknown, status = 200, origin: string | null = null) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(origin) });
  if (req.method !== "GET") return reply({ error: "روش درخواست پشتیبانی نمی‌شود." }, 405, origin);
  try {
    const authorization = req.headers.get("Authorization") ?? "";
    if (!authorization.startsWith("Bearer ")) {
      return reply({ error: "برای دیدن پخش‌های زنده ابتدا وارد حساب شوید." }, 401, origin);
    }
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const livekitUrl = Deno.env.get("LIVEKIT_URL");
    const apiKey = Deno.env.get("LIVEKIT_API_KEY");
    const apiSecret = Deno.env.get("LIVEKIT_API_SECRET");
    if (!supabaseUrl || !anonKey) return reply({ error: "تنظیمات احراز هویت سرور کامل نیست." }, 503, origin);
    if (!livekitUrl || !apiKey || !apiSecret) {
      return reply({ error: "سرویس پخش زنده هنوز در Secrets سرور تنظیم نشده است." }, 503, origin);
    }
    const supabase = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return reply({ error: "نشست کاربری معتبر نیست؛ دوباره وارد شوید." }, 401, origin);

    const serviceUrl = livekitUrl.replace(/^wss:/, "https:").replace(/^ws:/, "http:");
    const service = new RoomServiceClient(serviceUrl, apiKey, apiSecret);
    const result = await service.listRooms();
    const rooms = (result.rooms ?? [])
      .filter((room) => room.name.startsWith("azi-live-") && (room.numParticipants ?? 0) > 0)
      .map((room) => ({
        roomCode: room.name.slice("azi-live-".length),
        participantCount: room.numParticipants ?? 0,
      }))
      .filter((room) => /^[a-f0-9]{32}$/.test(room.roomCode));
    return reply({ rooms }, 200, origin);
  } catch (error) {
    console.error("azi-live-discovery error", error);
    return reply({ error: "فهرست پخش‌های زنده از سرور دریافت نشد." }, 500, origin);
  }
});
