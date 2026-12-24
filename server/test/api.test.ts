import { newDb } from "pg-mem";
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import type { Db } from "../src/db.js";
import { migrate } from "../src/migrate.js";

// In-memory Postgres so the tests need no database server or credentials.
async function setup() {
  const mem = newDb();
  const { Pool } = mem.adapters.createPg();
  const db = new Pool() as unknown as Db;
  await migrate(db);
  const app = createApp({ db, jwtSecret: "test-secret-".repeat(4), bcryptRounds: 4, authAttemptsPer15Min: 1000 });
  return { app, db };
}

type App = Awaited<ReturnType<typeof setup>>["app"];

async function register(app: App, email = "ama@example.com", password = "password123") {
  const res = await request(app).post("/api/auth/register").send({ name: "Ama", email, password });
  return res;
}

describe("auth", () => {
  let app: App;
  beforeAll(async () => ({ app } = await setup()));

  it("registers a new account and returns a token", async () => {
    const res = await register(app, "Ama@Example.com");
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: "Ama", email: "ama@example.com" }); // stored lower-case
    expect(res.body.profile).toBeNull();
    expect(res.body.user.password_hash).toBeUndefined();
  });

  it("rejects a duplicate email regardless of case", async () => {
    const res = await register(app, "AMA@example.com");
    expect(res.status).toBe(409);
  });

  it("validates input", async () => {
    const short = await request(app).post("/api/auth/register").send({ name: "Kofi", email: "kofi@example.com", password: "short" });
    expect(short.status).toBe(400);
    expect(short.body.error).toMatch(/at least 8/);
    const badEmail = await request(app).post("/api/auth/register").send({ name: "Kofi", email: "nope", password: "password123" });
    expect(badEmail.status).toBe(400);
  });

  it("logs in with the right password only, with the same message for unknown emails", async () => {
    const ok = await request(app).post("/api/auth/login").send({ email: "ama@example.com", password: "password123" });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toEqual(expect.any(String));

    const wrong = await request(app).post("/api/auth/login").send({ email: "ama@example.com", password: "wrong-password" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "password123" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });

  it("protects signed-in routes", async () => {
    expect((await request(app).get("/api/me")).status).toBe(401);
    expect((await request(app).get("/api/me").set("Authorization", "Bearer not-a-token")).status).toBe(401);
  });

  it("returns a clear error for malformed JSON", async () => {
    const res = await request(app).post("/api/auth/login").set("Content-Type", "application/json").send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/JSON/);
  });
});

