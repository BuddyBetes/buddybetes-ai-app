import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

// Called every 5 minutes by the "send-log-reminders" cron job, and by the app for the public key.
// Extra calls are harmless: claim_due_log_reminders() hands out each reminder once.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Endpoints come from the browser, so only send to the known push services
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.apple\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

const isPushEndpoint = (endpoint: string) => {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && PUSH_HOSTS.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
};

const toBase64Url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const fromBase64Url = (value: string) =>
  Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (char) => char.charCodeAt(0));

/** VAPID_KEY is a P-256 private key as JWK JSON. */
const loadKey = async () => {
  const secret = Deno.env.get("VAPID_KEY");
  if (!secret) throw new Error("VAPID_KEY is not configured");
  const { kty, crv, x, y, d } = JSON.parse(secret);
  const privateKey = await crypto.subtle.importKey(
    "jwk",
    { kty, crv, x, y, d },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const publicKey = toBase64Url(new Uint8Array([4, ...fromBase64Url(x), ...fromBase64Url(y)]));
  return { privateKey, publicKey };
};

type Key = Awaited<ReturnType<typeof loadKey>>;

/** Sends an empty push. The words are in the app's public/push-sw.js. Returns the push service's status. */
const sendPush = async (endpoint: string, key: Key): Promise<number> => {
  const encode = (value: unknown) => toBase64Url(new TextEncoder().encode(JSON.stringify(value)));
  const unsigned = [
    encode({ typ: "JWT", alg: "ES256" }),
    encode({
      aud: new URL(endpoint).origin,
      exp: Math.floor(Date.now() / 1000) + 60 * 60,
      sub: "https://app.buddybetes.com",
    }),
  ].join(".");
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key.privateKey,
    new TextEncoder().encode(unsigned),
  );
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `vapid t=${unsigned}.${toBase64Url(new Uint8Array(signature))}, k=${key.publicKey}`,
      // A reminder that can't be delivered within an hour is no longer useful
      TTL: "3600",
      Urgency: "high",
      Topic: "log-reminder",
    },
    signal: AbortSignal.timeout(10000),
  });
  await response.body?.cancel();
  return response.status;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { action } = await req.json().catch(() => ({}));
    const key = await loadKey();
    if (action === "public-key") return json({ publicKey: key.publicKey });

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );
    const { data: due, error } = await supabaseAdmin.rpc("claim_due_log_reminders");
    if (error) throw error;

    const results = await Promise.all(
      (due ?? []).map(async ({ endpoint }: { endpoint: string }) => {
        if (!isPushEndpoint(endpoint)) return "failed";
        try {
          const status = await sendPush(endpoint, key);
          if (status === 404 || status === 410) {
            // The person turned reminders off or removed the app
            await supabaseAdmin.from("push_subscriptions").delete().eq("endpoint", endpoint);
            return "removed";
          }
          if (status >= 400) console.error("Push service answered", status);
          return status < 400 ? "sent" : "failed";
        } catch (error) {
          console.error("Push failed:", error instanceof Error ? error.message : "unknown error");
          return "failed";
        }
      }),
    );

    const count = (outcome: string) => results.filter((result) => result === outcome).length;
    return json({ sent: count("sent"), removed: count("removed"), failed: count("failed") });
  } catch (error) {
    console.error("Error in send-log-reminders:", error instanceof Error ? error.message : JSON.stringify(error));
    return json({ error: "Reminders are not available right now" }, 500);
  }
});
