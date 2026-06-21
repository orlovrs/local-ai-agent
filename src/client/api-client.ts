import { APIRequestContext, APIResponse, expect } from '@playwright/test';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface SpecData {
  headers: Record<string, string>;
  body?: unknown;
  params: Record<string, string | number | boolean>;
}

export class ApiClient {
  static given(request: APIRequestContext): RequestSpecBuilder {
    return new RequestSpecBuilder(request);
  }
}

export class RequestSpecBuilder {
  private data: SpecData = { headers: {}, params: {} };

  constructor(private request: APIRequestContext) {}

  header(name: string, value: string): this {
    this.data.headers[name] = value;
    return this;
  }

  headers(values: Record<string, string>): this {
    Object.assign(this.data.headers, values);
    return this;
  }

  body(data: unknown): this {
    this.data.body = data;
    return this;
  }

  queryParam(name: string, value: string | number | boolean): this {
    this.data.params[name] = value;
    return this;
  }

  when(): RequestSender {
    return new RequestSender(this.request, { ...this.data, headers: { ...this.data.headers }, params: { ...this.data.params } });
  }
}

export class RequestSender {
  constructor(
    private request: APIRequestContext,
    private data: SpecData,
  ) {}

  get(url: string): ResponseWrapper {
    return this.send('GET', url);
  }

  post(url: string): ResponseWrapper {
    return this.send('POST', url);
  }

  put(url: string): ResponseWrapper {
    return this.send('PUT', url);
  }

  patch(url: string): ResponseWrapper {
    return this.send('PATCH', url);
  }

  delete(url: string): ResponseWrapper {
    return this.send('DELETE', url);
  }

  private send(method: Method, url: string): ResponseWrapper {
    const promise = this.request.fetch(url, {
      method,
      headers: this.data.headers,
      params: this.data.params,
      data: this.data.body,
    });
    return new ResponseWrapper(promise);
  }
}

export class ResponseWrapper {
  private cached?: APIResponse;
  private parsedBody?: unknown;
  private assertions: Array<(res: APIResponse) => Promise<void>> = [];
  private assertionsRun = false;
  private resolvedCache?: ResolvedResponse;

  constructor(private responsePromise: Promise<APIResponse>) {}

  private async resolved(): Promise<APIResponse> {
    if (!this.cached) {
      this.cached = await this.responsePromise;
    }
    return this.cached;
  }

  private async runAssertions(): Promise<ResolvedResponse> {
    const res = await this.resolved();
    if (!this.parsedBody) {
      this.parsedBody = await res.json().catch(() => undefined);
    }
    if (!this.assertionsRun) {
      for (const fn of this.assertions) {
        await fn(res);
      }
      this.assertionsRun = true;
    }
    if (!this.resolvedCache) {
      this.resolvedCache = new ResolvedResponse(res.status(), this.parsedBody, res);
    }
    return this.resolvedCache;
  }

  async expectStatus(code: number): Promise<this> {
    await this.runAssertions();
    expect(this.cached!.status()).toBe(code);
    return this;
  }

  async body<T = unknown>(): Promise<T> {
    await this.runAssertions();
    return this.resolvedCache!.body<T>();
  }

  async extract<T = unknown>(path: string): Promise<T> {
    await this.runAssertions();
    const value = path.split('.').reduce((acc: unknown, key) => (acc as Record<string, unknown>)?.[key], this.parsedBody);
    return value as T;
  }

  async text(): Promise<string> {
    await this.runAssertions();
    return this.cached!.text();
  }

  async asResponse(): Promise<APIResponse> {
    await this.runAssertions();
    return this.cached!;
  }

  addAssertion(fn: (res: APIResponse) => Promise<void>): void {
    this.assertions.push(fn);
  }

  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.runAssertions().then(onfulfilled, onrejected);
  }

  get statusCode(): StatusCodeBlock {
    return new StatusCodeBlock(this);
  }

  get json(): JsonBlock {
    return new JsonBlock(this);
  }

  withSize(expected: number): ResponseWrapper {
    this.addAssertion(async (res) => {
      const body = await res.json();
      expect(body).toHaveProperty('length');
      expect((body as { length: number }).length).toBe(expected);
    });
    return this;
  }
}

