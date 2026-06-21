import { test } from '../fixtures/api.fixture';
import { CREDENTIALS } from '../../config/booking-service.config';

test.describe('POST /auth', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
  });

  test('creates a token with valid credentials', async ({ api }) => {
    await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .json.hasProperty('token').notNull();
  });

  test('returns reason with invalid credentials', async ({ api }) => {
    await api.auth.createToken(CREDENTIALS.username, 'wrongpass')
      .statusCode.is(200)
      .json.hasProperty('reason');
  });
});
