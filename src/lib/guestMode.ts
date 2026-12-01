import { Capacitor } from '@capacitor/core';
import type { User } from '@supabase/supabase-js';

/**
 * iOS opens straight into the app: with no session, it signs in anonymously
 * (Supabase anonymous sign-ins) instead of showing the sign-in screen. The
 * guest gets a real user id, so their logs, AI consent and App Store purchases
 * all work, and they can attach an email later to keep the same account.
 *
 * Requires Supabase → Authentication → Sign In / Providers → "Allow anonymous
 * sign-ins". If it is off, the app falls back to the sign-in screen.
 */
export const guestModeEnabled = (): boolean => Capacitor.getPlatform() === 'ios';

export const isGuestUser = (user: User | null | undefined): boolean => user?.is_anonymous === true;

// Set when someone signs out of a real account, so the next launch shows the
// sign-in screen instead of quietly starting a new guest session.
const PREFER_SIGN_IN_KEY = 'buddybetes.preferSignIn';

export const prefersSignIn = (): boolean => {
  try {
    return localStorage.getItem(PREFER_SIGN_IN_KEY) === 'true';
  } catch {
    return false;
  }
};

export const setPrefersSignIn = (value: boolean) => {
  try {
    if (value) localStorage.setItem(PREFER_SIGN_IN_KEY, 'true');
    else localStorage.removeItem(PREFER_SIGN_IN_KEY);
  } catch {
    // Storage unavailable; the only effect is which screen the next launch shows
  }
};

// An upgraded guest confirms their email first and chooses a password after
// (Supabase requires that order). This remembers who still has to finish.
const PENDING_PASSWORD_KEY = 'buddybetes.pendingPasswordFor';

export const pendingPasswordFor = (): string | null => {
  try {
    return localStorage.getItem(PENDING_PASSWORD_KEY);
  } catch {
    return null;
  }
};

export const setPendingPasswordFor = (userId: string | null) => {
  try {
    if (userId) localStorage.setItem(PENDING_PASSWORD_KEY, userId);
    else localStorage.removeItem(PENDING_PASSWORD_KEY);
  } catch {
    // Without storage the reminder is skipped; Forgot password still works
  }
};
