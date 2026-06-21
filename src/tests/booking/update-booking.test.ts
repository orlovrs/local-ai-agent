import { test } from '../../fixtures/api.fixture';
import { CREDENTIALS } from '../../../config/booking-service.config';

const originalBooking = {
  firstname: `Put_Original_${Date.now()}`,
  lastname: `Put_Original_${Date.now()}`,
  totalprice: 300,
  depositpaid: true,
  bookingdates: { checkin: '2025-09-01', checkout: '2025-09-10' },
  additionalneeds: 'Original',
};

const updatedBooking = {
  firstname: `Put_Updated_${Date.now()}`,
  lastname: `Put_Updated_${Date.now()}`,
  totalprice: 500,
  depositpaid: false,
  bookingdates: { checkin: '2026-01-01', checkout: '2026-01-15' },
  additionalneeds: 'Updated',
};

let bookingId: number;

test.describe('PUT /booking/:id', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    bookingId = await api.booking.createBooking(originalBooking).statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');
  });

  test('updates all fields and persists changes', async ({ api }) => {
    const token = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
    await api.booking.updateBooking(bookingId, updatedBooking, token)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(updatedBooking.firstname)
      .json.hasProperty('lastname').withValue(updatedBooking.lastname)
      .json.hasProperty('totalprice').withValue(updatedBooking.totalprice)
      .json.hasProperty('depositpaid').withValue(updatedBooking.depositpaid)
      .json.hasProperty('bookingdates').hasProperty('checkin').withValue(updatedBooking.bookingdates.checkin)
      .json.hasProperty('bookingdates').hasProperty('checkout').withValue(updatedBooking.bookingdates.checkout)
      .json.hasProperty('additionalneeds').withValue(updatedBooking.additionalneeds);

    await api.booking.getBookingById(bookingId)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(updatedBooking.firstname)
      .json.hasProperty('lastname').withValue(updatedBooking.lastname)
      .json.hasProperty('totalprice').withValue(updatedBooking.totalprice)
      .json.hasProperty('depositpaid').withValue(updatedBooking.depositpaid)
      .json.hasProperty('bookingdates').hasProperty('checkin').withValue(updatedBooking.bookingdates.checkin)
      .json.hasProperty('bookingdates').hasProperty('checkout').withValue(updatedBooking.bookingdates.checkout)
      .json.hasProperty('additionalneeds').withValue(updatedBooking.additionalneeds);
  });

  test('returns 403 without auth token', async ({ api }) => {
    await api.booking.updateBooking(bookingId, updatedBooking, '')
      .statusCode.is(403);
  });

  test('returns 405 for non-existent id', async ({ api }) => {
    const token = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
    await api.booking.updateBooking(0, updatedBooking, token)
      .statusCode.is(405);
  });
});
