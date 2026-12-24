-- One-time local setup. Run as the postgres superuser:
--   /Library/PostgreSQL/18/bin/psql -h localhost -U postgres -f scripts/setup-db.sql
-- psql asks for the postgres password, then for a NEW password for the
-- "nourish" app user. Put that new password in server/.env (DATABASE_URL).

\prompt 'New password for the nourish database user: ' nourish_pw
CREATE ROLE nourish LOGIN PASSWORD :'nourish_pw';
CREATE DATABASE nourish OWNER nourish;
\echo 'Created role and database "nourish". Next: cp .env.example .env, set DATABASE_URL, then npm run migrate.'
