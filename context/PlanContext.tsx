import React, { createContext, useCallback, useContext, useMemo } from "react";

import { MealType } from "@/data/recipes";
import { usePersistentState } from "@/lib/storage";

export type PlanEntry =
  | { kind: "recipe"; recipeId: string }
  | {
      kind: "custom";
      name: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    };

export type DayPlan = Partial<Record<MealType, PlanEntry>>;

/** dateKey ("YYYY-MM-DD") → meals for that day */
export type WeekPlan = Record<string, DayPlan>;

type PlanState = {
  plan: WeekPlan;
  getDay: (dateKey: string) => DayPlan;
  setMeal: (dateKey: string, meal: MealType, entry: PlanEntry) => void;
  removeMeal: (dateKey: string, meal: MealType) => void;
};

const EMPTY: DayPlan = {};
const PlanContext = createContext<PlanState | null>(null);

// FR3 — assign, replace and remove meals per slot per day.
// Saved on the device per account so the planner works offline.
// TODO(backend, weeks 4–8): sync MealPlanEntry rows with the API.
export function PlanProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const [plan, setPlan] = usePersistentState<WeekPlan>(`plan:${account}`, {});

  const getDay = useCallback((key: string) => plan[key] ?? EMPTY, [plan]);

  const setMeal = useCallback((key: string, meal: MealType, entry: PlanEntry) => {
    setPlan((p) => ({ ...p, [key]: { ...p[key], [meal]: entry } }));
  }, []);

  const removeMeal = useCallback((key: string, meal: MealType) => {
    setPlan((p) => {
      const { [meal]: _removed, ...rest } = p[key] ?? {};
      return { ...p, [key]: rest };
    });
  }, []);

  const value = useMemo(
    () => ({ plan, getDay, setMeal, removeMeal }),
    [plan, getDay, setMeal, removeMeal],
  );

  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>;
}

export function usePlan() {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error("usePlan must be used inside <PlanProvider>");
  return ctx;
}
