import React, { createContext, useCallback, useContext, useEffect, useMemo } from "react";

import { useSync } from "@/context/SyncContext";
import { MealType } from "@/data/recipes";
import { addDays, toDateKey } from "@/lib/dates";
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

// Days fetched from the server: 4 weeks back to ~4½ weeks ahead (API max is 62 days).
const PULL_DAYS_BACK = 28;
const PULL_DAYS_AHEAD = 33;

// FR3: assign, replace and remove meals per slot per day. Saved on the device
// per account (works offline) and synced to the API.
export function PlanProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const [plan, setPlan] = usePersistentState<WeekPlan>(`plan:${account}`, {});
  const { enqueue, fetchJson, canPull, pullSignal } = useSync();

  // Fetch the server's plan when nothing local is waiting to upload.
  useEffect(() => {
    if (!canPull) return;
    let cancelled = false;
    const today = new Date();
    const from = toDateKey(addDays(today, -PULL_DAYS_BACK));
    const to = toDateKey(addDays(today, PULL_DAYS_AHEAD));
    fetchJson<{ plan: WeekPlan }>(`/plan?from=${from}&to=${to}`)
      .then(({ plan: remote }) => {
        if (cancelled) return;
        setPlan((local) => {
          // Server is the source of truth inside the window; keep local days outside it.
          const merged: WeekPlan = {};
          for (const [key, day] of Object.entries(local)) if (key < from || key > to) merged[key] = day;
          return { ...merged, ...remote };
        });
      })
      .catch(() => {
        // Offline: keep showing the saved plan.
      });
    return () => {
      cancelled = true;
    };
  }, [canPull, pullSignal, fetchJson, setPlan]);

  const getDay = useCallback((key: string) => plan[key] ?? EMPTY, [plan]);

  const setMeal = useCallback(
    (key: string, meal: MealType, entry: PlanEntry) => {
      setPlan((p) => ({ ...p, [key]: { ...p[key], [meal]: entry } }));
      enqueue({ key: `plan:${key}:${meal}`, method: "PUT", path: `/plan/${key}/${meal}`, body: entry });
    },
    [setPlan, enqueue],
  );

  const removeMeal = useCallback(
    (key: string, meal: MealType) => {
      setPlan((p) => {
        const { [meal]: _removed, ...rest } = p[key] ?? {};
        return { ...p, [key]: rest };
      });
      enqueue({ key: `plan:${key}:${meal}`, method: "DELETE", path: `/plan/${key}/${meal}` });
    },
    [setPlan, enqueue],
  );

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
