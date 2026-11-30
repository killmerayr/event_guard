# Event Guard

Event Guard is a React SPA with an Express REST API and a MySQL database.

## Deployment with Docker Compose

1. Install Docker Engine and the Docker Compose plugin on the deployment host.
2. Copy `.env.example` to `.env`. Replace every placeholder, set `CLIENT_URL` to the exact public HTTPS origin, and use unique, randomly generated values for database and JWT secrets. Provide valid SMTP credentials and a Windy API key; both integrations are configured as required by Compose.
3. Set `DISABLE_REGISTRATION=true` unless public account registration is explicitly needed.
4. Configure a TLS reverse proxy on the host (for example, Caddy or Nginx) for the public domain. Proxy requests to `http://127.0.0.1:8080` and preserve the original `Host` and `X-Forwarded-Proto` headers. The Compose frontend binds only to loopback by default; if the reverse proxy runs in another container, set `APP_BIND_ADDRESS` to an address reachable by that proxy and restrict access with the host firewall.
5. Start the stack with `docker compose up --build -d` and check it with `docker compose ps` and `docker compose logs -f`.

The frontend is served over HTTP inside Compose; terminate public HTTPS at the reverse proxy. The API and database are not published on host ports. The schema and seed data in `database/database.sql` are applied only when MySQL initializes an empty `db_data` volume. Back up this volume before upgrades or maintenance; changing the SQL init file does not migrate an existing database. The API log files are stored in the `api_logs` volume.

The initial map locations are seeded with placeholder capacity and area values (`1` each) and a Low threat level. Update these values and mark venues open or closed in Data management before using them operationally.

## Local development

- API: `cd api/server && npm ci && npm start`
- SPA: `cd client && npm ci && npm run dev`

Configure API variables from `api/server/.env.example`; for the Vite client, `client/.env.example` uses the same-origin `/api/v1` proxy path intended for the Docker/nginx setup.

## Checks

- API smoke test: `cd api/server && npm test`
- Client smoke test: `cd client && npm test`
- Client production build: `cd client && npm run build`

See [SECURITY.md](./SECURITY.md) for authentication, token storage, CSRF, XSS, and password-handling notes.
