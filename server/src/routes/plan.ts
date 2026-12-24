import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../auth.js";
import { dateKey, type Db } from "../db.js";
import { dateKeySchema, HttpError, parse } from "../http.js";

const MAX_RANGE_DAYS = 62;

const mealSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
const grams = z.number().int().min(0).max(1000);

const entrySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("recipe"), recipeId: z.string().min(1).max(64) }),
  z.object({
    kind: z.literal("custom"),
    name: z.string().trim().min(1).max(80),
    calories: z.number().int().min(0).max(5000),
    protein: grams,
    carbs: grams,
    fat: grams,
  }),
]);

type EntryRow = {
  day: string | Date;
  meal: string;
  kind: "recipe" | "custom";
  recipe_id: string | null;
  name: string | null;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
};

const toEntry = (r: EntryRow) =>
  r.kind === "recipe"
    ? { kind: "recipe" as const, recipeId: r.recipe_id! }
    : { kind: "custom" as const, name: r.name!, calories: r.calories!, protein: r.protein!, carbs: r.carbs!, fat: r.fat! };

/** FR3: the meal plan, as { "YYYY-MM-DD": { breakfast: entry, ... } } like the app stores it. */
export function planRoutes(db: Db, opts: { jwtSecret: string }) {
  const r = Router();
  r.use(requireAuth(opts.jwtSecret));

  // GET /plan?from=2026-12-21&to=2026-12-27
  r.get("/", async (req, res) => {
    const { from, to } = parse(z.object({ from: dateKeySchema, to: dateKeySchema }), req.query);
    const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
    if (days < 0) throw new HttpError(400, "from must be on or before to");
    if (days > MAX_RANGE_DAYS) throw new HttpError(400, `ask for at most ${MAX_RANGE_DAYS} days at a time`);

    const { rows } = await db.query<EntryRow>(
      `SELECT day, meal, kind, recipe_id, name, calories, protein, carbs, fat
       FROM plan_entries WHERE user_id = $1 AND day BETWEEN $2 AND $3`,
      [req.userId, from, to],
    );
    const plan: Record<string, Record<string, ReturnType<typeof toEntry>>> = {};
    for (const row of rows) (plan[dateKey(row.day)] ??= {})[row.meal] = toEntry(row);
    res.json({ plan });
  });

  // PUT /plan/2026-12-24/lunch  { kind: "recipe", recipeId: "red-red" }
  r.put("/:day/:meal", async (req, res) => {
    const day = parse(dateKeySchema, req.params.day);
    const meal = parse(mealSchema, req.params.meal);
    const e = parse(entrySchema, req.body);
    const custom = e.kind === "custom" ? e : null;
    await db.query(
      `INSERT INTO plan_entries (user_id, day, meal, kind, recipe_id, name, calories, protein, carbs, fat)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (user_id, day, meal) DO UPDATE SET
         kind = EXCLUDED.kind, recipe_id = EXCLUDED.recipe_id, name = EXCLUDED.name,
         calories = EXCLUDED.calories, protein = EXCLUDED.protein, carbs = EXCLUDED.carbs,
         fat = EXCLUDED.fat, updated_at = now()`,
      [
        req.userId, day, meal, e.kind,
        e.kind === "recipe" ? e.recipeId : null,
        custom?.name ?? null, custom?.calories ?? null, custom?.protein ?? null, custom?.carbs ?? null, custom?.fat ?? null,
      ],
    );
    res.json(e);
  });

  r.delete("/:day/:meal", async (req, res) => {
    const day = parse(dateKeySchema, req.params.day);
    const meal = parse(mealSchema, req.params.meal);
    await db.query("DELETE FROM plan_entries WHERE user_id = $1 AND day = $2 AND meal = $3", [req.userId, day, meal]);
    res.status(204).end();
  });

  return r;
}
