// FR4 — compute calories and macros from planned meals.
// Pure functions so they can be unit-tested (proposal §11).

import type { Goal } from "@/context/AppContext";
import type { DayPlan, PlanEntry } from "@/context/PlanContext";
import { getRecipe } from "@/data/recipes";

export type Nutrition = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type EntryInfo = Nutrition & { name: string; minutes?: number };

export const ZERO: Nutrition = { calories: 0, protein: 0, carbs: 0, fat: 0 };

export function entryInfo(entry: PlanEntry): EntryInfo {
  if (entry.kind === "custom") return { ...entry };
  const r = getRecipe(entry.recipeId);
  if (!r) return { ...ZERO, name: "Unknown recipe" };
  return {
    name: r.name,
    minutes: r.minutes,
    calories: r.calories,
    protein: r.protein,
    carbs: r.carbs,
    fat: r.fat,
  };
}

export function dayTotals(day: DayPlan): Nutrition {
  return Object.values(day).reduce<Nutrition>((sum, entry) => {
    if (!entry) return sum;
    const n = entryInfo(entry);
    return {
      calories: sum.calories + n.calories,
      protein: sum.protein + n.protein,
      carbs: sum.carbs + n.carbs,
      fat: sum.fat + n.fat,
    };
  }, ZERO);
}

// Share of daily calories from each macro, by goal. Rough starting points for
// the MVP, shown as estimates rather than medical advice (proposal §12).
const MACRO_SPLIT: Record<Goal, { protein: number; carbs: number; fat: number }> = {
  lose: { protein: 0.35, carbs: 0.35, fat: 0.3 },
  muscle: { protein: 0.3, carbs: 0.45, fat: 0.25 },
  healthy: { protein: 0.25, carbs: 0.5, fat: 0.25 },
};

const KCAL_PER_GRAM = { protein: 4, carbs: 4, fat: 9 };

/** Daily gram targets for each macro, from the calorie target and goal. */
export function macroTargets(calorieTarget: number, goal: Goal): Omit<Nutrition, "calories"> {
  const split = MACRO_SPLIT[goal];
  return {
    protein: Math.round((calorieTarget * split.protein) / KCAL_PER_GRAM.protein),
    carbs: Math.round((calorieTarget * split.carbs) / KCAL_PER_GRAM.carbs),
    fat: Math.round((calorieTarget * split.fat) / KCAL_PER_GRAM.fat),
  };
}
