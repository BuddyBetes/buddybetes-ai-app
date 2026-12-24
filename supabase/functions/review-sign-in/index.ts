import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

/**
 * Lets app store reviewers sign in to one account with a fixed code, because they
 * can't open the emailed codes. The code is the REVIEW_CODE secret (6 digits).
 * Delete that secret to turn this off.
 *
 * Someone could guess a 6-digit code, so keep only made-up data in this account.
 */

/** Keep in step with REVIEW_EMAIL in src/lib/features.ts. */
const REVIEW_EMAIL = "review@buddybetes.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const reviewCode = Deno.env.get("REVIEW_CODE")?.trim() ?? "";
    if (!/^\d{6}$/.test(reviewCode)) {
      console.error("REVIEW_CODE is missing or isn't 6 digits");
      return reply(503, { error: "Review sign-in is off" });
    }

    const { code } = await req.json();
    if (code !== reviewCode) {
      // Slows down guessing
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return reply(403, { error: "Wrong code" });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Sends no email. Creates the account if a reviewer deleted it.
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "magiclink",
      email: REVIEW_EMAIL,
    });
    if (error) throw error;

    // A fixed code must never open an admin account.
    const { data: roles, error: rolesError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    if (rolesError) throw rolesError;
    if (roles.some(({ role }) => role === "admin")) {
      console.error("The review account is an admin, so review sign-in is blocked");
      return reply(503, { error: "Review sign-in is off" });
    }

    return reply(200, { tokenHash: data.properties.hashed_token });
  } catch (error) {
    console.error("Review sign-in failed:", error);
    return reply(500, { error: "Review sign-in failed" });
  }
});
