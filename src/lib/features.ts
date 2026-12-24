// Set to true to bring back the paywall, the "Upgrade to Premium" card and the subscription page.
// While this is false, every feature is open to everyone.
export const PAYMENTS_ENABLED: boolean = false;

/**
 * App store reviewers can't open our emailed codes, so this address uses a fixed code.
 * The `review-sign-in` edge function checks it. The code itself is never in the app.
 */
export const REVIEW_EMAIL = 'review@buddybetes.com';
