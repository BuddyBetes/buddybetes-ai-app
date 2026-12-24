// Set to true to bring back the paywall, the "Upgrade to Premium" card and the subscription page.
// While this is false, every feature is open to everyone.
export const PAYMENTS_ENABLED: boolean = false;

/**
 * App store reviewers can't open our emailed codes, so this one address asks for a
 * password on the sign-in page. It's a normal Supabase account with no extra access.
 */
export const REVIEW_EMAIL = 'review@buddybetes.com';
