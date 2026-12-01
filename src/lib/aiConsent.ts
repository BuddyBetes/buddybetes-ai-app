import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

/**
 * Consent to send personal and health data to a third-party AI service
 * (Google Gemini). Apple guideline 5.1.2(i) requires asking before any such
 * data is shared, so every AI edge function call goes through invokeAIFunction.
 *
 * The choice is saved in the user's auth metadata so it follows the account
 * across devices. Bump the version if what is shared, or with whom, changes,
 * so everyone is asked again.
 */
export const AI_CONSENT_VERSION = 1;
const METADATA_KEY = 'ai_data_consent';

interface StoredConsent {
  granted: boolean;
  version: number;
  updated_at: string;
}

export const AI_CONSENT_REQUIRED_MESSAGE =
  'AI features need your permission to share data with our AI provider. You can allow it in Settings → Privacy & Security.';

export class AIConsentRequiredError extends Error {
  constructor() {
    super(AI_CONSENT_REQUIRED_MESSAGE);
    this.name = 'AIConsentRequiredError';
  }
}

export const isAIConsentError = (error: unknown): boolean =>
  error instanceof AIConsentRequiredError ||
  (error instanceof Error && error.message.includes(AI_CONSENT_REQUIRED_MESSAGE));

export const hasAIConsent = (user: User | null | undefined): boolean => {
  const stored = user?.user_metadata?.[METADATA_KEY] as StoredConsent | undefined;
  return stored?.granted === true && stored.version >= AI_CONSENT_VERSION;
};

export const setAIConsent = async (granted: boolean): Promise<void> => {
  const consent: StoredConsent = {
    granted,
    version: AI_CONSENT_VERSION,
    updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.auth.updateUser({ data: { [METADATA_KEY]: consent } });
  if (error) throw error;
  declinedThisSession = false;
  if (!granted) grantedThisSessionFor = null;
};

// The dialog is mounted once (AIConsentPrompt) and registers itself here, so
// hooks and plain service functions can ask for consent without React context.
type ConsentPrompt = () => Promise<boolean>;
let showPrompt: ConsentPrompt | null = null;
let pendingPrompt: Promise<boolean> | null = null;
// After "Not now", background features (like dashboard insights) should not
// keep reopening the dialog. It resets on the next app launch.
let declinedThisSession = false;

export const registerAIConsentPrompt = (prompt: ConsentPrompt) => {
  showPrompt = prompt;
  return () => {
    if (showPrompt === prompt) showPrompt = null;
  };
};

// Set when the user tapped Allow but saving it failed (e.g. offline), so they
// are not asked again for the rest of the session.
let grantedThisSessionFor: string | null = null;

export const ensureAIConsent = async (): Promise<boolean> => {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) return false;
  if (hasAIConsent(user) || grantedThisSessionFor === user.id) return true;
  if (declinedThisSession || !showPrompt) return false;

  if (!pendingPrompt) {
    pendingPrompt = showPrompt()
      .then((granted) => {
        if (granted) grantedThisSessionFor = user.id;
        else declinedThisSession = true;
        return granted;
      })
      .finally(() => {
        pendingPrompt = null;
      });
  }
  return pendingPrompt;
};

type InvokeOptions = Parameters<typeof supabase.functions.invoke>[1];

/** supabase.functions.invoke for AI functions, gated on the user's consent. */
// `any` matches supabase.functions.invoke's own default, which the callers rely on
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const invokeAIFunction = async <T = any>(functionName: string, options?: InvokeOptions) => {
  if (!(await ensureAIConsent())) {
    return { data: null, error: new AIConsentRequiredError() } as const;
  }
  return supabase.functions.invoke<T>(functionName, options);
};
