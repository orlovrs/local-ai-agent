import { test } from '../../fixtures/api.fixture';
import { CREDENTIALS } from '../../../config/booking-service.config';

const createBooking = {
  firstname: `Patch_Original_${Date.now()}`,
  lastname: `Patch_Original_${Date.now()}`,
  totalprice: 400,
  depositpaid: true,
  bookingdates: { checkin: '2025-10-01', checkout: '2025-10-10' },
  additionalneeds: 'Original',
};

let bookingId: number;

test.describe('PATCH /booking/:id', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    bookingId = await api.booking.createBooking(createBooking).statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');
  });

  test('updates a single field and persists changes', async ({ api }) => {
    const token = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
    const newName = 'Patch_Single';
    await api.booking.partialUpdateBooking(bookingId, { firstname: newName }, token)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(newName);

    await api.booking.getBookingById(bookingId)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(newName)
      .json.hasProperty('lastname').withValue(createBooking.lastname)
      .json.hasProperty('totalprice').withValue(createBooking.totalprice)
      .json.hasProperty('depositpaid').withValue(createBooking.depositpaid);
  });

  test('updates multiple fields and persists changes', async ({ api }) => {
    const token = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
    const multiUpdate = {
      firstname: 'Patch_Multi',
      lastname: 'Patch_Multi',
      totalprice: 999,
      additionalneeds: 'Multi Update',
    };
    await api.booking.partialUpdateBooking(bookingId, multiUpdate, token)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(multiUpdate.firstname)
      .json.hasProperty('lastname').withValue(multiUpdate.lastname)
      .json.hasProperty('totalprice').withValue(multiUpdate.totalprice)
      .json.hasProperty('additionalneeds').withValue(multiUpdate.additionalneeds);

    await api.booking.getBookingById(bookingId)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(multiUpdate.firstname)
      .json.hasProperty('lastname').withValue(multiUpdate.lastname)
      .json.hasProperty('totalprice').withValue(multiUpdate.totalprice)
      .json.hasProperty('depositpaid').withValue(createBooking.depositpaid)
      .json.hasProperty('bookingdates').hasProperty('checkin').withValue(createBooking.bookingdates.checkin)
      .json.hasProperty('bookingdates').hasProperty('checkout').withValue(createBooking.bookingdates.checkout)
      .json.hasProperty('additionalneeds').withValue(multiUpdate.additionalneeds);
  });

  test('returns 403 without auth token', async ({ api }) => {
    await api.booking.partialUpdateBooking(bookingId, { firstname: 'NoAuth' }, '')
      .statusCode.is(403);
  });

  test('returns 405 for non-existent id', async ({ api }) => {
    const token = await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
      .statusCode.is(200)
      .extract<string>('token');
    await api.booking.partialUpdateBooking(0, { firstname: 'Ghost' }, token)
      .statusCode.is(405);
  });
});
