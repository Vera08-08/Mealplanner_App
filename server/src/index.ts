import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createPool } from "./db.js";
import { migrate } from "./migrate.js";

const config = loadConfig();
const pool = createPool(config.databaseUrl);

await migrate(pool, console.log);

const app = createApp({
  db: pool,
  jwtSecret: config.jwtSecret,
  corsOrigins: config.corsOrigins,
  trustProxy: config.trustProxy,
  authAttemptsPer15Min: config.authAttemptsPer15Min,
});

// 0.0.0.0 so a phone on the same Wi-Fi can reach the API during development.
const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`NOURISH API listening on http://localhost:${config.port}/api`);
});

const shutdown = () => {
  server.close(() => pool.end().then(() => process.exit(0)));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
