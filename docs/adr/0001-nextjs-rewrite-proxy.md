# ADR 0001: The web app reaches the API through a Next.js rewrite proxy

- Status: accepted
- Date: 2026-12-26, rewrite type changed on 2026-12-27

## Context

The web app (Next.js) and the API (NestJS) are separate applications. Sign-in uses a server-side
session in a `__Host-sid` cookie (HttpOnly, Secure, SameSite=Lax, 8 hours). The API refuses
cross-origin writes in two places: Nest's `enableCsrfProtection()` and `@nestjs/authentication`.

## Decision

- A `beforeFiles` rewrite sends `/api/:path*` to the API and drops the `/api` prefix, so the API's
  routes stay as they are. (The NestJS recipe sets a global prefix instead.)
- `beforeFiles` runs before Next.js looks at its own pages, so `/api` always belongs to the API.
  The recipe uses `fallback`, which lets route handlers under `/api` answer first. This app has
  none, and its pages live under `app/[lang]` (`/id/...`, `/en/...`), where `fallback` does not
  work (see Evidence).
- The browser sends every data-changing request through `/api`. Server Components only read.
- Server Actions and Route Handlers do not change data in the API: a request from the Next.js
  server carries neither `Origin` nor `Sec-Fetch-Site`, so the API's CSRF check lets it through.
- `trustProxy` stays off until a trusted proxy or load balancer in front of Next.js supplies the
  client address. When turned on, it names the trusted addresses (such as `'loopback'`), never
  `true` or a number.
- The web origin is not added to `trustedOrigins` for now. If it ever is, it goes in both
  `AuthenticationModule.forRoot` and `enableCsrfProtection`.

## Alternative considered

The browser calls the API directly, with CORS. Rejected: the API needs changes, and sign-in breaks
when the web app and the API are on different sites, such as two subdomains of `vercel.app` or
`onrender.com` (both are on the Public Suffix List).

## Evidence

Run in a sandbox, not on a real deployment: Next.js 16.5.3 (`next build`, `next start`), the API
built from commit db57b16, PostgreSQL 18.7, headless Chromium for browser checks, curl for header
and address checks.

### Proxy and direct calls

| Check | Proxy | Direct |
| --- | --- | --- |
| API changes needed | none | CORS, and the web origin in `trustedOrigins` |
| Sign-up, cookie, `/me` | works, with the API on another site than the page | works on the same site (another port); across sites the cookie is not stored and `/me` is 401 |
| Server Component reads the session | works | works on localhost, 401 across sites |
| Sign-in, second sign-in, sign-out | 200, then a new cookie, then 204 and `/me` 401 | not tested |
| Forged sign-out form from two other origins | 403 | not tested |

The forged request from the same site (another port) carried the session cookie: the CSRF check
refused it, not SameSite.

### Client address and rate limit (proxy)

- With `trustProxy` off, the API sees the Next.js server's address for every visitor. After five
  wrong passwords from one client, another client got 429 for the same email.
- Next.js added no `X-Forwarded-For` and forwarded a client's own header unchanged. With
  `trustProxy: 'loopback'` and no trusted proxy in front, 12 attempts, each with a new fake
  address, never got 429.
- Header `fake, real`, as an appending proxy would send it: `true` took the fake address (also for
  a request sent straight to the API), `'loopback'` took the real one, and `1` trusted nothing:
  `NodeAdapter` ignores hop counts, unlike Express. An AWS Application Load Balancer appends by
  default.

### `trustedOrigins`: requests with `Origin` but no `Sec-Fetch-Site`, through the proxy

| Web origin listed in | Sign-in | Sign-out |
| --- | --- | --- |
| nowhere | 403 | 403 |
| the auth module only | 403 | 403 |
| `enableCsrfProtection` only | 403 | 204, but the session stays alive |
| both | 200 | 204, session ended |

Current browsers send `Sec-Fetch-Site` on HTTPS and localhost (Chrome 76+, Edge 79+, Firefox 90+,
Safari 16.4+), so they pass without any listing. Over plain HTTP on a network address, which is
what a phone opening the laptop's server would use, Chromium sent only `Origin` and sign-up got 403. With the origin listed it got 201, but the Secure cookie was not stored and `/me` stayed
401. Testing on a phone therefore needs HTTPS.

### Rewrite type with language folders (2026-12-27)

With a page at `app/[lang]/bookings` and a stand-in API (`next build`, `next start`):

| Rewrite | `GET /api/bookings` |
| --- | --- |
| `fallback` | answered by the page, with `lang` = `api`; the API never sees it |
| `fallback`, `dynamicParams = false` | reaches the API only if the page is built ahead of time |
| `beforeFiles` | reaches the API |

The web app with `beforeFiles`, against the API and PostgreSQL 18.7: under `next start`,
`/api/health` is 200, `/api/bookings` is the API's own 404 and a cross-site sign-out is 403. Sign-in,
sign-out and the session read by a Server Component work in headless Chromium under `next start`
and `next dev`.

## Consequences

- One origin: no CORS, and one session cookie serves pages and API.
- `/api` is reserved: a page or route handler under `app/api` would never be reached.
- Rate limiting is not ready for a public deployment: the limit per email and address acts per
  email (anyone can lock a user out for the window), sign-up has no limit, and a limit per address
  cannot be built yet. To be solved for the chosen platform.
- From the NestJS recipe: the rewrite target is read at `next build`; a request body over 10 MB or
  a response slower than 30 seconds fails with 500 unless the limit is raised (relevant to
  transfer proof uploads, US4); a page that fetches without reading cookies may be rendered at
  build time.

## Not tested

Browsers on the development machine, Firefox, Safari, HTTPS, a real deployment or load balancer,
IPv6.

## References

- https://docs.nestjs.com/recipes/nextjs
- https://docs.nestjs.com/http/performance#node-adapter-options
- https://docs.nestjs.com/security/rate-limiting#proxies
- https://web.dev/articles/fetch-metadata
- https://docs.aws.amazon.com/elasticloadbalancing/latest/application/x-forwarded-headers.html
- `@nestjs/platform-node` 12.6.3, `adapters/configured-request.js` (how `trustProxy` is read)
- `next` 16.5.3, `dist/docs/app/api-reference/config/next-config-js/rewrites.md` (order of routes)
