import { Capacitor } from '@capacitor/core';
import { supabase } from '@/integrations/supabase/client';

/** 'needs-install' is an iPhone or iPad browser, where push only works from the home screen. */
export type PushSupport = 'ready' | 'needs-install' | 'unsupported';

export const getPushSupport = (): PushSupport => {
  // The Android app runs in a WebView, which has no web push
  if (Capacitor.isNativePlatform()) return 'unsupported';
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ready';
  const isAppleTouch =
    /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const isInstalled = window.matchMedia('(display-mode: standalone)').matches;
  return isAppleTouch && !isInstalled ? 'needs-install' : 'unsupported';
};

const getSubscription = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
};

/** True when this device is set up to get reminders for this account. */
export const isDeviceSubscribed = async (userId: string): Promise<boolean> => {
  if (Notification.permission !== 'granted') return false;
  const subscription = await getSubscription();
  if (!subscription) return false;
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('endpoint')
    .eq('user_id', userId)
    .eq('endpoint', subscription.endpoint)
    .maybeSingle();
  if (error) throw error;
  return !!data;
};

/** Call after notification permission is granted. */
export const subscribeDevice = async (userId: string) => {
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) throw new Error('No service worker');

  const { data, error } = await supabase.functions.invoke('send-log-reminders', { body: { action: 'public-key' } });
  if (error || !data?.publicKey) throw error ?? new Error('No public key');

  // An old subscription may belong to someone else who signed in on this device
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: data.publicKey,
  });

  const { error: saveError } = await supabase
    .from('push_subscriptions')
    .insert({ user_id: userId, endpoint: subscription.endpoint });
  if (saveError) {
    await subscription.unsubscribe();
    throw saveError;
  }
};

/** Stops reminders on this device. The server drops the dead address the next time it tries it. */
export const unsubscribeDevice = async () => {
  if (getPushSupport() !== 'ready') return;
  await (await getSubscription())?.unsubscribe();
};
