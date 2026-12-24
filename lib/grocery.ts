// FR6: build the week's grocery list from planned recipes.
// Pure functions so they can be unit-tested (proposal §11).

import type { WeekPlan } from "@/context/PlanContext";
import { getRecipe, GroceryCategory } from "@/data/recipes";
import { addDays, toDateKey } from "@/lib/dates";

export type GroceryItem = {
  id: string; // stable per ingredient name, used to remember ticks
  name: string;
  category: GroceryCategory;
  quantity: string; // e.g. "6" or "200 g + 1 cup"
  usedIn: string[]; // recipe names
  custom?: boolean;
};

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75 };

/** "200 g" → { amount: 200, unit: "g" }; "for frying" → { amount: null, unit: "for frying" } */
export function parseQuantity(q: string): { amount: number | null; unit: string } {
  const m = q.trim().match(/^(\d+(?:[.,]\d+)?|[½¼¾])\s*(.*)$/);
  if (!m) return { amount: null, unit: q.trim() };
  const amount = FRACTIONS[m[1]] ?? Number(m[1].replace(",", "."));
  return { amount, unit: m[2].trim() };
}

function formatAmount(n: number): string {
  const whole = Math.floor(n);
  const rest = Math.round((n - whole) * 100) / 100;
  const frac = Object.entries(FRACTIONS).find(([, v]) => v === rest)?.[0];
  if (rest === 0) return String(whole);
  if (frac) return whole ? `${whole}${frac}` : frac;
  return String(Math.round(n * 100) / 100);
}

// Countable units that take a plural "s" once the total is more than one.
const COUNT_UNITS = new Set(["can", "cup", "clove", "scoop", "handful", "thumb", "slice"]);

function unitFor(unit: string, n: number) {
  return n > 1 && COUNT_UNITS.has(unit) ? `${unit}s` : unit;
}

/** Add up quantities that share a unit; list the rest side by side. */
export function combineQuantities(quantities: string[]): string {
  const sums = new Map<string, number>();
  const loose: string[] = [];
  for (const q of quantities) {
    const { amount, unit } = parseQuantity(q);
    if (amount === null) {
      if (!loose.includes(unit)) loose.push(unit);
    } else {
      sums.set(unit, (sums.get(unit) ?? 0) + amount);
    }
  }
  const parts = [...sums].map(([unit, n]) => (unit ? `${formatAmount(n)} ${unitFor(unit, n)}` : formatAmount(n)));
  return [...parts, ...loose].join(" + ");
}

/** All ingredients for recipes planned in the 7 days from `weekStart`, merged by name. */
export function buildGroceryList(plan: WeekPlan, weekStart: Date): { items: GroceryItem[]; mealCount: number } {
  const byName = new Map<string, { item: GroceryItem; quantities: string[] }>();
  let mealCount = 0;

  for (let i = 0; i < 7; i++) {
    const day = plan[toDateKey(addDays(weekStart, i))] ?? {};
    for (const entry of Object.values(day)) {
      if (entry?.kind !== "recipe") continue;
      const recipe = getRecipe(entry.recipeId);
      if (!recipe) continue;
      mealCount++;
      for (const ing of recipe.ingredients) {
        const key = ing.name.toLowerCase();
        const found = byName.get(key);
        if (found) {
          found.quantities.push(ing.quantity);
          if (!found.item.usedIn.includes(recipe.name)) found.item.usedIn.push(recipe.name);
        } else {
          byName.set(key, {
            item: { id: `gen:${key}`, name: ing.name, category: ing.category, quantity: "", usedIn: [recipe.name] },
            quantities: [ing.quantity],
          });
        }
      }
    }
  }

  const items = [...byName.values()]
    .map(({ item, quantities }) => ({ ...item, quantity: combineQuantities(quantities) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { items, mealCount };
}
