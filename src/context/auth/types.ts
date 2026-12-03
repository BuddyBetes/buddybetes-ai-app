
import { Session, User } from '@supabase/supabase-js';

export interface AuthContextProps {
  session: Session | null;
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string) => Promise<{ error: Error | null; user: User | null }>;
  signOut: () => Promise<void>;
  hasCompletedOnboarding: boolean;
  /** True while the signed-in user's onboarding status is still being fetched */
  onboardingStatusLoading: boolean;
  setHasCompletedOnboarding: (value: boolean) => void;
  isPasswordRecovery: boolean;
  isSignupInProgress: boolean;
  /** Signed in anonymously (iOS guest mode, see lib/guestMode) */
  isGuest: boolean;
  /** Starts an anonymous guest session; throws if Supabase refuses */
  startGuestSession: () => Promise<void>;
}
