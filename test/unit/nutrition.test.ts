import type { WeekPlan } from "@/context/PlanContext";
import { dayTotals, entryInfo, macroTargets, weekStats } from "@/lib/nutrition";

const custom = { kind: "custom" as const, name: "Waakye", calories: 550, protein: 20, carbs: 70, fat: 18 };

describe("entryInfo", () => {
  it("reads recipe nutrition from the recipe data", () => {
    expect(entryInfo({ kind: "recipe", recipeId: "red-red" })).toMatchObject({
      name: "Red Red with Plantain",
      calories: 560,
      protein: 18,
      minutes: 35,
    });
  });

  it("passes custom meals through with a default emoji", () => {
    expect(entryInfo(custom)).toMatchObject({ name: "Waakye", calories: 550, emoji: "🍽️" });
  });

  it("copes with a recipe id that no longer exists", () => {
    expect(entryInfo({ kind: "recipe", recipeId: "gone" })).toMatchObject({ name: "Unknown recipe", calories: 0 });
  });
});

describe("dayTotals", () => {
  it("sums every planned slot", () => {
    expect(dayTotals({ breakfast: { kind: "recipe", recipeId: "boiled-eggs" }, lunch: custom })).toEqual({
      calories: 140 + 550,
      protein: 12 + 20,
      carbs: 1 + 70,
      fat: 10 + 18,
    });
  });

  it("is zero for an empty day", () => {
    expect(dayTotals({})).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  });
});

describe("macroTargets", () => {
  it("splits calories by goal using 4/4/9 kcal per gram", () => {
    expect(macroTargets(2000, "lose")).toEqual({ protein: 175, carbs: 175, fat: 67 });
    expect(macroTargets(2600, "muscle")).toEqual({ protein: 195, carbs: 293, fat: 72 });
  });

  it("adds back up to roughly the calorie target", () => {
    for (const goal of ["lose", "muscle", "healthy"] as const) {
      const t = macroTargets(2200, goal);
      expect(Math.abs(t.protein * 4 + t.carbs * 4 + t.fat * 9 - 2200)).toBeLessThan(15);
    }
  });
});

describe("weekStats", () => {
  const today = new Date(2026, 11, 24); // Thursday
  const plan: WeekPlan = {
    "2026-12-22": { lunch: custom },
    "2026-12-23": { breakfast: { kind: "recipe", recipeId: "boiled-eggs" } },
    "2026-12-24": { lunch: custom, dinner: { kind: "recipe", recipeId: "red-red" } },
    "2026-12-29": { lunch: custom }, // next week: not counted
  };

  it("counts meals and averages calories over planned days this week", () => {
    const s = weekStats(plan, today);
    expect(s.mealsPlanned).toBe(4);
    expect(s.avgCalories).toBe(Math.round((550 + 140 + 550 + 560) / 3));
  });

  it("counts the streak of planned days ending today", () => {
    expect(weekStats(plan, today).streak).toBe(3);
    expect(weekStats({}, today).streak).toBe(0);
  });
});
