import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Backdrop } from "@/components/Screen";
import { Colors, MealColors, MealTints, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { Diet, useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { isVegan, MEAL_TYPES, MealType, Recipe, RECIPES } from "@/data/recipes";
import { formatLong, fromDateKey } from "@/lib/dates";

function fitsDiet(r: Recipe, diet: Diet | undefined) {
  if (diet === "vegan") return isVegan(r);
  if (diet === "vegetarian") return r.vegetarian || isVegan(r);
  return true; // "none" and "lowcarb" show everything (low carb is sorted first)
}

function suggestionsFor(meal: MealType, diet: Diet | undefined, query: string) {
  const q = query.trim().toLowerCase();
  const list = RECIPES.filter(
    (r) =>
      r.mealTypes.includes(meal) &&
      fitsDiet(r, diet) &&
      (!q || r.name.toLowerCase().includes(q)),
  );
  if (diet === "lowcarb") {
    list.sort((a, b) => a.carbs - b.carbs);
  }
  return list;
}

export default function AddMealScreen() {
  const router = useRouter();
  const { date, meal } = useLocalSearchParams<{ date: string; meal: MealType }>();
  const { profile } = useApp();
  const { getDay, setMeal } = usePlan();

  const [mode, setMode] = useState<"suggested" | "custom">("suggested");
  const [query, setQuery] = useState("");

  const mealInfo = MEAL_TYPES.find((m) => m.key === meal);
  if (!date || !mealInfo) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={[Type.muted, { padding: 24 }]}>Something went wrong. Please go back.</Text>
      </SafeAreaView>
    );
  }

  const color = MealColors[mealInfo.key];
  const current = getDay(date)[mealInfo.key];
  const suggestions = suggestionsFor(mealInfo.key, profile?.diet, query);

  const choose = (recipeId: string) => {
    setMeal(date, mealInfo.key, { kind: "recipe", recipeId });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Backdrop />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[Type.label, { color }]}>{formatLong(fromDateKey(date))}</Text>
            <Text style={styles.title}>
              {current ? "Replace" : "Add"} {mealInfo.label.toLowerCase()}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.close}
            onPress={() => router.back()}
            accessibilityLabel="Close"
          >
            <Ionicons name="close" size={26} color={Colors.text} />
          </TouchableOpacity>
        </View>

        {/* Mode switch */}
        <View style={styles.segment}>
          {(["suggested", "custom"] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.segmentBtn, mode === m && styles.segmentBtnActive]}
              onPress={() => setMode(m)}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
            >
              <Text style={[styles.segmentText, mode === m && { color: Colors.onPrimary }]}>
                {m === "suggested" ? "Suggestions" : "Custom meal"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === "suggested" ? (
          <>
            <View style={styles.search}>
              <Ionicons name="search" size={18} color={Colors.textMuted} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search recipes"
                placeholderTextColor={Colors.textMuted}
                value={query}
                onChangeText={setQuery}
                returnKeyType="search"
              />
            </View>
            <FlatList
              data={suggestions}
              keyExtractor={(r) => r.id}
              contentContainerStyle={styles.list}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={[Type.muted, { textAlign: "center", marginTop: 32 }]}>
                  No matching recipes. Try a custom meal instead.
                </Text>
              }
              renderItem={({ item }) => (
                <RecipeRow
                  recipe={item}
                  selected={current?.kind === "recipe" && current.recipeId === item.id}
                  accent={color}
                  tint={MealTints[mealInfo.key]}
                  onPress={() => choose(item.id)}
                />
              )}
            />
          </>
        ) : (
          <CustomMealForm
            onSave={(entry) => {
              setMeal(date, mealInfo.key, { kind: "custom", ...entry });
              router.back();
            }}
          />
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RecipeRow({
  recipe,
  selected,
  accent,
  tint,
  onPress,
}: {
  recipe: Recipe;
  selected: boolean;
  accent: string;
  tint: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.row, selected && { borderColor: accent }]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${recipe.name}, ${recipe.calories} calories`}
    >
      <View style={[styles.thumb, { backgroundColor: tint }]}>
        <Text style={styles.emoji}>{recipe.emoji}</Text>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.rowTitle}>{recipe.name}</Text>
        <Text style={styles.rowMeta}>
          {recipe.calories} kcal · {recipe.minutes} min · P {recipe.protein}g C {recipe.carbs}g F {recipe.fat}g
        </Text>
        {recipe.tags.length > 0 && (
          <View style={styles.tags}>
            {recipe.tags.map((t) => (
              <Text key={t} style={styles.tag}>{t}</Text>
            ))}
          </View>
        )}
      </View>
      <Ionicons
        name={selected ? "checkmark-circle" : "add-circle"}
        size={30}
        color={accent}
      />
    </TouchableOpacity>
  );
}

type CustomEntry = { name: string; calories: number; protein: number; carbs: number; fat: number };

function CustomMealForm({ onSave }: { onSave: (e: CustomEntry) => void }) {
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [error, setError] = useState("");

  const toNum = (s: string) => {
    const n = Number(s.replace(",", "."));
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : NaN;
  };

  const save = () => {
    if (!name.trim()) return setError("Give your meal a name.");
    const kcal = toNum(calories);
    if (!calories || Number.isNaN(kcal)) return setError("Enter the calories as a number.");
    const macros = [protein, carbs, fat].map((s) => (s ? toNum(s) : 0));
    if (macros.some(Number.isNaN)) return setError("Macros must be numbers (or left blank).");
    onSave({ name: name.trim(), calories: kcal, protein: macros[0], carbs: macros[1], fat: macros[2] });
  };

  return (
    <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
      <Text style={styles.fieldLabel}>Meal name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Waakye with egg"
        placeholderTextColor={Colors.textMuted}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.fieldLabel}>Calories (kcal)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 550"
        placeholderTextColor={Colors.textMuted}
        keyboardType="numeric"
        value={calories}
        onChangeText={setCalories}
      />

      <Text style={styles.fieldLabel}>Macros in grams (optional)</Text>
      <View style={styles.macroInputs}>
        {[
          { label: "Protein", value: protein, set: setProtein },
          { label: "Carbs", value: carbs, set: setCarbs },
          { label: "Fat", value: fat, set: setFat },
        ].map(({ label, value, set }) => (
          <TextInput
            key={label}
            style={[styles.input, { flex: 1 }]}
            placeholder={label}
            accessibilityLabel={`${label} in grams`}
            placeholderTextColor={Colors.textMuted}
            keyboardType="numeric"
            value={value}
            onChangeText={set}
          />
        ))}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={save}
        accessibilityRole="button"
      >
        <Text style={styles.saveText}>Add to plan</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "flex-start", paddingHorizontal: 20, paddingTop: 16 },
  title: { ...Type.heading, fontSize: 28, marginTop: 4 },
  close: { width: MIN_TAP, height: MIN_TAP, alignItems: "center", justifyContent: "center", marginRight: -10 },
  segment: {
    flexDirection: "row",
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    padding: 4,
    marginHorizontal: 20,
    marginTop: 16,
    ...Shadow,
  },
  segmentBtn: { flex: 1, minHeight: 44, borderRadius: Radius.pill, alignItems: "center", justifyContent: "center" },
  segmentBtnActive: { backgroundColor: Colors.primary },
  segmentText: { fontWeight: "700", color: Colors.textMuted, fontSize: 15 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: Radius.sm,
    paddingHorizontal: 14,
    marginHorizontal: 20,
    marginTop: 14,
    minHeight: MIN_TAP,
  },
  searchInput: { flex: 1, color: Colors.text, fontSize: 16, minHeight: MIN_TAP },
  list: { padding: 20, paddingBottom: 40 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.card,
    padding: 12,
    marginBottom: 10,
    ...Shadow,
  },
  thumb: { width: 56, height: 56, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  emoji: { fontSize: 28 },
  rowTitle: { fontSize: 16, fontWeight: "700", color: Colors.text },
  rowMeta: { fontSize: 13, color: Colors.textMuted },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 4 },
  tag: {
    fontSize: 11,
    fontWeight: "800",
    color: Colors.text,
    backgroundColor: Colors.cardRaised,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.pill,
    overflow: "hidden",
  },
  fieldLabel: { ...Type.label, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: Colors.card,
    color: Colors.text,
    minHeight: MIN_TAP,
    paddingHorizontal: 14,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    fontSize: 16,
  },
  macroInputs: { flexDirection: "row", gap: 8 },
  error: { color: Colors.danger, fontWeight: "600", marginTop: 14 },
  saveBtn: {
    backgroundColor: Colors.primary,
    minHeight: 56,
    borderRadius: Radius.pill,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
  },
  saveText: { color: Colors.onPrimary, fontWeight: "700", fontSize: 16 },
});
