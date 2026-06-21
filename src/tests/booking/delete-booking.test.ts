import { test } from '../../fixtures/api.fixture';
import { CREDENTIALS } from '../../../config/booking-service.config';

const newBooking = {
  firstname: `Delete_Alice_${Date.now()}`,
  lastname: `Delete_Brown_${Date.now()}`,
  totalprice: 200,
  depositpaid: true,
  bookingdates: { checkin: '2025-11-01', checkout: '2025-11-10' },
  additionalneeds: 'Delete Me',
};

let authToken: string;
let bookingId: number;

test.describe('DELETE /booking/:id', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    authToken = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
  });

  test('deletes an existing booking and removes it from store', async ({ api }) => {
    bookingId = await api.booking.createBooking(newBooking).statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');

    await api.booking.deleteBooking(bookingId, authToken)
      .statusCode.is(201);

    await api.booking.getBookingById(bookingId)
      .statusCode.is(404);
  });

  test('returns 403 without auth token', async ({ api }) => {
    const id = await api.booking.createBooking(newBooking).statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');

    await api.booking.deleteBooking(id, '')
      .statusCode.is(403);
  });

  test('returns 405 for non-existent id', async ({ api }) => {
    await api.booking.deleteBooking(0, authToken)
      .statusCode.is(405);
  });
});
