import { APIRequestContext } from '@playwright/test';
import { ApiClient, ResponseWrapper } from '../client/api-client';

export interface BookingDates {
  checkin: string;
  checkout: string;
}

export interface BookingData {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: BookingDates;
  additionalneeds?: string;
}

export interface BookingUpdateData extends Partial<BookingData> {}

export interface BookingFilter {
  firstname?: string;
  lastname?: string;
  checkin?: string;
  checkout?: string;
}

export class BookingController {
  constructor(private request: APIRequestContext) {}

  getAllBookings(): ResponseWrapper {
    return ApiClient.given(this.request).when().get('/booking');
  }

  getBookings(filter?: BookingFilter): ResponseWrapper {
    const builder = ApiClient.given(this.request);
    if (filter?.firstname) builder.queryParam('firstname', filter.firstname);
    if (filter?.lastname) builder.queryParam('lastname', filter.lastname);
    if (filter?.checkin) builder.queryParam('checkin', filter.checkin);
    if (filter?.checkout) builder.queryParam('checkout', filter.checkout);
    return builder.when().get('/booking');
  }

  getBookingById(id: number): ResponseWrapper {
    return ApiClient.given(this.request).when().get(`/booking/${id}`);
  }

  createBooking(data: BookingData): ResponseWrapper {
    return ApiClient.given(this.request)
      .header('Content-Type', 'application/json')
      .body(data)
      .when()
      .post('/booking');
  }

  updateBooking(id: number, data: BookingUpdateData, token: string): ResponseWrapper {
    return ApiClient.given(this.request)
      .header('Content-Type', 'application/json')
      .header('Cookie', `token=${token}`)
      .body(data)
      .when()
      .put(`/booking/${id}`);
  }

  partialUpdateBooking(id: number, data: BookingUpdateData, token: string): ResponseWrapper {
    return ApiClient.given(this.request)
      .header('Content-Type', 'application/json')
      .header('Cookie', `token=${token}`)
      .body(data)
      .when()
      .patch(`/booking/${id}`);
  }

  deleteBooking(id: number, token: string): ResponseWrapper {
    return ApiClient.given(this.request)
      .header('Cookie', `token=${token}`)
      .when()
      .delete(`/booking/${id}`);
  }
}
