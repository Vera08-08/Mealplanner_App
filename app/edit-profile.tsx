import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Backdrop, IconButton } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import { Colors, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { DEFAULT_CALORIES, Diet, Goal, useApp } from "@/context/AppContext";

const GOALS: { value: Goal; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: "lose", label: "Lose weight", icon: "trending-down" },
  { value: "muscle", label: "Build muscle", icon: "barbell" },
  { value: "healthy", label: "Eat healthier", icon: "leaf" },
];

const DIETS: { value: Diet; label: string }[] = [
  { value: "none", label: "No preference" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "lowcarb", label: "Low carb" },
];

const MIN_KCAL = 1200;
const MAX_KCAL = 4500;
const KCAL_STEP = 50;

// FR9: change the onboarding answers and the daily calorie target.
export default function EditProfileScreen() {
  const router = useRouter();
  const toast = useToast();
  const { profile, updateProfile } = useApp();

  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "healthy");
  const [diet, setDiet] = useState<Diet>(profile?.diet ?? "none");
  const [meals, setMeals] = useState(profile?.mealsPerDay ?? 3);
  const [kcal, setKcal] = useState(profile?.calorieTarget ?? DEFAULT_CALORIES.healthy);

  if (!profile) return null;

  const suggested = DEFAULT_CALORIES[goal];
  const changed =
    goal !== profile.goal || diet !== profile.diet || meals !== profile.mealsPerDay || kcal !== profile.calorieTarget;

  const pickGoal = (g: Goal) => {
    // If the target still matches the old goal's suggestion, move it to the new one.
    if (kcal === DEFAULT_CALORIES[goal]) setKcal(DEFAULT_CALORIES[g]);
    setGoal(g);
  };

  const save = () => {
    updateProfile({ goal, diet, mealsPerDay: meals, calorieTarget: kcal });
    toast({ message: "Profile saved" });
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Backdrop />
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={Type.label}>Profile</Text>
          <Text style={styles.title} accessibilityRole="header">Edit your plan</Text>
        </View>
        <IconButton icon="close" label="Close" onPress={() => router.back()} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.section}>Goal</Text>
        <View style={styles.card}>
          {GOALS.map((g, i) => {
            const active = g.value === goal;
            return (
              <TouchableOpacity
                key={g.value}
                style={[styles.option, i > 0 && styles.divider]}
                onPress={() => pickGoal(g.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Ionicons name={g.icon} size={20} color={active ? Colors.brand : Colors.textMuted} />
                <Text style={[styles.optionText, active && { fontWeight: "700" }]}>{g.label}</Text>
                <Ionicons
                  name={active ? "checkmark-circle" : "ellipse-outline"}
                  size={24}
                  color={active ? Colors.brand : Colors.border}
                />
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.section}>Diet</Text>
        <View style={styles.chips}>
          {DIETS.map((d) => {
            const active = d.value === diet;
            return (
              <TouchableOpacity
                key={d.value}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setDiet(d.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
              >
                <Text style={[styles.chipText, active && { color: Colors.onPrimary }]}>{d.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.section}>Meals per day</Text>
        <Stepper
          value={String(meals)}
          label="Meals per day"
          onMinus={meals > 2 ? () => setMeals(meals - 1) : undefined}
          onPlus={meals < 5 ? () => setMeals(meals + 1) : undefined}
        />

        <Text style={styles.section}>Daily calorie target</Text>
        <Stepper
          value={`${kcal.toLocaleString()} kcal`}
          label="Daily calorie target"
          onMinus={kcal > MIN_KCAL ? () => setKcal(kcal - KCAL_STEP) : undefined}
          onPlus={kcal < MAX_KCAL ? () => setKcal(kcal + KCAL_STEP) : undefined}
        />
        <View style={styles.suggestRow}>
          <Text style={[Type.label, { flex: 1 }]}>
            Suggested for your goal: {suggested.toLocaleString()} kcal. This is a general estimate, not medical advice.
          </Text>
          {kcal !== suggested && (
            <TouchableOpacity style={styles.suggestBtn} onPress={() => setKcal(suggested)} accessibilityRole="button">
              <Text style={styles.suggestText}>Use</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <TouchableOpacity
        style={[styles.save, !changed && { opacity: 0.4 }]}
        onPress={save}
        disabled={!changed}
        accessibilityRole="button"
      >
        <Text style={Type.button}>Save changes</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function Stepper({
  value,
  label,
  onMinus,
  onPlus,
}: {
  value: string;
  label: string;
  onMinus?: () => void;
  onPlus?: () => void;
}) {
  return (
    <View style={styles.stepper} accessible={false}>
      <TouchableOpacity accessibilityRole="button"
        style={[styles.stepBtn, !onMinus && { opacity: 0.35 }]}
        onPress={onMinus}
        disabled={!onMinus}
        accessibilityLabel={`Decrease ${label.toLowerCase()}`}
      >
        <Ionicons name="remove" size={24} color={Colors.text} />
      </TouchableOpacity>
      <Text style={styles.stepValue} accessibilityLiveRegion="polite" accessibilityLabel={`${label}: ${value}`}>
        {value}
      </Text>
      <TouchableOpacity accessibilityRole="button"
        style={[styles.stepBtn, !onPlus && { opacity: 0.35 }]}
        onPress={onPlus}
        disabled={!onPlus}
        accessibilityLabel={`Increase ${label.toLowerCase()}`}
      >
        <Ionicons name="add" size={24} color={Colors.text} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 20, paddingTop: 12, gap: 12 },
  title: { ...Type.display, fontSize: 28, marginTop: 2 },
  content: { padding: 20, paddingBottom: 32 },
  section: { ...Type.heading, fontSize: 16, marginTop: 18, marginBottom: 10 },
  card: { backgroundColor: Colors.card, borderRadius: Radius.md, paddingHorizontal: 14, ...Shadow },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  optionText: { flex: 1, fontSize: 16, color: Colors.text },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: "center",
  },
  chipActive: { backgroundColor: Colors.ink, borderColor: Colors.ink },
  chipText: { fontSize: 15, fontWeight: "600", color: Colors.text },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: Radius.pill,
    padding: 5,
    ...Shadow,
  },
  stepBtn: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: MIN_TAP / 2,
    backgroundColor: Colors.cardRaised,
    alignItems: "center",
    justifyContent: "center",
  },
  stepValue: { flex: 1, textAlign: "center", fontSize: 20, fontWeight: "700", color: Colors.text },
  suggestRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10, paddingHorizontal: 4 },
  suggestBtn: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: Radius.pill,
    backgroundColor: Colors.brandSoft,
    justifyContent: "center",
  },
  suggestText: { fontSize: 14, fontWeight: "700", color: Colors.accent },
  save: {
    minHeight: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginHorizontal: 20,
    marginBottom: 8,
  },
});
