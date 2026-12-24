import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";

import type { Db } from "./db.js";
import { HttpError } from "./http.js";
import { accountRoutes, authRoutes } from "./routes/account.js";
import { groceryRoutes } from "./routes/grocery.js";
import { planRoutes } from "./routes/plan.js";

export type AppOptions = {
  db: Db;
  jwtSecret: string;
  corsOrigins?: string[];
  /** bcrypt cost; 12 in production, lower in tests for speed. */
  bcryptRounds?: number;
  /** Max login/register attempts per IP per 15 minutes. */
  authAttemptsPer15Min?: number;
  /** Proxies in front of the API; see Config.trustProxy. */
  trustProxy?: number;
};

export function createApp({ db, jwtSecret, corsOrigins = [], bcryptRounds = 12, authAttemptsPer15Min = 20, trustProxy = 0 }: AppOptions) {
  const app = express();
  app.disable("x-powered-by");
  // Behind a host's load balancer every request comes from the proxy's IP; trusting
  // that many hops makes req.ip (and so the login rate limit) per real client.
  if (trustProxy) app.set("trust proxy", trustProxy);
  // JSON API used cross-origin by the Expo web build, so allow cross-origin reads.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: "100kb" }));

  app.get("/api/health", async (_req, res) => {
    await db.query("SELECT 1");
    res.json({ ok: true });
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: authAttemptsPer15Min,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many attempts. Please wait a few minutes and try again." },
  });

  app.use("/api/auth", authLimiter, authRoutes(db, { jwtSecret, bcryptRounds }));
  app.use("/api", accountRoutes(db, { jwtSecret }));
  app.use("/api/plan", planRoutes(db, { jwtSecret }));
  app.use("/api/grocery", groceryRoutes(db, { jwtSecret }));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  // Errors: known ones keep their status and message; anything else is a 500 with no details leaked.
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const e = err as { type?: string; status?: number };
    if (e?.type === "entity.parse.failed") {
      res.status(400).json({ error: "Request body is not valid JSON." });
      return;
    }
    if (e?.type === "entity.too.large") {
      res.status(413).json({ error: "Request body is too large." });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Something went wrong on our side. Please try again." });
  });

  return app;
}
