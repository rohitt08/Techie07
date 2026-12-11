import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-plugin';

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          ALLOW_DEV_MOCK_PAYMENTS: 'true',
          LOCAL_SIGNING_SECRET: 'vitest-hmac-secret-key',
        },
      },
    }),
  ],
});
