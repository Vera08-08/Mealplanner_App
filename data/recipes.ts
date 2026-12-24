// Sample recipe dataset for the MVP. Nutrition values are per serving and are
// estimates (proposal §12: "show values as estimates"). Later this moves to the
// backend / a curated dataset.

import type { Diet } from "@/context/AppContext";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export const MEAL_TYPES: { key: MealType; label: string }[] = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "snack", label: "Snack" },
];

export type Tag = "High Protein" | "Low Carb" | "Vegan" | "Quick";
export const TAGS: Tag[] = ["High Protein", "Low Carb", "Vegan", "Quick"];

export type GroceryCategory = "Produce" | "Protein" | "Dairy" | "Grains" | "Pantry" | "Other";
export const GROCERY_CATEGORIES: GroceryCategory[] = ["Produce", "Protein", "Dairy", "Grains", "Pantry", "Other"];

export type Ingredient = {
  name: string;
  quantity: string;
  category: GroceryCategory;
};

export type Recipe = {
  id: string;
  name: string;
  emoji: string; // stands in for a photo until we have images
  mealTypes: MealType[];
  minutes: number;
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  tags: Tag[];
  vegetarian: boolean; // vegan recipes are also vegetarian
  ingredients: Ingredient[];
  steps: string[];
};

export const RECIPES: Recipe[] = [
  // ── Breakfast ──────────────────────────────────────────────
  {
    id: "yogurt-parfait",
    name: "Greek Yogurt Berry Parfait",
    emoji: "🍓",
    mealTypes: ["breakfast", "snack"],
    minutes: 5,
    calories: 320, protein: 22, carbs: 38, fat: 9,
    tags: ["High Protein", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Greek yogurt", quantity: "200 g", category: "Dairy" },
      { name: "Mixed berries", quantity: "1 cup", category: "Produce" },
      { name: "Granola", quantity: "30 g", category: "Grains" },
      { name: "Honey", quantity: "1 tsp", category: "Pantry" },
    ],
    steps: [
      "Spoon half the yogurt into a glass or bowl.",
      "Add half the berries and half the granola.",
      "Repeat the layers and finish with a drizzle of honey.",
    ],
  },
  {
    id: "pb-banana-oats",
    name: "Peanut Butter Banana Oats",
    emoji: "🥣",
    mealTypes: ["breakfast"],
    minutes: 10,
    calories: 450, protein: 14, carbs: 62, fat: 17,
    tags: ["Vegan", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Rolled oats", quantity: "60 g", category: "Grains" },
      { name: "Plant milk", quantity: "250 ml", category: "Dairy" },
      { name: "Banana", quantity: "1", category: "Produce" },
      { name: "Peanut butter", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: [
      "Simmer the oats in the milk for 5 minutes, stirring often.",
      "Slice the banana.",
      "Top the oats with banana and peanut butter.",
    ],
  },
  {
    id: "spinach-omelette",
    name: "Spinach & Tomato Omelette",
    emoji: "🍳",
    mealTypes: ["breakfast"],
    minutes: 12,
    calories: 280, protein: 20, carbs: 6, fat: 19,
    tags: ["High Protein", "Low Carb", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Eggs", quantity: "3", category: "Protein" },
      { name: "Spinach", quantity: "1 handful", category: "Produce" },
      { name: "Tomato", quantity: "1", category: "Produce" },
      { name: "Olive oil", quantity: "1 tsp", category: "Pantry" },
    ],
    steps: [
      "Whisk the eggs with a pinch of salt and pepper.",
      "Soften the spinach and diced tomato in oil for 2 minutes.",
      "Pour in the eggs and cook until just set, then fold.",
    ],
  },
  {
    id: "koko-koose",
    name: "Hausa Koko & Koose",
    emoji: "🥄",
    mealTypes: ["breakfast"],
    minutes: 25,
    calories: 430, protein: 13, carbs: 62, fat: 15,
    tags: ["Vegan"],
    vegetarian: true,
    ingredients: [
      { name: "Millet flour", quantity: "80 g", category: "Grains" },
      { name: "Ginger", quantity: "1 thumb", category: "Produce" },
      { name: "Black-eyed peas", quantity: "100 g", category: "Pantry" },
      { name: "Onion", quantity: "1", category: "Produce" },
      { name: "Vegetable oil", quantity: "for frying", category: "Pantry" },
    ],
    steps: [
      "Mix the millet flour with water and grated ginger into a smooth paste.",
      "Whisk the paste into simmering water and cook until thickened.",
      "Blend soaked peas with onion, whisk until airy, and fry spoonfuls until golden.",
    ],
  },
  {
    id: "protein-smoothie",
    name: "Banana Protein Smoothie",
    emoji: "🥤",
    mealTypes: ["breakfast", "snack"],
    minutes: 5,
    calories: 290, protein: 26, carbs: 36, fat: 5,
    tags: ["High Protein", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Banana", quantity: "1", category: "Produce" },
      { name: "Protein powder", quantity: "1 scoop", category: "Pantry" },
      { name: "Milk", quantity: "250 ml", category: "Dairy" },
    ],
    steps: ["Add everything to a blender with a few ice cubes.", "Blend until smooth."],
  },

  // ── Lunch ──────────────────────────────────────────────────
  {
    id: "chicken-salad",
    name: "Grilled Chicken Salad",
    emoji: "🥗",
    mealTypes: ["lunch", "dinner"],
    minutes: 20,
    calories: 410, protein: 42, carbs: 14, fat: 20,
    tags: ["High Protein", "Low Carb"],
    vegetarian: false,
    ingredients: [
      { name: "Chicken breast", quantity: "180 g", category: "Protein" },
      { name: "Mixed greens", quantity: "2 cups", category: "Produce" },
      { name: "Cucumber", quantity: "½", category: "Produce" },
      { name: "Cherry tomatoes", quantity: "8", category: "Produce" },
      { name: "Olive oil", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: [
      "Season the chicken and grill for 6–7 minutes per side.",
      "Chop the cucumber and halve the tomatoes.",
      "Slice the chicken over the greens and dress with oil and lemon.",
    ],
  },
  {
    id: "jollof-chicken",
    name: "Jollof Rice with Grilled Chicken",
    emoji: "🍛",
    mealTypes: ["lunch", "dinner"],
    minutes: 45,
    calories: 610, protein: 38, carbs: 72, fat: 18,
    tags: ["High Protein"],
    vegetarian: false,
    ingredients: [
      { name: "Long-grain rice", quantity: "90 g", category: "Grains" },
      { name: "Chicken thigh", quantity: "150 g", category: "Protein" },
      { name: "Tomato paste", quantity: "2 tbsp", category: "Pantry" },
      { name: "Onion", quantity: "1", category: "Produce" },
      { name: "Scotch bonnet pepper", quantity: "1", category: "Produce" },
      { name: "Vegetable oil", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: [
      "Fry blended onion, pepper and tomato paste until the oil rises.",
      "Add washed rice and stock, cover, and cook on low for 25 minutes.",
      "Grill the seasoned chicken and serve on the rice.",
    ],
  },
  {
    id: "red-red",
    name: "Red Red with Plantain",
    emoji: "🫘",
    mealTypes: ["lunch", "dinner"],
    minutes: 35,
    calories: 560, protein: 18, carbs: 82, fat: 18,
    tags: ["Vegan"],
    vegetarian: true,
    ingredients: [
      { name: "Black-eyed beans", quantity: "150 g", category: "Pantry" },
      { name: "Ripe plantain", quantity: "1", category: "Produce" },
      { name: "Palm oil", quantity: "1 tbsp", category: "Pantry" },
      { name: "Onion", quantity: "1", category: "Produce" },
      { name: "Tomato", quantity: "2", category: "Produce" },
    ],
    steps: [
      "Cook the beans until soft, or use canned beans.",
      "Fry onion and tomato in palm oil, then stir in the beans.",
      "Slice and fry or bake the plantain and serve alongside.",
    ],
  },
  {
    id: "tuna-wrap",
    name: "Tuna Avocado Wrap",
    emoji: "🌯",
    mealTypes: ["lunch"],
    minutes: 10,
    calories: 470, protein: 32, carbs: 38, fat: 21,
    tags: ["High Protein", "Quick"],
    vegetarian: false,
    ingredients: [
      { name: "Wholewheat tortilla", quantity: "1", category: "Grains" },
      { name: "Canned tuna", quantity: "1 can", category: "Protein" },
      { name: "Avocado", quantity: "½", category: "Produce" },
      { name: "Lettuce", quantity: "2 leaves", category: "Produce" },
      { name: "Lemon", quantity: "½", category: "Produce" },
    ],
    steps: [
      "Mash the avocado with lemon juice, salt and pepper.",
      "Spread on the tortilla and add drained tuna and lettuce.",
      "Roll tightly and cut in half.",
    ],
  },
  {
    id: "chickpea-bowl",
    name: "Chickpea Quinoa Bowl",
    emoji: "🥙",
    mealTypes: ["lunch", "dinner"],
    minutes: 25,
    calories: 520, protein: 20, carbs: 68, fat: 18,
    tags: ["Vegan"],
    vegetarian: true,
    ingredients: [
      { name: "Quinoa", quantity: "70 g", category: "Grains" },
      { name: "Chickpeas", quantity: "1 can", category: "Pantry" },
      { name: "Cucumber", quantity: "½", category: "Produce" },
      { name: "Red bell pepper", quantity: "1", category: "Produce" },
      { name: "Tahini", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: [
      "Rinse and simmer the quinoa for 15 minutes.",
      "Roast or pan-fry the drained chickpeas until crisp.",
      "Assemble with chopped veg and drizzle with tahini.",
    ],
  },

  // ── Dinner ─────────────────────────────────────────────────
  {
    id: "salmon-veg",
    name: "Lemon Salmon & Roasted Veg",
    emoji: "🐟",
    mealTypes: ["dinner"],
    minutes: 30,
    calories: 480, protein: 36, carbs: 16, fat: 30,
    tags: ["High Protein", "Low Carb"],
    vegetarian: false,
    ingredients: [
      { name: "Salmon fillet", quantity: "150 g", category: "Protein" },
      { name: "Broccoli", quantity: "1 cup", category: "Produce" },
      { name: "Bell pepper", quantity: "1", category: "Produce" },
      { name: "Lemon", quantity: "½", category: "Produce" },
      { name: "Olive oil", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: [
      "Heat the oven to 200 °C.",
      "Toss the veg in oil and roast for 10 minutes.",
      "Add the salmon with lemon slices and roast 12 more minutes.",
    ],
  },
  {
    id: "beef-stir-fry",
    name: "Beef & Veg Stir-Fry",
    emoji: "🥘",
    mealTypes: ["dinner"],
    minutes: 25,
    calories: 590, protein: 40, carbs: 60, fat: 20,
    tags: ["High Protein"],
    vegetarian: false,
    ingredients: [
      { name: "Lean beef strips", quantity: "150 g", category: "Protein" },
      { name: "Rice", quantity: "75 g", category: "Grains" },
      { name: "Stir-fry vegetables", quantity: "2 cups", category: "Produce" },
      { name: "Soy sauce", quantity: "2 tbsp", category: "Pantry" },
      { name: "Garlic", quantity: "2 cloves", category: "Produce" },
    ],
    steps: [
      "Cook the rice.",
      "Sear the beef in a hot pan for 2 minutes, then set aside.",
      "Stir-fry the garlic and veg, return the beef, add soy sauce and serve.",
    ],
  },
  {
    id: "lentil-curry",
    name: "Red Lentil Curry",
    emoji: "🍲",
    mealTypes: ["lunch", "dinner"],
    minutes: 30,
    calories: 450, protein: 22, carbs: 64, fat: 11,
    tags: ["Vegan"],
    vegetarian: true,
    ingredients: [
      { name: "Red lentils", quantity: "80 g", category: "Pantry" },
      { name: "Light coconut milk", quantity: "100 ml", category: "Pantry" },
      { name: "Spinach", quantity: "1 handful", category: "Produce" },
      { name: "Curry powder", quantity: "2 tsp", category: "Pantry" },
      { name: "Onion", quantity: "1", category: "Produce" },
    ],
    steps: [
      "Soften the onion, then stir in the curry powder.",
      "Add the lentils, coconut milk and 300 ml water; simmer 20 minutes.",
      "Stir through the spinach until wilted.",
    ],
  },
  {
    id: "kontomire-yam",
    name: "Kontomire Stew with Boiled Yam",
    emoji: "🥬",
    mealTypes: ["dinner"],
    minutes: 40,
    calories: 540, protein: 20, carbs: 66, fat: 22,
    tags: [],
    vegetarian: true,
    ingredients: [
      { name: "Cocoyam leaves (kontomire)", quantity: "200 g", category: "Produce" },
      { name: "Eggs", quantity: "2", category: "Protein" },
      { name: "Yam", quantity: "250 g", category: "Produce" },
      { name: "Palm oil", quantity: "1 tbsp", category: "Pantry" },
      { name: "Tomato", quantity: "2", category: "Produce" },
      { name: "Onion", quantity: "1", category: "Produce" },
    ],
    steps: [
      "Peel and boil the yam until tender, about 20 minutes.",
      "Fry onion and tomato in palm oil, add the chopped leaves and simmer.",
      "Stir in beaten eggs and cook until set. Serve with the yam.",
    ],
  },
  {
    id: "light-soup",
    name: "Chicken Light Soup",
    emoji: "🍜",
    mealTypes: ["lunch", "dinner"],
    minutes: 45,
    calories: 360, protein: 38, carbs: 14, fat: 16,
    tags: ["High Protein", "Low Carb"],
    vegetarian: false,
    ingredients: [
      { name: "Chicken drumsticks", quantity: "250 g", category: "Protein" },
      { name: "Tomatoes", quantity: "3", category: "Produce" },
      { name: "Garden eggs", quantity: "3", category: "Produce" },
      { name: "Onion", quantity: "1", category: "Produce" },
      { name: "Ginger", quantity: "1 thumb", category: "Produce" },
    ],
    steps: [
      "Steam the seasoned chicken with onion and ginger for 10 minutes.",
      "Boil the tomatoes and garden eggs, then blend smooth.",
      "Add the blend and water to the chicken and simmer 25 minutes.",
    ],
  },

  // ── Snacks ─────────────────────────────────────────────────
  {
    id: "apple-pb",
    name: "Apple & Peanut Butter",
    emoji: "🍎",
    mealTypes: ["snack"],
    minutes: 3,
    calories: 200, protein: 5, carbs: 24, fat: 10,
    tags: ["Vegan", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Apple", quantity: "1", category: "Produce" },
      { name: "Peanut butter", quantity: "1 tbsp", category: "Pantry" },
    ],
    steps: ["Slice the apple.", "Serve with peanut butter for dipping."],
  },
  {
    id: "boiled-eggs",
    name: "Boiled Eggs",
    emoji: "🥚",
    mealTypes: ["snack", "breakfast"],
    minutes: 12,
    calories: 140, protein: 12, carbs: 1, fat: 10,
    tags: ["High Protein", "Low Carb", "Quick"],
    vegetarian: true,
    ingredients: [{ name: "Eggs", quantity: "2", category: "Protein" }],
    steps: ["Boil the eggs for 9 minutes.", "Cool in cold water, peel and season."],
  },
  {
    id: "groundnuts",
    name: "Roasted Groundnuts",
    emoji: "🥜",
    mealTypes: ["snack"],
    minutes: 2,
    calories: 170, protein: 7, carbs: 6, fat: 14,
    tags: ["Vegan", "Low Carb", "Quick"],
    vegetarian: true,
    ingredients: [{ name: "Roasted groundnuts", quantity: "30 g", category: "Pantry" }],
    steps: ["Measure out a small handful (about 30 g)."],
  },
  {
    id: "hummus-carrots",
    name: "Hummus & Carrot Sticks",
    emoji: "🥕",
    mealTypes: ["snack"],
    minutes: 5,
    calories: 180, protein: 6, carbs: 20, fat: 9,
    tags: ["Vegan", "Quick"],
    vegetarian: true,
    ingredients: [
      { name: "Hummus", quantity: "60 g", category: "Pantry" },
      { name: "Carrots", quantity: "2", category: "Produce" },
    ],
    steps: ["Peel and cut the carrots into sticks.", "Serve with the hummus."],
  },
];

const BY_ID = new Map(RECIPES.map((r) => [r.id, r]));

export function getRecipe(id: string): Recipe | undefined {
  return BY_ID.get(id);
}

export const isVegan = (r: Recipe) => r.tags.includes("Vegan");

/** Whether a recipe suits the user's diet. "none" and "lowcarb" allow everything. */
export function fitsDiet(r: Recipe, diet: Diet | undefined) {
  if (diet === "vegan") return isVegan(r);
  if (diet === "vegetarian") return r.vegetarian || isVegan(r);
  return true;
}

/** Recipe-wide search over name and ingredient names. */
export function matchesQuery(r: Recipe, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.toLowerCase().includes(q));
}
