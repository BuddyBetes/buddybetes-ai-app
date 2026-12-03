import { Capacitor } from '@capacitor/core';

/**
 * The iOS app ships without any subscription or payment features for now:
 * no upgrade prompts, premium badges, paywalls, pricing or payment screens.
 * Apple only allows digital purchases through In-App Purchase, and that
 * (RevenueCat, src/lib/purchases.ts) is on hold.
 *
 * To bring App Store subscriptions back, set this to true and finish the
 * RevenueCat setup (codemagic.yaml "revenuecat" group).
 */
export const IOS_SUBSCRIPTIONS_ENABLED = false;

/** Whether this build may show anything about premium, upgrading or paying. */
export const subscriptionsEnabled = (): boolean =>
  Capacitor.getPlatform() !== 'ios' || IOS_SUBSCRIPTIONS_ENABLED;
