import { APIRequestContext } from '@playwright/test';
import { ApiClient, ResponseWrapper } from '../client/api-client';

export class HealthCheckController {
  constructor(private request: APIRequestContext) {}

  ping(): ResponseWrapper {
    return ApiClient.given(this.request).when().get('/ping');
  }
}
