import "dotenv/config";

export type Config = {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  corsOrigins: string[];
  /** Number of proxies in front of the API (e.g. 1 on Render), so rate limits see the real client IP. */
  trustProxy: number;
};

/** Read and check settings from the environment (.env in development). */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const problems: string[] = [];

  const databaseUrl = env.DATABASE_URL ?? "";
  if (!databaseUrl || databaseUrl.includes("CHANGE_ME")) problems.push("DATABASE_URL is not set (see .env.example)");

  const jwtSecret = env.JWT_SECRET ?? "";
  if (jwtSecret.length < 32 || jwtSecret.includes("CHANGE_ME")) {
    problems.push("JWT_SECRET must be a random string of at least 32 characters");
  }

  const trustProxy = Number(env.TRUST_PROXY ?? 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0) problems.push("TRUST_PROXY must be a whole number (0 when not behind a proxy)");

  if (problems.length) {
    throw new Error(`Server configuration problem:\n  - ${problems.join("\n  - ")}`);
  }

  return {
    port: Number(env.PORT ?? 4000),
    databaseUrl,
    jwtSecret,
    corsOrigins: (env.CORS_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    trustProxy,
  };
}
