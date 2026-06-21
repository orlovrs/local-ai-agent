# AGENTS.md

## Stack

Node.js + TypeScript + Playwright (API-only, no browsers).

## Commands

| Action | Command |
|--------|---------|
| Run all tests | `npm test` |
| Run a single test file | `npx playwright test src/tests/path-to-file.test.ts` |
| Run tests matching a grep pattern | `npm run test:single -- "pattern"` |
| Typecheck only | `npx tsc --noEmit` |

Playwright test runner compiles `.ts` files natively — no build step needed before testing.

## Structure

```
config/              — service configs (base URLs, credentials)
src/
  client/api-client.ts    — fluent REST-assured-like client (given/when)
  controllers/            — request builders per domain (health-check, auth, booking)
  fixtures/api.fixture.ts — Playwright fixture wiring controllers to request context
  tests/                  — test files (*.test.ts)
playwright.config.ts — timeouts, headers, uses config/ for baseURL
tsconfig.json        — strict checks, ES2022 target
```

Default target is `restful-booker.herokuapp.com`. Update `config/booking-service.config.ts` to point at a different API or change credentials.

## Test conventions

Import from `../fixtures/api.fixture` — this provides the `api` fixture with all controllers wired to Playwright's `request` context.

```typescript
import { test } from '../fixtures/api.fixture';
import { CREDENTIALS } from '../../config/booking-service.config';
```

Every endpoint call uses the **fluent chain** pattern with `await` at the start:

```typescript
await api.auth.createToken(CREDENTIALS.username, CREDENTIALS.password)
  .statusCode.is(200)
  .json.hasProperty('token').notNull();
```

Do NOT `await` the endpoint call separately — the whole chain is one expression. The chain is thenable and runs deferred assertions when awaited.

Terminal extraction (after assertions run):
- `.extract<T>(path)` — extract a JSON value by dot-path (e.g. `.extract<number>('bookingid')`)
- `.body<T>()` — extract full parsed body as `T`

Available chain methods:
- `.statusCode.is(expected)` — assert response status
- `.json.isArray()` — assert body is an array
- `.json.hasProperty(name)` — assert JSON property exists
- `.json.hasProperty(name).notNull()` — assert property is not null
- `.json.hasProperty(name).withValue(val)` — assert property value
- `.json.hasProperty(name).hasProperty(nested)` — dive into nested property (e.g. `.hasProperty('0').hasProperty('bookingid')`)
- `.json.hasProperty(name).isNumber()` — assert property is a number
- `.json.hasProperty(name).isString()` — assert property is a string
- `.json.hasProperty(name).isBoolean()` — assert property is a boolean
- `.json.hasProperty(name).isArray()` — assert property is an array
- `.json.each.hasProperty(name).withValue(val)` — assert every array item has property with value
- `.json.each.hasProperty(name).notNull()` — assert every item's property is not null
- `.json.each.hasProperty(name).isNumber()` — assert every item's property is a number
- `.withSize(n)` — assert body length (arrays, strings)

## Controllers

Each controller wraps requests to a domain endpoint. Methods return `ResponseWrapper` (thenable) so the fluent chain can be appended:

```typescript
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
```

Keep controller methods simple — headers, body, endpoint. All assertion logic belongs in the test chain.

## Fixture

The `api` fixture (`src/fixtures/api.fixture.ts`) instantiates all controllers with the test-scoped `request` context. Each test gets fresh controllers. Export `expect` from the fixture file for consistency.

## Gotchas

- `.idea/` is ignored by the root `.gitignore`. If you recreate `.gitignore`, remember to keep that entry.
- No browsers are installed — this project is API-only. Running a browser test will fail.
- `beforeAll` gets its own `request` fixture scoped to that hook. Tests get a fresh one — controllers must be created per-scope, never shared.
