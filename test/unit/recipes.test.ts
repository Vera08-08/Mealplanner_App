import { fitsDiet, GROCERY_CATEGORIES, matchesQuery, MEAL_TYPES, RECIPES, TAGS } from "@/data/recipes";

const byId = (id: string) => RECIPES.find((r) => r.id === id)!;

describe("recipe filters", () => {
  it("vegan diet only allows vegan recipes", () => {
    expect(fitsDiet(byId("red-red"), "vegan")).toBe(true);
    expect(fitsDiet(byId("spinach-omelette"), "vegan")).toBe(false);
  });

  it("vegetarian diet allows vegetarian and vegan, not meat or fish", () => {
    expect(fitsDiet(byId("spinach-omelette"), "vegetarian")).toBe(true);
    expect(fitsDiet(byId("red-red"), "vegetarian")).toBe(true);
    expect(fitsDiet(byId("jollof-chicken"), "vegetarian")).toBe(false);
  });

  it("no preference and low carb allow everything", () => {
    expect(RECIPES.every((r) => fitsDiet(r, "none") && fitsDiet(r, "lowcarb"))).toBe(true);
  });

  it("search matches names and ingredients, ignoring case", () => {
    expect(matchesQuery(byId("spinach-omelette"), "OMELETTE")).toBe(true);
    expect(matchesQuery(byId("spinach-omelette"), "eggs")).toBe(true);
    expect(matchesQuery(byId("spinach-omelette"), "salmon")).toBe(false);
    expect(matchesQuery(byId("spinach-omelette"), "  ")).toBe(true);
  });
});

// Guards against mistakes when recipes are added or edited.
describe("recipe data", () => {
  it("has unique ids", () => {
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
  });

  it.each(RECIPES.map((r) => [r.id, r]))("%s is well formed", (_id, r) => {
    expect(r.name.trim()).not.toBe("");
    expect(r.emoji).toBeTruthy();
    expect(r.mealTypes.length).toBeGreaterThan(0);
    r.mealTypes.forEach((m) => expect(MEAL_TYPES.map((t) => t.key)).toContain(m));
    r.tags.forEach((t) => expect(TAGS).toContain(t));
    expect(r.ingredients.length).toBeGreaterThan(0);
    r.ingredients.forEach((i) => expect(GROCERY_CATEGORIES).toContain(i.category));
    expect(r.steps.length).toBeGreaterThan(0);
    expect(r.minutes).toBeGreaterThan(0);
  });

  it.each(RECIPES.map((r) => [r.id, r]))("%s calories match its macros within 10%%", (_id, r) => {
    const fromMacros = 4 * r.protein + 4 * r.carbs + 9 * r.fat;
    expect(Math.abs(fromMacros - r.calories) / r.calories).toBeLessThanOrEqual(0.1);
  });

  it("tags agree with the numbers", () => {
    for (const r of RECIPES) {
      if (r.tags.includes("Quick")) expect(r.minutes).toBeLessThanOrEqual(15);
      if (r.tags.includes("Low Carb")) expect(r.carbs).toBeLessThanOrEqual(20);
      if (r.tags.includes("High Protein")) expect(r.protein >= 20 || (r.protein * 4) / r.calories >= 0.3).toBe(true);
      if (r.tags.includes("Vegan")) expect(r.vegetarian).toBe(true);
    }
  });

  it("vegan recipes contain no animal products", () => {
    // Plant versions (peanut butter, coconut milk) are fine.
    const animal = /\b(egg|eggs|chicken|beef|tuna|salmon|fish|yogurt|honey|cheese)\b|(?<!(peanut|nut|shea) )\bbutter\b|(?<!(plant|coconut|soy|oat|almond) )\bmilk\b/i;
    for (const r of RECIPES.filter((x) => x.tags.includes("Vegan"))) {
      for (const i of r.ingredients) expect(`${r.id}: ${i.name}`).not.toMatch(animal);
    }
  });
});
