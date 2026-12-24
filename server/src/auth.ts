import bcrypt from "bcryptjs";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import { HttpError } from "./http.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

const TOKEN_LIFETIME = "7d";

export function hashPassword(password: string, rounds: number): Promise<string> {
  return bcrypt.hash(password, rounds);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** A hash to compare against when the email is unknown, so failed logins take the same time either way. */
let dummyHash: string | undefined;
export async function getDummyHash(rounds: number): Promise<string> {
  dummyHash ??= await bcrypt.hash("not-a-real-password", rounds);
  return dummyHash;
}

export function signToken(userId: number, secret: string): string {
  return jwt.sign({}, secret, { subject: String(userId), expiresIn: TOKEN_LIFETIME, algorithm: "HS256" });
}

/** Express middleware: require "Authorization: Bearer <token>" and set req.userId. */
export function requireAuth(secret: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) throw new HttpError(401, "Please sign in.");
    try {
      const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
      const id = Number(typeof payload === "object" ? payload.sub : NaN);
      if (!Number.isInteger(id)) throw new Error("bad subject");
      req.userId = id;
      next();
    } catch {
      throw new HttpError(401, "Your session has expired. Please sign in again.");
    }
  };
}
