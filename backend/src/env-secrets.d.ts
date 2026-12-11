/**
 * Production runtime secrets bound via `wrangler secret put <NAME>`.
 * Never commit secret values into `wrangler.jsonc` or source code.
 */
interface Env {
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
}
