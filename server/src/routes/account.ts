import { Router } from "express";
import { z } from "zod";

import { getDummyHash, hashPassword, requireAuth, signToken, verifyPassword } from "../auth.js";
import type { Db } from "../db.js";
import { HttpError, parse } from "../http.js";

type UserRow = { id: number; email: string; name: string; password_hash: string };
type ProfileRow = { goal: string; diet: string; meals_per_day: number; calorie_target: number };

const email = z.string().trim().toLowerCase().pipe(z.email("enter a valid email").max(254));

const registerSchema = z.object({
  name: z.string().trim().min(1, "enter your name").max(60),
  email,
  password: z.string().min(8, "password must be at least 8 characters").max(128),
});

const loginSchema = z.object({ email, password: z.string().min(1).max(128) });

const profileSchema = z.object({
  goal: z.enum(["lose", "muscle", "healthy"]),
  diet: z.enum(["none", "vegetarian", "vegan", "lowcarb"]),
  mealsPerDay: z.number().int().min(1).max(6),
  calorieTarget: z.number().int().min(800).max(6000),
});

const publicUser = (u: Pick<UserRow, "id" | "email" | "name">) => ({ id: u.id, email: u.email, name: u.name });

const toProfile = (p: ProfileRow | undefined) =>
  p ? { goal: p.goal, diet: p.diet, mealsPerDay: p.meals_per_day, calorieTarget: p.calorie_target } : null;

async function loadProfile(db: Db, userId: number) {
  const { rows } = await db.query<ProfileRow>(
    "SELECT goal, diet, meals_per_day, calorie_target FROM profiles WHERE user_id = $1",
    [userId],
  );
  return toProfile(rows[0]);
}

/** Public: register and log in. Each returns { token, user, profile }. */
export function authRoutes(db: Db, opts: { jwtSecret: string; bcryptRounds: number }) {
  const r = Router();

  r.post("/register", async (req, res) => {
    const body = parse(registerSchema, req.body);
    const existing = await db.query("SELECT 1 FROM users WHERE email = $1", [body.email]);
    if (existing.rows.length) throw new HttpError(409, "An account with this email already exists.");

    const hash = await hashPassword(body.password, opts.bcryptRounds);
    const { rows } = await db.query<UserRow>(
      "INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name",
      [body.email, body.name, hash],
    );
    const user = rows[0];
    res.status(201).json({ token: signToken(user.id, opts.jwtSecret), user: publicUser(user), profile: null });
  });

  r.post("/login", async (req, res) => {
    const body = parse(loginSchema, req.body);
    const { rows } = await db.query<UserRow>(
      "SELECT id, email, name, password_hash FROM users WHERE email = $1",
      [body.email],
    );
    const user = rows[0];
    // Always run bcrypt so response time doesn't reveal whether the email exists.
    const ok = await verifyPassword(body.password, user?.password_hash ?? (await getDummyHash(opts.bcryptRounds)));
    if (!user || !ok) throw new HttpError(401, "Email or password is incorrect.");

    res.json({
      token: signToken(user.id, opts.jwtSecret),
      user: publicUser(user),
      profile: await loadProfile(db, user.id),
    });
  });

  return r;
}

/** Signed in: the current account and its profile. */
export function accountRoutes(db: Db, opts: { jwtSecret: string }) {
  const r = Router();
  r.use(requireAuth(opts.jwtSecret));

  r.get("/me", async (req, res) => {
    const { rows } = await db.query<UserRow>("SELECT id, email, name FROM users WHERE id = $1", [req.userId]);
    if (!rows[0]) throw new HttpError(401, "Please sign in.");
    res.json({ user: publicUser(rows[0]), profile: await loadProfile(db, req.userId!) });
  });

  r.put("/profile", async (req, res) => {
    const p = parse(profileSchema, req.body);
    await db.query(
      `INSERT INTO profiles (user_id, goal, diet, meals_per_day, calorie_target)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         goal = EXCLUDED.goal, diet = EXCLUDED.diet, meals_per_day = EXCLUDED.meals_per_day,
         calorie_target = EXCLUDED.calorie_target, updated_at = now()`,
      [req.userId, p.goal, p.diet, p.mealsPerDay, p.calorieTarget],
    );
    res.json(p);
  });

  return r;
}