export class ResolvedResponse {
  statusCode: ResolvedStatusCodeBlock;
  json: ResolvedJsonBlock;

  constructor(
    private status: number,
    private responseBody: unknown,
    private raw: APIResponse,
  ) {
    this.statusCode = new ResolvedStatusCodeBlock(status, this);
    this.json = new ResolvedJsonBlock(responseBody, this);
  }

  async expectStatus(code: number): Promise<this> {
    expect(this.status).toBe(code);
    return this;
  }

  async body<T = unknown>(): Promise<T> {
    return this.responseBody as T;
  }

  async extract<T = unknown>(path: string): Promise<T> {
    const value = path.split('.').reduce((acc: unknown, key) => (acc as Record<string, unknown>)?.[key], this.responseBody);
    return value as T;
  }

  async text(): Promise<string> {
    return this.raw.text();
  }

  async asResponse(): Promise<APIResponse> {
    return this.raw;
  }

  withSize(expected: number): ResolvedResponse {
    expect(this.responseBody).toHaveProperty('length');
    expect((this.responseBody as { length: number }).length).toBe(expected);
    return this;
  }
}

export class StatusCodeBlock {
  constructor(private parent: ResponseWrapper) {}

  is(expected: number): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      expect(res.status()).toBe(expected);
    });
    return this.parent;
  }
}

export class JsonBlock {
  constructor(private parent: ResponseWrapper) {}

  isArray(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
    });
    return this.parent;
  }

  hasProperty(name: string): JsonPropertyBlock {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(body).toHaveProperty(name);
    });
    return new JsonPropertyBlock(this.parent, name);
  }

  get each(): EachItemBlock {
    return new EachItemBlock(this.parent);
  }
}

export class EachItemBlock {
  constructor(private parent: ResponseWrapper) {}

  hasProperty(name: string): EachPropertyBlock {
    return new EachPropertyBlock(this.parent, name);
  }
}

export class EachPropertyBlock {
  constructor(
    private parent: ResponseWrapper,
    private property: string,
  ) {}

  withValue(expected: unknown): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect((item as Record<string, unknown>)[this.property]).toEqual(expected);
      }
    });
    return this.parent;
  }

  notNull(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect((item as Record<string, unknown>)[this.property]).not.toBeNull();
        expect((item as Record<string, unknown>)[this.property]).not.toBeUndefined();
      }
    });
    return this.parent;
  }

  isNumber(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect(typeof (item as Record<string, unknown>)[this.property]).toBe('number');
      }
    });
    return this.parent;
  }

  isString(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect(typeof (item as Record<string, unknown>)[this.property]).toBe('string');
      }
    });
    return this.parent;
  }

  isBoolean(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect(typeof (item as Record<string, unknown>)[this.property]).toBe('boolean');
      }
    });
    return this.parent;
  }

  isArray(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(body)).toBe(true);
      for (const item of body as unknown[]) {
        expect(Array.isArray((item as Record<string, unknown>)[this.property])).toBe(true);
      }
    });
    return this.parent;
  }

  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.parent.then(onfulfilled, onrejected);
  }
}

export class JsonPropertyBlock {
  constructor(
    private parent: ResponseWrapper,
    private property: string,
  ) {}

  private resolve(body: unknown): unknown {
    return this.property.split('.').reduce((acc: unknown, key) => (acc as Record<string, unknown>)?.[key], body);
  }

  hasProperty(name: string): JsonPropertyBlock {
    const nested = `${this.property}.${name}`;
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      const value = this.resolve(body);
      expect(value).toHaveProperty(name);
    });
    return new JsonPropertyBlock(this.parent, nested);
  }

  withValue(expected: unknown): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      const value = this.resolve(body);
      expect(value).toEqual(expected);
    });
    return this.parent;
  }

  notNull(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      const value = this.resolve(body);
      expect(value).not.toBeNull();
      expect(value).not.toBeUndefined();
    });
    return this.parent;
  }

  isNumber(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(typeof this.resolve(body)).toBe('number');
    });
    return this.parent;
  }

  isString(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(typeof this.resolve(body)).toBe('string');
    });
    return this.parent;
  }

  isBoolean(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(typeof this.resolve(body)).toBe('boolean');
    });
    return this.parent;
  }

  isArray(): ResponseWrapper {
    this.parent.addAssertion(async (res) => {
      const body = await res.json();
      expect(Array.isArray(this.resolve(body))).toBe(true);
    });
    return this.parent;
  }

  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: any) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.parent.then(onfulfilled, onrejected);
  }
}

