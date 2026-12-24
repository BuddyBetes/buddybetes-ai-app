import { supabase } from '@/integrations/supabase/client';
import { REVIEW_EMAIL } from '@/lib/features';
import { SendCodeResult, VerifyCodeResult } from './types';
import { unsubscribeDevice } from '@/services/pushService';

/** Supabase's own minimum gap between two emails to one address. */
const RESEND_WAIT_SECONDS = 60;

const WRONG_CODE = 'That code is wrong or has expired. Check the latest email, or send a new code.';

/** Without a status the request never reached the server. */
const failed = (action: string, status?: number) =>
  status
    ? `We couldn’t ${action} right now. Try again in a few minutes.`
    : `We couldn’t ${action}. Check your connection and try again.`;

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

    console.error('Sending the code failed:', error.status, error.code ?? error.name, error.message);
    if (error.status === 429) {
      return { ok: false, message: 'Too many codes were requested. Try again in a few minutes.' };
    }
    if (error.code === 'email_address_invalid' || error.code === 'validation_failed') {
      return { ok: false, message: 'Check the email address and try again.' };
    }
    return { ok: false, message: failed('send the code', error.status) };
  };

  const verifyReviewCode = async (code: string): Promise<VerifyCodeResult> => {
    const { data, error } = await supabase.functions.invoke('review-sign-in', { body: { code } });
    if (error) {
      const status = error.context?.status;
      return { ok: false, message: status === 403 ? WRONG_CODE : failed('check the code', status) };
    }
    const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: data.tokenHash, type: 'email' });
    return verifyError ? { ok: false, message: failed('check the code', verifyError.status) } : { ok: true };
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
    return { ok: false, message: failed('check the code', error.status) };
  };

  const signOut = async () => {
    // Reminders on this device stop with the session
    void unsubscribeDevice().catch(error => console.error('Error stopping reminders:', error));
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
