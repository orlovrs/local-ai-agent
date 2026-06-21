import { test } from '../../fixtures/api.fixture';

test.describe('GET /booking', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
  });

  test('returns 200 with an array of booking objects', async ({ api }) => {
    await api.booking.getAllBookings()
      .statusCode.is(200)
      .json.hasProperty('length').notNull();
  });

  test('first item has a bookingid', async ({ api }) => {
    await api.booking.getAllBookings()
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').isNumber();
  });
});
