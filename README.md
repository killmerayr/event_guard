# Event Guard

Event Guard is a React SPA with an Express REST API and a MySQL database.

## Docker startup

1. Copy `.env.example` to `.env` and replace all placeholder credentials and API keys.
2. Set `CLIENT_URL` to the frontend's public origin. The Compose file requires the email and Windy credentials even if those integrations are not used.
3. Start the stack with `docker compose up --build`.
4. Open `https://localhost:5443` for the local Compose frontend. The browser may ask you to trust the development certificate in `certs/`.

The schema and seed data in `database/database.sql` are applied when MySQL initializes an empty data volume. To recreate a development database, stop the stack and remove only its named `db_data` volume after confirming that its data can be discarded.

The initial map locations are seeded with placeholder capacity and area values (`1` each) and a Low threat level. Update these values and mark venues open or closed in Data management before using them operationally.

## Local development

- API: `cd api/server && npm install && npm start`
- SPA: `cd client && npm install && npm run dev`

Configure the API environment variables from `.env.example`; for the Vite client, `client/.env.example` uses the same-origin `/api/v1` proxy path intended for the Docker/nginx setup.

## Checks

- API smoke test: `cd api/server && npm test`
- Client smoke test: `cd client && npm test`
- Client production build: `cd client && npm run build`

See [SECURITY.md](./SECURITY.md) for authentication, token storage, CSRF, XSS, and password-handling notes.