export class ResolvedStatusCodeBlock {
  constructor(
    private code: number,
    private parent: ResolvedResponse,
  ) {}

  is(expected: number): ResolvedResponse {
    expect(this.code).toBe(expected);
    return this.parent;
  }
}

export class ResolvedJsonBlock {
  constructor(
    private body: unknown,
    private parent: ResolvedResponse,
  ) {}

  isArray(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    return this.parent;
  }

  hasProperty(name: string): ResolvedJsonPropertyBlock {
    expect(this.body).toHaveProperty(name);
    return new ResolvedJsonPropertyBlock(this.body as Record<string, unknown>, name, this.parent);
  }

  get each(): ResolvedEachItemBlock {
    return new ResolvedEachItemBlock(this.body, this.parent);
  }
}

export class ResolvedEachItemBlock {
  constructor(
    private body: unknown,
    private parent: ResolvedResponse,
  ) {}

  hasProperty(name: string): ResolvedEachPropertyBlock {
    return new ResolvedEachPropertyBlock(this.body, name, this.parent);
  }
}

export class ResolvedEachPropertyBlock {
  constructor(
    private body: unknown,
    private property: string,
    private parent: ResolvedResponse,
  ) {}

  withValue(expected: unknown): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect((item as Record<string, unknown>)[this.property]).toEqual(expected);
    }
    return this.parent;
  }

  notNull(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect((item as Record<string, unknown>)[this.property]).not.toBeNull();
      expect((item as Record<string, unknown>)[this.property]).not.toBeUndefined();
    }
    return this.parent;
  }

  isNumber(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect(typeof (item as Record<string, unknown>)[this.property]).toBe('number');
    }
    return this.parent;
  }

  isString(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect(typeof (item as Record<string, unknown>)[this.property]).toBe('string');
    }
    return this.parent;
  }

  isBoolean(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect(typeof (item as Record<string, unknown>)[this.property]).toBe('boolean');
    }
    return this.parent;
  }

  isArray(): ResolvedResponse {
    expect(Array.isArray(this.body)).toBe(true);
    for (const item of this.body as unknown[]) {
      expect(Array.isArray((item as Record<string, unknown>)[this.property])).toBe(true);
    }
    return this.parent;
  }
}

export class ResolvedJsonPropertyBlock {
  constructor(
    private body: Record<string, unknown>,
    private property: string,
    private parent: ResolvedResponse,
  ) {}

  hasProperty(name: string): ResolvedJsonPropertyBlock {
    const value = this.body[this.property];
    expect(value).toHaveProperty(name);
    return new ResolvedJsonPropertyBlock(value as Record<string, unknown>, name, this.parent);
  }

  withValue(expected: unknown): ResolvedResponse {
    expect(this.body[this.property]).toEqual(expected);
    return this.parent;
  }

  notNull(): ResolvedResponse {
    expect(this.body[this.property]).not.toBeNull();
    expect(this.body[this.property]).not.toBeUndefined();
    return this.parent;
  }

  isNumber(): ResolvedResponse {
    expect(typeof this.body[this.property]).toBe('number');
    return this.parent;
  }

  isString(): ResolvedResponse {
    expect(typeof this.body[this.property]).toBe('string');
    return this.parent;
  }

  isBoolean(): ResolvedResponse {
    expect(typeof this.body[this.property]).toBe('boolean');
    return this.parent;
  }

  isArray(): ResolvedResponse {
    expect(Array.isArray(this.body[this.property])).toBe(true);
    return this.parent;
  }
}
