# NOURISH API

REST API for the NOURISH meal planner: accounts, onboarding profile, weekly meal plan and grocery list.

**Stack:** Node.js, Express 5, PostgreSQL, bcrypt passwords, JWT auth and Zod validation. Login and register are rate-limited.

## First-time setup

The database runs in Docker, separately from any PostgreSQL already installed on your Mac.

1. **Configure the server.** Copy the example settings, then edit `.env`. Choose a password for the `nourish` database user (letters and numbers only) and put it in `DATABASE_URL`. If `JWT_SECRET` is still a placeholder, set it to a long random string, for example from `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`. The `.env` file is already in `.gitignore`.

   ```bash
   cp .env.example .env   # skip if .env already exists
   ```

   `DATABASE_URL` should look like `postgres://nourish:<password>@localhost:5433/nourish`.

2. **Start the database.** Open Docker Desktop first, then run:

   ```bash
   ./scripts/start-db.sh
   ```

   This creates a Postgres 18 container called `nourish-db` using the password from `.env`. It's only reachable from this Mac, on port 5433, and its data lives in the Docker volume `nourish-pgdata`. The container starts again whenever Docker Desktop is running.

3. **Install the dependencies and start the API.**

   ```bash
   npm install
   npm run dev       # restarts on file changes; applies migrations at startup
   ```

   The API runs at `http://localhost:4000/api`. To check it: `curl http://localhost:4000/api/health`

**Useful database commands:**
- `docker exec -it nourish-db psql -U nourish` opens a SQL shell.
- `docker stop nourish-db` stops the database.
- `docker rm -f nourish-db && docker volume rm nourish-pgdata` deletes it, data included.

**Using your own PostgreSQL instead:** `scripts/setup-db.sql` creates the role and database. Run it as the `postgres` superuser, then point `DATABASE_URL` at port 5432.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and restarts it when files change |
| `npm run build` | Compiles to `dist/` for production |
| `npm start` | Starts the compiled API (run `npm run build` first) |
| `npm run migrate` | Applies any new `src/migrations/*.sql` files |
| `npm test` | Runs the API tests against an in-memory Postgres (no database needed) |
| `npm run typecheck` | Type-checks the code |

## Deploying

The API ships as a Docker image (`Dockerfile`). It applies new migrations when it starts, then serves. It reads these settings from the environment:

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `JWT_SECRET` | Random string, at least 32 characters. Keep it secret. Changing it signs everyone out. |
| `PORT` | Port to listen on (default 4000; hosts usually set it) |
| `CORS_ORIGINS` | Comma-separated addresses of the web app allowed to call the API. Native apps don't need this. |
| `TRUST_PROXY` | Number of proxies in front of the API: `1` on Render and similar hosts, so the login rate limit applies to each real client, not to the host's proxy |
| `AUTH_ATTEMPTS_PER_15_MIN` | Login and sign-up attempts allowed per address per 15 minutes (default 20). Set it higher in your local `.env` so the browser tests aren't blocked. |

To try the production image locally against the Docker database:

```bash
docker build -t nourish-api .
docker run --rm -p 4100:4100 --env-file .env -e PORT=4100 \
  -e DATABASE_URL="$(grep ^DATABASE_URL= .env | cut -d= -f2- | sed 's/@localhost:/@host.docker.internal:/')" nourish-api
```

The full walkthrough for Render, the web app and the phone apps is in [../docs/DEPLOYMENT.md](../docs/DEPLOYMENT.md).

## API

All bodies are JSON. Errors look like `{ "error": "Message you can show the user" }`.

Every route except `/auth/*` and `/health` needs the header `Authorization: Bearer <token>`.

| Method and path | Body | Response |
|---|---|---|
| `POST /api/auth/register` | `{ name, email, password }` (password at least 8 characters) | `201 { token, user, profile: null }`; `409` if the email is taken |
| `POST /api/auth/login` | `{ email, password }` | `{ token, user, profile }`; `401` if the email or password is wrong |
| `GET /api/me` | | `{ user, profile }` |
| `PUT /api/profile` | `{ goal, diet, mealsPerDay, calorieTarget }` | the saved profile |
| `GET /api/plan?from=YYYY-MM-DD&to=YYYY-MM-DD` | | `{ plan: { "2026-12-24": { breakfast: entry, ... } } }` (at most 62 days) |
| `PUT /api/plan/:date/:meal` | `{ kind: "recipe", recipeId }` or `{ kind: "custom", name, calories, protein, carbs, fat }` | the saved entry |
| `DELETE /api/plan/:date/:meal` | | `204` |
| `GET /api/grocery/:week` | | `{ ticks: [itemId], items: [{ id, name, quantity, category }] }` |
| `PUT /api/grocery/:week/ticks/:itemId` | | `204` (tick an item) |
| `DELETE /api/grocery/:week/ticks/:itemId` | | `204` (untick an item) |
| `DELETE /api/grocery/:week/ticks` | | `204` (untick everything for the week) |
| `POST /api/grocery/:week/items` | `{ id, name, quantity?, category }` | `201` (the user's own item; `id` is created on the device) |
| `DELETE /api/grocery/items/:id` | | `204` |
| `GET /api/health` | | `{ ok: true }` |

**Values:**
- `:week` is the date of that week's Monday.
- `:meal` is one of `breakfast`, `lunch`, `dinner` or `snack`.
- Item ids such as `gen:eggs` must be URL-encoded.
- Tokens last 7 days.
