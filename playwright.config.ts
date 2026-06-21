import { defineConfig } from '@playwright/test';
import { BASE_URL } from './config/booking-service.config';

export default defineConfig({
  testDir: './src/tests',
  timeout: 30_000,
  retries: 0,
  use: {
    baseURL: BASE_URL,
    extraHTTPHeaders: {
      'Accept': 'application/json',
    },
  },
});
