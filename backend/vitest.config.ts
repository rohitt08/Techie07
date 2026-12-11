import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-plugin';

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          RAZORPAY_KEY_ID: 'rzp_test_vitest_key',
          RAZORPAY_KEY_SECRET: 'vitest_razorpay_secret',
          RAZORPAY_WEBHOOK_SECRET: 'vitest_webhook_secret',
          R2_ACCOUNT_ID: '24d64fd74166f1f7da9a2f60d1ba8f53',
          R2_ACCESS_KEY_ID: 'vitest_r2_access_key',
          R2_SECRET_ACCESS_KEY: 'vitest_r2_secret_key',
        },
      },
    }),
  ],
});
