# Security notes

## Authentication and token storage

The application stores its access and refresh JWTs in `HttpOnly` cookies rather than `localStorage`. JavaScript cannot directly read an `HttpOnly` cookie, which reduces token theft through injected scripts. `localStorage` is easier to use from JavaScript but any successful XSS can read and exfiltrate its contents. Cookies are sent automatically by the browser, so cookie-based authentication needs CSRF defenses.

Cookies use `SameSite=Lax`; `Secure` is enabled in production and `HttpOnly` is always enabled. The access token expires after 24 hours and the refresh token after 7 days. The refresh endpoint issues a new access token; the refresh token itself is not rotated. Logout clears the browser cookies but does not revoke a copied refresh token before its expiry.

For unsafe HTTP methods, the API rejects a supplied `Origin` that is not the configured client origin or the same origin as the API. Cookie-authenticated writes without an `Origin` are rejected. CORS is also restricted to `CLIENT_URL`. Keep the frontend and API on HTTPS in production.

## XSS protections

React escapes interpolated text by default. Do not render untrusted values with `dangerouslySetInnerHTML`; if HTML rendering is ever required, sanitize it with a maintained HTML sanitizer. The frontend nginx configuration sets a Content Security Policy that disallows inline scripts, limits resources to the application and required HTTPS integrations, and blocks framing. Review the policy whenever adding a new external integration.

## Passwords

Passwords are hashed server-side with `bcryptjs` using 10 salt rounds and a minimum length of 8 characters. Plaintext passwords are never stored. Avoid sending precomputed hashes from clients; account-creation endpoints should receive a password over HTTPS and hash it on the server.

## Deployment configuration

Copy `.env.example` to `.env`, replace every placeholder with a unique secret, and use different random values for `JWT_SECRET` and `JWT_REFRESH_SECRET`. Set `CLIENT_URL` to the exact public HTTPS frontend origin. Keep the Compose frontend bound to loopback when using a host reverse proxy, and restrict any broader bind address with a firewall. Set `DISABLE_REGISTRATION=true` when public registration is not desired. Public HTTPS must terminate at a trusted reverse proxy; do not expose the HTTP frontend directly to the internet.
