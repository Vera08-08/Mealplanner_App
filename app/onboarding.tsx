import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Backdrop } from "@/components/Screen";
import { Colors, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import {
  DEFAULT_CALORIES,
  Diet,
  Goal,
  useApp,
} from "@/context/AppContext";

type Option<T> = {
  value: T;
  title: string;
  hint: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
};

const GOALS: Option<Goal>[] = [
  { value: "lose", title: "Lose weight", hint: "Calorie-aware, portion-smart plans", icon: "trending-down", color: Colors.orange },
  { value: "muscle", title: "Build muscle", hint: "High-protein meals and macro tracking", icon: "barbell", color: Colors.coral },
  { value: "healthy", title: "Eat healthier", hint: "Variety, balance, simple routines", icon: "leaf", color: Colors.olive },
];

const DIETS: Option<Diet>[] = [
  { value: "none", title: "No preference", hint: "Everything is on the menu", icon: "restaurant", color: Colors.sky },
  { value: "vegetarian", title: "Vegetarian", hint: "No meat or fish", icon: "nutrition", color: Colors.olive },
  { value: "vegan", title: "Vegan", hint: "Plant-based only", icon: "flower", color: Colors.pink },
  { value: "lowcarb", title: "Low carb", hint: "Fewer grains and sugars", icon: "flame", color: Colors.orange },
];

const MEAL_COUNTS = [2, 3, 4, 5];
const STEPS = 5; // welcome, goal, diet, meals, done

export default function OnboardingScreen() {
  const router = useRouter();
  const { user, completeOnboarding } = useApp();

  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<Goal | null>(null);
  const [diet, setDiet] = useState<Diet | null>(null);
  const [mealsPerDay, setMealsPerDay] = useState<number | null>(null);

  if (!user) return <Redirect href="/" />;

  const canContinue =
    step === 0 ||
    (step === 1 && goal) ||
    (step === 2 && diet) ||
    (step === 3 && mealsPerDay) ||
    step === 4;

  const next = () => {
    if (step < STEPS - 1) return setStep(step + 1);
    completeOnboarding({
      goal: goal!,
      diet: diet!,
      mealsPerDay: mealsPerDay!,
      calorieTarget: DEFAULT_CALORIES[goal!],
    });
    router.replace("/planner");
  };

  const renderOptions = <T,>(
    options: Option<T>[],
    selected: T | null,
    onSelect: (v: T) => void,
  ) =>
    options.map((o) => {
      const active = selected === o.value;
      return (
        <TouchableOpacity
          key={String(o.value)}
          style={[styles.option, active && { borderColor: o.color }]}
          onPress={() => onSelect(o.value)}
          accessibilityRole="radio"
          accessibilityState={{ selected: active }}
        >
          <View style={[styles.optionIcon, { backgroundColor: o.color }]}>
            <Ionicons name={o.icon} size={22} color={Colors.onPrimary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.optionTitle}>{o.title}</Text>
            <Text style={styles.optionHint}>{o.hint}</Text>
          </View>
          <Ionicons
            name={active ? "checkmark-circle" : "ellipse-outline"}
            size={26}
            color={active ? o.color : Colors.border}
          />
        </TouchableOpacity>
      );
    });

  const goalTitle = GOALS.find((g) => g.value === goal)?.title;
  const dietTitle = DIETS.find((d) => d.value === diet)?.title;

  return (
    <SafeAreaView style={styles.safe}>
      <Backdrop />
      {/* Progress */}
      <View style={styles.topBar}>
        {step > 0 && step < STEPS - 1 ? (
          <TouchableOpacity accessibilityRole="button"
            onPress={() => setStep(step - 1)}
            style={styles.back}
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={26} color={Colors.text} />
          </TouchableOpacity>
        ) : (
          <View style={styles.back} />
        )}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${((step + 1) / STEPS) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {step === 0 && (
          <>
            <Text style={styles.kicker}>Welcome, {user.name}</Text>
            <Text style={styles.title}>
              {"Let's set up your\n"}
              <Text style={{ color: Colors.accent }}>personal meal plan.</Text>
            </Text>
            <Text style={styles.subtitle}>
              Three quick questions and NOURISH will shape your planner,
              nutrition targets and grocery list around you.
            </Text>
            <View style={styles.logoWrap}>
              <Image
                source={require("@/assets/images/logo.png")}
                style={styles.logo}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel="Nourish logo"
              />
            </View>
          </>
        )}

        {step === 1 && (
          <>
            <Text style={styles.kicker}>Step 1 of 3</Text>
            <Text style={styles.title}>{"What's your goal?"}</Text>
            {renderOptions(GOALS, goal, setGoal)}
          </>
        )}

        {step === 2 && (
          <>
            <Text style={styles.kicker}>Step 2 of 3</Text>
            <Text style={styles.title}>Any dietary preference?</Text>
            {renderOptions(DIETS, diet, setDiet)}
          </>
        )}

        {step === 3 && (
          <>
            <Text style={styles.kicker}>Step 3 of 3</Text>
            <Text style={styles.title}>How many meals a day?</Text>
            <Text style={styles.subtitle}>Snacks count. You can change this later.</Text>
            <View style={styles.countRow}>
              {MEAL_COUNTS.map((n) => {
                const active = mealsPerDay === n;
                return (
                  <TouchableOpacity
                    key={n}
                    style={[styles.countPill, active && styles.countPillActive]}
                    onPress={() => setMealsPerDay(n)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[styles.countText, active && { color: Colors.onPrimary }]}>
                      {n}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {step === 4 && goal && (
          <>
            <View style={styles.doneBadge}>
              <Ionicons name="checkmark" size={48} color={Colors.onPrimary} />
            </View>
            <Text style={[styles.title, { textAlign: "center" }]}>{"You're all set!"}</Text>
            <View style={styles.summary}>
              <SummaryRow label="Goal" value={goalTitle} />
              <SummaryRow label="Diet" value={dietTitle} />
              <SummaryRow label="Meals per day" value={String(mealsPerDay)} />
              <SummaryRow
                label="Daily target"
                value={`${DEFAULT_CALORIES[goal].toLocaleString()} kcal`}
              />
            </View>
          </>
        )}
      </ScrollView>

      <TouchableOpacity
        style={[styles.button, !canContinue && styles.buttonDisabled]}
        onPress={next}
        disabled={!canContinue}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>
          {step === 0 ? "Get started" : step === STEPS - 1 ? "Create my plan" : "Continue"}
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={Type.label}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 8 },
  back: { width: MIN_TAP, height: MIN_TAP, alignItems: "center", justifyContent: "center" },
  progressTrack: { flex: 1, height: 8, borderRadius: 4, backgroundColor: Colors.cardRaised, marginRight: 12 },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: Colors.brand },
  content: { padding: 24, paddingTop: 32, flexGrow: 1 },
  kicker: { ...Type.label, color: Colors.accent, marginBottom: 10 },
  title: { ...Type.display, marginBottom: 12 },
  // Fills the space under the welcome text and centres the logo in it.
  logoWrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 24 },
  logo: { width: 240, height: Math.round((240 * 592) / 626) },
  subtitle: { ...Type.muted, fontSize: 17, lineHeight: 25, marginBottom: 24 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    borderWidth: 2,
    borderColor: Colors.card,
    padding: 16,
    marginTop: 12,
    minHeight: 72,
    ...Shadow,
  },
  optionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  optionTitle: { fontSize: 17, fontWeight: "800", color: Colors.text },
  optionHint: { fontSize: 14, color: Colors.textMuted, marginTop: 2 },
  countRow: { flexDirection: "row", gap: 12 },
  countPill: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow,
  },
  countPillActive: { backgroundColor: Colors.primary },
  countText: { fontSize: 30, fontWeight: "800", color: Colors.text },
  doneBadge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.accent,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  summary: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: 8, marginTop: 12, ...Shadow },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
  },
  summaryValue: { fontSize: 16, fontWeight: "800", color: Colors.text },
  button: {
    backgroundColor: Colors.primary,
    minHeight: 56,
    borderRadius: Radius.pill,
    marginHorizontal: 24,
    marginBottom: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.35 },
  buttonText: Type.button,
});
