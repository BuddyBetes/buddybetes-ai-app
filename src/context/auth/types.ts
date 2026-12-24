
import { Session, User } from '@supabase/supabase-js';

export type SendCodeResult =
  | { ok: true; /** Seconds until another code can be requested. */ waitSeconds: number }
  | { ok: false; message: string };

export type VerifyCodeResult = { ok: true } | { ok: false; message: string };

export interface AuthContextProps {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  /** Emails a 6-digit code. With `createAccount`, a new address gets an account. */
  sendCode: (email: string, options: { createAccount: boolean }) => Promise<SendCodeResult>;
  /** Checks the code. When it's right, Supabase starts the session. */
  verifyCode: (email: string, code: string) => Promise<VerifyCodeResult>;
  /** Only for the app store review account (`REVIEW_EMAIL`). */
  signInForReview: (password: string) => Promise<VerifyCodeResult>;
  signOut: () => Promise<void>;
  hasCompletedOnboarding: boolean;
  setHasCompletedOnboarding: (value: boolean) => void;
}
