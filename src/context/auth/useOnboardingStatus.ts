
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function useOnboardingStatus(userId: string | undefined, isPasswordRecovery: boolean) {
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  // The user whose status hasCompletedOnboarding holds. Until it matches the
  // signed-in user the status is unknown, and routes must wait instead of
  // treating the default `false` as "send to onboarding".
  const [checkedUserId, setCheckedUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setHasCompletedOnboarding(false);
      setCheckedUserId(null);
      return;
    }
    if (isPasswordRecovery) return;

    let cancelled = false;

    const checkOnboardingStatus = async () => {
      let completed = false;
      try {
        // Admins don't need to complete onboarding
        const { data: isAdmin, error: adminError } = await supabase.rpc('is_admin', {
          _user_id: userId,
        });

        if (adminError) {
          console.error('Error checking admin status:', adminError);
        } else if (isAdmin) {
          completed = true;
        }

        if (!completed) {
          const { data, error } = await supabase
            .from('health_data')
            .select('completed_onboarding')
            .eq('user_id', userId)
            .maybeSingle();

          if (error) {
            console.error('Error checking onboarding status:', error);
          } else {
            completed = data?.completed_onboarding || false;
          }
        }
      } catch (error) {
        console.error('Error checking onboarding status:', error);
      }

      // Ignore the answer if the user changed while it was loading
      if (cancelled) return;
      setHasCompletedOnboarding(completed);
      setCheckedUserId(userId);
    };

    checkOnboardingStatus();
    return () => {
      cancelled = true;
    };
  }, [userId, isPasswordRecovery]);

  // Computed during render so the first render after sign-in already waits
  const onboardingStatusLoading = !!userId && !isPasswordRecovery && checkedUserId !== userId;

  // Completing onboarding sets the status for the current user directly
  const markOnboarding = (value: boolean) => {
    setHasCompletedOnboarding(value);
    if (userId) setCheckedUserId(userId);
  };

  return {
    hasCompletedOnboarding: onboardingStatusLoading ? false : hasCompletedOnboarding,
    onboardingStatusLoading,
    setHasCompletedOnboarding: markOnboarding,
  };
}
