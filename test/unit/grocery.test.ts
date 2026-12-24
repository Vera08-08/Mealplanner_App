import type { WeekPlan } from "@/context/PlanContext";
import { buildGroceryList, combineQuantities, parseQuantity } from "@/lib/grocery";

describe("parseQuantity", () => {
  it.each([
    ["200 g", { amount: 200, unit: "g" }],
    ["3", { amount: 3, unit: "" }],
    ["½", { amount: 0.5, unit: "" }],
    ["1,5 kg", { amount: 1.5, unit: "kg" }],
    ["for frying", { amount: null, unit: "for frying" }],
  ])("%s", (input, expected) => {
    expect(parseQuantity(input)).toEqual(expected);
  });
});

describe("combineQuantities", () => {
  it.each([
    [["3", "2"], "5"],
    [["1 tbsp", "1 tsp", "1 tbsp"], "2 tbsp + 1 tsp"],
    [["½", "1"], "1½"],
    [["½", "½"], "1"],
    [["200 g", "150 g"], "350 g"],
    [["0.3 kg", "0.25 kg"], "0.55 kg"],
    [["1 can", "1 can"], "2 cans"],
    [["1 cup"], "1 cup"],
    [["for frying", "1 tbsp", "for frying"], "1 tbsp + for frying"],
  ])("%j → %s", (input, expected) => {
    expect(combineQuantities(input)).toBe(expected);
  });
});

describe("buildGroceryList", () => {
  const monday = new Date(2026, 11, 21);
  const plan: WeekPlan = {
    "2026-12-21": { breakfast: { kind: "recipe", recipeId: "spinach-omelette" } }, // 3 eggs, spinach, tomato, oil
    "2026-12-23": {
      breakfast: { kind: "recipe", recipeId: "boiled-eggs" }, // 2 eggs
      lunch: { kind: "custom", name: "Waakye", calories: 550, protein: 20, carbs: 70, fat: 18 }, // no ingredients
    },
    "2026-12-28": { dinner: { kind: "recipe", recipeId: "red-red" } }, // next week: ignored
  };

  const { items, mealCount } = buildGroceryList(plan, monday);
  const byName = Object.fromEntries(items.map((i) => [i.name, i]));

  it("only uses recipes planned in that week", () => {
    expect(mealCount).toBe(2);
    expect(byName["Ripe plantain"]).toBeUndefined();
  });

  it("merges the same ingredient across recipes and adds up amounts", () => {
    expect(byName.Eggs.quantity).toBe("5");
    expect(byName.Eggs.usedIn).toEqual(["Spinach & Tomato Omelette", "Boiled Eggs"]);
    expect(byName.Eggs.category).toBe("Protein");
  });

  it("gives items stable ids for remembering ticks", () => {
    expect(byName.Eggs.id).toBe("gen:eggs");
  });

  it("sorts items alphabetically", () => {
    const names = items.map((i) => i.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("is empty when nothing is planned", () => {
    expect(buildGroceryList({}, monday)).toEqual({ items: [], mealCount: 0 });
  });
});
