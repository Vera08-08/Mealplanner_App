import { Router } from "express";
import { z } from "zod";

import { requireAuth } from "../auth.js";
import type { Db } from "../db.js";
import { parse, weekKeySchema } from "../http.js";

const itemIdSchema = z.string().min(1).max(120);

const itemSchema = z.object({
  id: itemIdSchema,
  name: z.string().trim().min(1).max(80),
  quantity: z.string().trim().max(40).default(""),
  category: z.enum(["Produce", "Protein", "Dairy", "Grains", "Pantry", "Other"]),
});

type ItemRow = { id: string; name: string; quantity: string; category: string };

/** FR6: ticks and the user's own items for a week's grocery list (week = Monday's date). */
export function groceryRoutes(db: Db, opts: { jwtSecret: string }) {
  const r = Router();
  r.use(requireAuth(opts.jwtSecret));

  // Registered first so "/items/..." is never read as a week.
  r.delete("/items/:id", async (req, res) => {
    const id = parse(itemIdSchema, req.params.id);
    await db.query("DELETE FROM grocery_items WHERE user_id = $1 AND id = $2", [req.userId, id]);
    await db.query("DELETE FROM grocery_ticks WHERE user_id = $1 AND item_id = $2", [req.userId, id]);
    res.status(204).end();
  });

  r.get("/:week", async (req, res) => {
    const week = parse(weekKeySchema, req.params.week);
    const [ticks, items] = await Promise.all([
      db.query<{ item_id: string }>("SELECT item_id FROM grocery_ticks WHERE user_id = $1 AND week_start = $2", [req.userId, week]),
      db.query<ItemRow>(
        "SELECT id, name, quantity, category FROM grocery_items WHERE user_id = $1 AND week_start = $2 ORDER BY created_at",
        [req.userId, week],
      ),
    ]);
    res.json({ ticks: ticks.rows.map((t) => t.item_id), items: items.rows });
  });

  r.put("/:week/ticks/:itemId", async (req, res) => {
    const week = parse(weekKeySchema, req.params.week);
    const itemId = parse(itemIdSchema, req.params.itemId);
    await db.query(
      "INSERT INTO grocery_ticks (user_id, week_start, item_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING",
      [req.userId, week, itemId],
    );
    res.status(204).end();
  });

  r.delete("/:week/ticks/:itemId", async (req, res) => {
    const week = parse(weekKeySchema, req.params.week);
    const itemId = parse(itemIdSchema, req.params.itemId);
    await db.query("DELETE FROM grocery_ticks WHERE user_id = $1 AND week_start = $2 AND item_id = $3", [req.userId, week, itemId]);
    res.status(204).end();
  });

  // Untick everything for the week.
  r.delete("/:week/ticks", async (req, res) => {
    const week = parse(weekKeySchema, req.params.week);
    await db.query("DELETE FROM grocery_ticks WHERE user_id = $1 AND week_start = $2", [req.userId, week]);
    res.status(204).end();
  });

  r.post("/:week/items", async (req, res) => {
    const week = parse(weekKeySchema, req.params.week);
    const item = parse(itemSchema, req.body);
    await db.query(
      `INSERT INTO grocery_items (user_id, id, week_start, name, quantity, category)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (user_id, id) DO UPDATE SET
         week_start = EXCLUDED.week_start, name = EXCLUDED.name,
         quantity = EXCLUDED.quantity, category = EXCLUDED.category`,
      [req.userId, item.id, week, item.name, item.quantity, item.category],
    );
    res.status(201).json(item);
  });

  return r;
}
