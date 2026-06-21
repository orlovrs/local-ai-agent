import { test as base, expect } from '@playwright/test';
import { HealthCheckController } from '../controllers/health-check.controller';
import { AuthController } from '../controllers/auth.controller';
import { BookingController } from '../controllers/booking.controller';

interface ApiFixtures {
  api: {
    healthCheck: HealthCheckController;
    auth: AuthController;
    booking: BookingController;
  };
}

export const test = base.extend<ApiFixtures>({
  api: async ({ request }, use) => {
    await use({
      healthCheck: new HealthCheckController(request),
      auth: new AuthController(request),
      booking: new BookingController(request),
    });
  },
});

export { expect };
