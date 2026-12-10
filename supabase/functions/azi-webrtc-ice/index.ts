import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}
function encodeBase64(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  let publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!publishableKey) {
    try {
      const keys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}");
      publishableKey = keys.default || "";
    } catch {
      publishableKey = "";
    }
  }
  if (!authorization || !supabaseUrl || !publishableKey) return json({ error: "Unauthorized" }, 401);

  const token = authorization.toLowerCase().startsWith("bearer ") ? authorization.slice(7).trim() : authorization.trim();
  if (!token) return json({ error: "Unauthorized" }, 401);
  const supabase = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: "Bearer " + token } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user || user.is_anonymous) return json({ error: "A verified AZi account is required." }, 401);

  const body = await req.json().catch(() => ({}));
  const conversationId = typeof body.conversationId === "string" ? body.conversationId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversationId)) {
    return json({ error: "A valid private conversation is required." }, 400);
  }
  const { data: conversation, error: conversationError } = await supabase
    .from("direct_conversations")
    .select("user_a,user_b")
    .eq("id", conversationId)
    .maybeSingle();
  if (conversationError || !conversation ||
      (conversation.user_a !== user.id && conversation.user_b !== user.id)) {
    return json({ error: "You are not a member of this private conversation." }, 403);
  }

  const stunUrls = (Deno.env.get("STUN_URLS") || "stun:stun.l.google.com:19302,stun:stun1.l.google.com:19302")
    .split(",").map(value => value.trim()).filter(Boolean);
  const iceServers: Array<Record<string, unknown>> = stunUrls.length ? [{ urls: stunUrls }] : [];
  const turnUrls = (Deno.env.get("TURN_URLS") || "").split(",").map(value => value.trim()).filter(Boolean);
  const sharedSecret = Deno.env.get("TURN_SHARED_SECRET") || "";
  let turnConfigured = false;

  // Coturn REST API: short-lived credentials; the shared secret stays server-side.
  if (turnUrls.length && sharedSecret) {
    const expiresAt = Math.floor(Date.now() / 1000) + 3600;
    const username = String(expiresAt) + ":" + user.id;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(sharedSecret),
      { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(username));
    iceServers.push({ urls: turnUrls, username, credential: encodeBase64(new Uint8Array(signature)) });
    turnConfigured = true;
  }
  return json({ iceServers, turnConfigured, credentialExpiresAt: turnConfigured ? Math.floor(Date.now() / 1000) + 3600 : null });
});