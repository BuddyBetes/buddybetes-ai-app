/**
 * Remembers that a sign-in code was emailed, so the code screen is still there
 * if the phone closes the app while the person is reading the email.
 */
export type AuthMode = 'signin' | 'signup';

export interface PendingCode {
  email: string;
  mode: AuthMode;
  /** When another code can be requested (ms). */
  resendAt: number;
  /** When the emailed code stops working (ms). */
  expiresAt: number;
}

const KEY = 'pendingSignInCode';

/** Keep in step with "Email OTP Expiration" in Supabase and the text in supabase/templates. */
export const CODE_LIFETIME_MS = 10 * 60 * 1000;

export const savePendingCode = (pending: PendingCode) =>
  localStorage.setItem(KEY, JSON.stringify(pending));

export const clearPendingCode = () => localStorage.removeItem(KEY);

export const loadPendingCode = (mode: AuthMode): PendingCode | null => {
  try {
    const pending: PendingCode | null = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return pending?.mode === mode && pending.expiresAt > Date.now() ? pending : null;
  } catch {
    return null;
  }
};
