import { test } from '../../fixtures/api.fixture';

const newBooking = {
  firstname: `DatesFilter_Alice_${Date.now()}`,
  lastname: `DatesFilter_Brown_${Date.now()}`,
  totalprice: 150,
  depositpaid: true,
  bookingdates: { checkin: '2025-06-01', checkout: '2025-06-10' },
}
let newBookingId: number;

test.describe('GET /booking — filter by dates', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    newBookingId = await api.booking.createBooking(newBooking).statusCode.is(200)
        .json.hasProperty('bookingid').isNumber()
        .extract<number>('bookingid');
  });

  test('returns bookings matching checkin', async ({ api }) => {
    await api.booking.getBookings({
      firstname: newBooking.firstname,
      checkin: newBooking.bookingdates.checkin
    })
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });

  test('returns bookings matching checkout', async ({ api }) => {
    await api.booking.getBookings({
      firstname: newBooking.firstname,
      checkout: newBooking.bookingdates.checkout
    })
      .statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });

  test('returns bookings matching both checkin and checkout', async ({ api }) => {
    await api.booking.getBookings({
      firstname: newBooking.firstname,
      checkin: newBooking.bookingdates.checkin,
      checkout: newBooking.bookingdates.checkout,
    }).statusCode.is(200)
      .json.each.hasProperty('bookingid').withValue(newBookingId);
  });
});
