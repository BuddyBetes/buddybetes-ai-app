import { supabase } from '@/integrations/supabase/client';
import { REVIEW_EMAIL } from '@/lib/features';
import { SendCodeResult, VerifyCodeResult } from './types';

/** Supabase's own minimum gap between two emails to one address. */
const RESEND_WAIT_SECONDS = 60;

const WRONG_CODE = 'That code is wrong or has expired. Check the latest email, or send a new code.';
const CHECK_FAILED = 'We couldn’t check the code. Check your connection and try again.';

const isReviewEmail = (email: string) => email.toLowerCase() === REVIEW_EMAIL;

export function useAuthOperations() {
  const sendCode = async (
    email: string,
    { createAccount }: { createAccount: boolean }
  ): Promise<SendCodeResult> => {
    if (isReviewEmail(email)) return { ok: true, waitSeconds: RESEND_WAIT_SECONDS };

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: createAccount },
    });

    if (!error) return { ok: true, waitSeconds: RESEND_WAIT_SECONDS };

    // No account with this email. The screen looks the same either way, so it
    // doesn't tell someone else who uses a diabetes app.
    if (!createAccount && error.code === 'otp_disabled') {
      return { ok: true, waitSeconds: RESEND_WAIT_SECONDS };
    }

    // "you can only request this after 42 seconds": the last code still works.
    const wait = error.message.match(/after (\d+) second/);
    if (wait) return { ok: true, waitSeconds: Number(wait[1]) };

    console.error('Sending the code failed:', error.code ?? error.name);
    if (error.status === 429) {
      return { ok: false, message: 'Too many codes were requested. Try again in a few minutes.' };
    }
    if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
      return { ok: false, message: 'Check the email address and try again.' };
    }
    return { ok: false, message: 'We couldn’t send the code. Check your connection and try again.' };
  };

  const verifyReviewCode = async (code: string): Promise<VerifyCodeResult> => {
    const { data, error } = await supabase.functions.invoke('review-sign-in', { body: { code } });
    if (error) {
      return { ok: false, message: error.context?.status === 403 ? WRONG_CODE : CHECK_FAILED };
    }
    const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: data.tokenHash, type: 'email' });
    return verifyError ? { ok: false, message: CHECK_FAILED } : { ok: true };
  };

  const verifyCode = async (email: string, code: string): Promise<VerifyCodeResult> => {
    if (isReviewEmail(email)) return verifyReviewCode(code);

    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    if (!error) return { ok: true };

    if (error.code === 'otp_expired') {
      return { ok: false, message: WRONG_CODE };
    }
    console.error('Checking the code failed:', error.code ?? error.name);
    if (error.status === 429) {
      return { ok: false, message: 'Too many tries. Wait a few minutes, then try again.' };
    }
    return { ok: false, message: CHECK_FAILED };
  };

  const signOut = async () => {
    try {
      // Set a timeout to force logout if Supabase doesn't respond
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Logout timeout')), 5000)
      );
      
      await Promise.race([
        supabase.auth.signOut(),
        timeoutPromise
      ]);
    } catch (error) {
      console.error('Sign out error:', error);
      // Force clear local session even if signOut fails
      localStorage.removeItem('sb-zjqiikollqinafveesvo-auth-token');
      window.location.href = '/signin';
    }
  };

  return { sendCode, verifyCode, signOut };
}