describe("profile, plan and grocery", () => {
  let app: App;
  let auth: { Authorization: string };
  let otherAuth: { Authorization: string };

  beforeAll(async () => {
    ({ app } = await setup());
    auth = { Authorization: `Bearer ${(await register(app, "ama@example.com")).body.token}` };
    otherAuth = { Authorization: `Bearer ${(await register(app, "kofi@example.com")).body.token}` };
  });

  it("saves the onboarding profile and returns it on /me and login", async () => {
    const profile = { goal: "lose", diet: "vegan", mealsPerDay: 3, calorieTarget: 1800 };
    const put = await request(app).put("/api/profile").set(auth).send(profile);
    expect(put.status).toBe(200);

    const me = await request(app).get("/api/me").set(auth);
    expect(me.body.profile).toEqual(profile);

    const login = await request(app).post("/api/auth/login").send({ email: "ama@example.com", password: "password123" });
    expect(login.body.profile).toEqual(profile);

    const bad = await request(app).put("/api/profile").set(auth).send({ ...profile, calorieTarget: 50 });
    expect(bad.status).toBe(400);
  });

  it("stores, replaces and removes plan entries", async () => {
    await request(app).put("/api/plan/2026-12-24/breakfast").set(auth).send({ kind: "recipe", recipeId: "spinach-omelette" }).expect(200);
    await request(app)
      .put("/api/plan/2026-12-24/lunch")
      .set(auth)
      .send({ kind: "custom", name: "Waakye with egg", calories: 550, protein: 20, carbs: 70, fat: 18 })
      .expect(200);
    await request(app).put("/api/plan/2026-12-26/dinner").set(auth).send({ kind: "recipe", recipeId: "red-red" }).expect(200);
    // Replace breakfast
    await request(app).put("/api/plan/2026-12-24/breakfast").set(auth).send({ kind: "recipe", recipeId: "boiled-eggs" }).expect(200);

    const week = await request(app).get("/api/plan?from=2026-12-21&to=2026-12-27").set(auth);
    expect(week.status).toBe(200);
    expect(week.body.plan).toEqual({
      "2026-12-24": {
        breakfast: { kind: "recipe", recipeId: "boiled-eggs" },
        lunch: { kind: "custom", name: "Waakye with egg", calories: 550, protein: 20, carbs: 70, fat: 18 },
      },
      "2026-12-26": { dinner: { kind: "recipe", recipeId: "red-red" } },
    });

    await request(app).delete("/api/plan/2026-12-26/dinner").set(auth).expect(204);
    const after = await request(app).get("/api/plan?from=2026-12-21&to=2026-12-27").set(auth);
    expect(after.body.plan["2026-12-26"]).toBeUndefined();
  });

  it("keeps each user's plan private", async () => {
    const other = await request(app).get("/api/plan?from=2026-12-21&to=2026-12-27").set(otherAuth);
    expect(other.body.plan).toEqual({});
  });

  it("validates plan input", async () => {
    expect((await request(app).put("/api/plan/2026-02-30/lunch").set(auth).send({ kind: "recipe", recipeId: "x" })).status).toBe(400);
    expect((await request(app).put("/api/plan/2026-12-24/brunch").set(auth).send({ kind: "recipe", recipeId: "x" })).status).toBe(400);
    expect((await request(app).put("/api/plan/2026-12-24/lunch").set(auth).send({ kind: "custom", name: "" })).status).toBe(400);
    expect((await request(app).get("/api/plan?from=2026-12-27&to=2026-12-21").set(auth)).status).toBe(400);
    expect((await request(app).get("/api/plan?from=2026-01-01&to=2026-12-31").set(auth)).status).toBe(400);
  });

  it("ticks, unticks and clears grocery items per week", async () => {
    const week = "2026-12-21";
    await request(app).put(`/api/grocery/${week}/ticks/${encodeURIComponent("gen:eggs")}`).set(auth).expect(204);
    await request(app).put(`/api/grocery/${week}/ticks/${encodeURIComponent("gen:eggs")}`).set(auth).expect(204); // idempotent
    await request(app).put(`/api/grocery/${week}/ticks/${encodeURIComponent("gen:spinach")}`).set(auth).expect(204);

    let list = await request(app).get(`/api/grocery/${week}`).set(auth);
    expect(list.body.ticks.sort()).toEqual(["gen:eggs", "gen:spinach"]);

    await request(app).delete(`/api/grocery/${week}/ticks/${encodeURIComponent("gen:eggs")}`).set(auth).expect(204);
    list = await request(app).get(`/api/grocery/${week}`).set(auth);
    expect(list.body.ticks).toEqual(["gen:spinach"]);

    await request(app).delete(`/api/grocery/${week}/ticks`).set(auth).expect(204);
    list = await request(app).get(`/api/grocery/${week}`).set(auth);
    expect(list.body.ticks).toEqual([]);

    // Other weeks are separate; weeks must start on Monday.
    expect((await request(app).get("/api/grocery/2026-12-24").set(auth)).status).toBe(400);
  });

  it("adds and removes the user's own grocery items (and their ticks)", async () => {
    const week = "2026-12-21";
    const item = { id: "custom:abc123", name: "Bread", category: "Grains" };
    const add = await request(app).post(`/api/grocery/${week}/items`).set(auth).send(item);
    expect(add.status).toBe(201);
    await request(app).put(`/api/grocery/${week}/ticks/${encodeURIComponent(item.id)}`).set(auth).expect(204);

    let list = await request(app).get(`/api/grocery/${week}`).set(auth);
    expect(list.body.items).toEqual([{ id: "custom:abc123", name: "Bread", quantity: "", category: "Grains" }]);
    expect(list.body.ticks).toEqual(["custom:abc123"]);

    // Not visible to another user, who also can't delete it.
    expect((await request(app).get(`/api/grocery/${week}`).set(otherAuth)).body.items).toEqual([]);
    await request(app).delete(`/api/grocery/items/${encodeURIComponent(item.id)}`).set(otherAuth).expect(204);
    expect((await request(app).get(`/api/grocery/${week}`).set(auth)).body.items).toHaveLength(1);

    await request(app).delete(`/api/grocery/items/${encodeURIComponent(item.id)}`).set(auth).expect(204);
    list = await request(app).get(`/api/grocery/${week}`).set(auth);
    expect(list.body.items).toEqual([]);
    expect(list.body.ticks).toEqual([]);

    const bad = await request(app).post(`/api/grocery/${week}/items`).set(auth).send({ id: "custom:x", name: "Thing", category: "Toys" });
    expect(bad.status).toBe(400);
  });
});

