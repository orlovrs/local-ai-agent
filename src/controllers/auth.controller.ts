import { APIRequestContext } from '@playwright/test';
import { ApiClient, ResponseWrapper } from '../client/api-client';

export class AuthController {
  constructor(private request: APIRequestContext) {}

  createToken(username: string, password: string): ResponseWrapper {
    return ApiClient.given(this.request)
      .header('Content-Type', 'application/json')
      .body({ username, password })
      .when()
      .post('/auth');
  }
}
