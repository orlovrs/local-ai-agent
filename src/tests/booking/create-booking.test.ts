import { test, expect } from '../../fixtures/api.fixture';

const bookingData = {
  firstname: `PostBooking_Alice_${Date.now()}`,
  lastname: `PostBooking_Brown_${Date.now()}`,
  totalprice: 250,
  depositpaid: false,
  bookingdates: { checkin: '2025-08-01', checkout: '2025-08-15' },
  additionalneeds: 'Lunch',
};

test.describe('POST /booking', () => {
  test.beforeAll(async ({ api }) => {
    await api.healthCheck.ping().statusCode.is(201);
  });

  test('creates a booking with all fields', async ({ api }) => {
    await api.booking.createBooking(bookingData)
      .statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .json.hasProperty('booking').hasProperty('firstname').withValue(bookingData.firstname)
      .json.hasProperty('booking').hasProperty('lastname').withValue(bookingData.lastname)
      .json.hasProperty('booking').hasProperty('totalprice').withValue(bookingData.totalprice)
      .json.hasProperty('booking').hasProperty('depositpaid').withValue(bookingData.depositpaid)
      .json.hasProperty('booking').hasProperty('bookingdates').hasProperty('checkin').withValue(bookingData.bookingdates.checkin)
      .json.hasProperty('booking').hasProperty('bookingdates').hasProperty('checkout').withValue(bookingData.bookingdates.checkout)
      .json.hasProperty('booking').hasProperty('additionalneeds').withValue(bookingData.additionalneeds);
  });

  test('creates duplicate booking with different id', async ({ api }) => {
    const id1 = await api.booking.createBooking(bookingData)
      .statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');

    const id2 = await api.booking.createBooking(bookingData)
      .statusCode.is(200)
      .json.hasProperty('bookingid').isNumber()
      .extract<number>('bookingid');

    expect(id1).not.toBe(id2);
  });

  test('returns 500 for empty body', async ({ api }) => {
    await api.booking.createBooking({} as any)
      .statusCode.is(500);
  });
});
