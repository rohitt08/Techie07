/**
 * Runtime secrets bound via `wrangler secret put` in production or `.dev.vars` locally.
 * Augmenting Wrangler's generated `Env` keeps binding definitions (`DB`, `ARCHIVES_BUCKET`, `vars`)
 * strictly managed by `wrangler types` without duplicating config bindings.
 */
interface Env {
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  LOCAL_SIGNING_SECRET?: string;
  ALLOW_DEV_MOCK_PAYMENTS?: string;
}
