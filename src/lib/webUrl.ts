import { Capacitor } from '@capacitor/core';

// Public web app. Links in emails must point here when sent from the native
// apps, whose own origin (capacitor://localhost) cannot be opened from an email.
const PUBLIC_WEB_APP_ORIGIN = 'https://app.buddybetes.com';

export const webAppUrl = (path: string): string => {
  const origin = Capacitor.isNativePlatform() ? PUBLIC_WEB_APP_ORIGIN : window.location.origin;
  return `${origin}${path}`;
};
