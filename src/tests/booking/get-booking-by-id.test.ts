import { test } from '../../fixtures/api.fixture';

const newBooking = {
  firstname: `GetById_Alice_${Date.now()}`,
  lastname: `GetById_Brown_${Date.now()}`,
  totalprice: 175,
  depositpaid: true,
  bookingdates: { checkin: '2025-07-01', checkout: '2025-07-10' },
  additionalneeds: 'Breakfast',
}
let newBookingId: number;

test.describe('GET /booking/:id', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
    newBookingId = await api.booking.createBooking(newBooking).statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');
  });

  test('returns full booking object for existing id', async ({ api }) => {
    await api.booking.getBookingById(newBookingId)
      .statusCode.is(200)
      .json.hasProperty('firstname').withValue(newBooking.firstname)
      .json.hasProperty('lastname').withValue(newBooking.lastname)
      .json.hasProperty('totalprice').withValue(newBooking.totalprice)
      .json.hasProperty('depositpaid').withValue(newBooking.depositpaid)
      .json.hasProperty('bookingdates').hasProperty('checkin').withValue(newBooking.bookingdates.checkin)
      .json.hasProperty('bookingdates').hasProperty('checkout').withValue(newBooking.bookingdates.checkout)
      .json.hasProperty('additionalneeds').withValue(newBooking.additionalneeds);
  });

  test('returns 404 for non-existent id', async ({ api }) => {
    await api.booking.getBookingById(0)
      .statusCode.is(404);
  });
});
