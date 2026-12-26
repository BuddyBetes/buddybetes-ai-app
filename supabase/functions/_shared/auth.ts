// Shared sign-in check for functions that only signed-in users may call.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};

/**
 * Returns a 401 response to send back, or null when the caller is a signed-in user.
 * Call it after the OPTIONS check and before reading the body.
 *
 * The dashboard's "Verify JWT" setting can't replace this check, because it accepts the public
 * anon key that ships in the app. Supabase Auth rejects that key: it doesn't belong to a user.
 */
export async function rejectSignedOut(req: Request): Promise<Response | null> {
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

  if (token) {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const { data, error } = await supabase.auth.getUser(token);
    if (data?.user && !error) return null;
    console.error("Sign-in check failed:", error?.message ?? "no user");
  }

  return new Response(JSON.stringify({ error: "Sign in to use this feature" }), { status: 401, headers });
}