describe("migrations", () => {
  it("are applied once and skipped on the next run", async () => {
    const mem = newDb();
    const { Pool } = mem.adapters.createPg();
    const db = new Pool() as unknown as Db;
    expect(await migrate(db)).toEqual(["001_init.sql"]);
    expect(await migrate(db)).toEqual([]);
  });
});

describe("rate limiting", () => {
  it("blocks repeated login attempts from the same address", async () => {
    const mem = newDb();
    const { Pool } = mem.adapters.createPg();
    const db = new Pool() as unknown as Db;
    await migrate(db);
    const app = createApp({ db, jwtSecret: "test-secret-".repeat(4), bcryptRounds: 4, authAttemptsPer15Min: 3 });
    const attempt = () => request(app).post("/api/auth/login").send({ email: "x@example.com", password: "password123" });
    for (let i = 0; i < 3; i++) expect((await attempt()).status).toBe(401);
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Too many attempts/);
  });

  it("behind a proxy, limits each client separately", async () => {
    const mem = newDb();
    const { Pool } = mem.adapters.createPg();
    const db = new Pool() as unknown as Db;
    await migrate(db);
    const app = createApp({ db, jwtSecret: "test-secret-".repeat(4), bcryptRounds: 4, authAttemptsPer15Min: 2, trustProxy: 1 });
    const attempt = (ip: string) =>
      request(app).post("/api/auth/login").set("X-Forwarded-For", ip).send({ email: "x@example.com", password: "password123" });
    for (let i = 0; i < 2; i++) expect((await attempt("203.0.113.1")).status).toBe(401);
    expect((await attempt("203.0.113.1")).status).toBe(429);
    expect((await attempt("203.0.113.2")).status).toBe(401); // a different user is not blocked
  });
});

describe("config", () => {
  const base = { DATABASE_URL: "postgres://u:p@localhost/db", JWT_SECRET: "x".repeat(32) };

  it("reads settings with sensible defaults", () => {
    expect(loadConfig({ ...base })).toEqual({
      port: 4000,
      databaseUrl: base.DATABASE_URL,
      jwtSecret: base.JWT_SECRET,
      corsOrigins: [],
      trustProxy: 0,
      authAttemptsPer15Min: 20,
    });
    const c = loadConfig({ ...base, PORT: "10000", CORS_ORIGINS: "https://a.example, https://b.example", TRUST_PROXY: "1" });
    expect(c).toMatchObject({ port: 10000, corsOrigins: ["https://a.example", "https://b.example"], trustProxy: 1 });
  });

  it("refuses to start with missing or placeholder secrets", () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL[\s\S]*JWT_SECRET/);
    expect(() => loadConfig({ ...base, JWT_SECRET: "short" })).toThrow(/at least 32/);
    expect(() => loadConfig({ ...base, TRUST_PROXY: "yes" })).toThrow(/TRUST_PROXY/);
    expect(() => loadConfig({ ...base, AUTH_ATTEMPTS_PER_15_MIN: "0" })).toThrow(/AUTH_ATTEMPTS/);
  });
});
