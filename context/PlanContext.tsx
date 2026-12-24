import React, { createContext, useCallback, useContext, useMemo, useState } from "react";

import { MealType } from "@/data/recipes";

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
// TODO(backend/offline, weeks 4–8): persist MealPlanEntry rows via the API and
// cache locally so the planner works offline.
export function PlanProvider({ children }: { children: React.ReactNode }) {
  const [plan, setPlan] = useState<WeekPlan>({});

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
