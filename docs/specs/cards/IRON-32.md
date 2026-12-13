# IRON-32: refresh token in an HttpOnly cookie

## Design

The browser never sees the refresh token. It keeps only the access token in memory. The panel's own route handlers under `src/app/api/session/` talk to the API server side:

- `POST /api/session/login`: calls `/auth/login`, sets the cookie, returns `{ accessToken, user }`.
- `POST /api/session/refresh`: reads the cookie, calls `/auth/refresh`, rotates the cookie, returns `{ accessToken, user }`.
- `POST /api/session/logout`: calls `/auth/logout` best-effort and clears the cookie (204).

On load, `AuthProvider` restores the session through `/api/session/refresh`. The legacy `ironforge:session` localStorage key is removed.

## Cookie

`ironforge_refresh`: `HttpOnly`, `Secure` (except `next dev`), `SameSite=Strict`, `Path=/api/session`, `Max-Age` 30 days. A 401 from the API on refresh, a `refreshToken: null` answer, an athlete sign-in and logout all clear it with `Max-Age=0`.

## Athlete accounts

If the API session has no `coachId`, the login handler revokes it (`/auth/logout` with the new refresh token), clears the cookie and answers `403 { error: { code: "ATHLETE_ACCOUNT" } }` with no token. The sign-in screen shows its fixed athlete message.

## Errors

`upstreamError` forwards only the API `code` and HTTP `status`, with a fixed local message and empty `details`. A network failure to the API is `502 UPSTREAM_UNAVAILABLE`.

On restore, only a 401 means signed out (the admin layout redirects to `/signin`). A 429, 5xx or network failure keeps the user on the page with a "Tentar de novo" retry state.

## Refresh single-flight

The API treats a reused refresh token as theft and revokes the whole family, so a token must be sent once.

1. Browser, per tab: every renewal (mount restore and 401 retry) goes through `refreshOnce` in `shared/lib/api/client.ts`. One in-flight promise, so React Strict Mode double mount and concurrent 401s send one request.
2. Browser, across tabs: `refreshOnce` runs inside `navigator.locks.request("ironforge-refresh", ...)` when the Web Locks API exists. Tabs queue, and the next tab sends the cookie the previous one already rotated.
3. Server: the refresh handler keeps an in-memory map keyed by the SHA-256 of the cookie value. It holds the in-flight promise and its result for 10 seconds, so two requests carrying the same cookie get the same rotated pair and set the same new cookie. A rejected refresh leaves the map at once, so a retry is possible.

Sign-out is broadcast on `BroadcastChannel("ironforge-session")` with the message `signed-out`. The other tabs clear their in-memory session and go to `/signin` without calling the API again.

## Origin rule

Every session route requires an `Origin` header equal to the full configured `PANEL_ORIGIN` (scheme, host and port, compared as `new URL(PANEL_ORIGIN).origin`). `Host` and `X-Forwarded-Host` are never read. If `PANEL_ORIGIN` is unset, `next dev` falls back to `http://localhost:3000` and every other environment rejects all requests.

## Caller IP

The API rate-limits `/auth/login` and `/auth/refresh` at 20/min per `request.ip`. Every panel call now comes from the Next server, so the handlers forward the caller IP as `X-Forwarded-For`. The leftmost `x-forwarded-for` entry is written by the client and never trusted. `PANEL_TRUSTED_PROXY_HOPS` (integer, default 0) is the number of proxies in front of the panel; the client IP is the entry at index `length - hops` of the comma-split list, the one appended by the outermost trusted proxy. With hops 0, or fewer entries than hops, no header is forwarded. `x-real-ip` is not read. The panel never makes one up. Every upstream call (login, refresh, logout) aborts after 10 s, and so does the browser's refresh under its Web Lock; a timeout on restore shows the retry screen, and a non-401 refresh failure mid-session keeps the session.

## Deployment requirements

- `PANEL_ORIGIN` on the panel: the public origin, for example `https://painel.ironforge.app`. Without it, production rejects every session request.
- `PANEL_TRUSTED_PROXY_HOPS` on the panel: production must set it to the number of proxies in front of the panel. Left at 0, no IP is forwarded and every coach shares one rate-limit bucket.
- `TRUSTED_PROXIES` on the API (`ironforge-api/src/shared/config/env.ts`, passed to Fastify `trustProxy`): it must include the panel server's address or subnet. Otherwise the API ignores the forwarded IP and every coach shares one rate-limit bucket. Never set it to trust every proxy.

## Limits

- The server single-flight lives in process memory. It only covers a single panel instance. With several instances or serverless isolates, two requests with the same cookie can reach different instances and trip reuse detection. Scaling out needs a shared store (for example Redis with the same key and TTL) or sticky sessions.
- Without Web Locks support, tabs are not serialized. The server single-flight still absorbs same-cookie races within 10 seconds.

## Tests

`src/app/api/session/session-routes.test.ts`, `src/context/AuthContext.test.tsx`, `src/shared/lib/msw/auth-handlers.test.ts`.
