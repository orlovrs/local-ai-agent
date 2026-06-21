import { test } from '../../fixtures/api.fixture';

const newBooking = {
  firstname: `NameFilter_Alice_${Date.now()}`,
  lastname: `NameFilter_Brown_${Date.now()}`,
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2025-06-01', checkout: '2025-06-10' },
}
let newBookingId: number;

test.describe('GET /booking — filter by name', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    newBookingId = await api.booking.createBooking(newBooking).statusCode.is(200)
        .json.hasProperty('bookingid').isNumber()
        .extract<number>('bookingid');
  });

  test('returns bookings matching firstname', async ({ api }) => {
    await api.booking.getBookings({ firstname: newBooking.firstname })
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });

  test('returns bookings matching lastname', async ({ api }) => {
    await api.booking.getBookings({ lastname: newBooking.lastname })
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });

  test('returns bookings matching both firstname and lastname', async ({ api }) => {
    await api.booking.getBookings({
      firstname: newBooking.firstname,
      lastname: newBooking.lastname
    })
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });

  test('returns empty array for unknown firstname', async ({ api }) => {
    await api.booking.getBookings({ firstname: 'zzz_nonexistent_unknown' })
      .statusCode.is(200)
      .json.isArray().withSize(0);
  });
});
