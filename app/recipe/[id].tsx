import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Backdrop, IconButton } from "@/components/Screen";
import { TagChip } from "@/components/TagChip";
import {
  Colors,
  MacroColors,
  MealTints,
  MIN_TAP,
  Radius,
  Shadow,
  Tints,
  Type,
} from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { getRecipe, MEAL_TYPES, MealType, Recipe } from "@/data/recipes";
import { addDays, dayShort, formatLong, toDateKey } from "@/lib/dates";
import { entryInfo, macroTargets } from "@/lib/nutrition";
import { FRAME_MAX_WIDTH } from "@/components/AppFrame";

export default function RecipeDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useApp();
  const recipe = id ? getRecipe(id) : undefined;

  const [sheetOpen, setSheetOpen] = useState(false);
  const [added, setAdded] = useState<string | null>(null);

  if (!recipe) {
    return (
      <SafeAreaView style={styles.safe}>
        <Backdrop />
        <View style={styles.topBar}>
          <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        </View>
        <Text style={[Type.muted, { padding: 24 }]}>That recipe could not be found.</Text>
      </SafeAreaView>
    );
  }

  const targets = macroTargets(profile?.calorieTarget ?? 2000, profile?.goal ?? "healthy");
  const bestFor = recipe.mealTypes
    .map((m) => MEAL_TYPES.find((t) => t.key === m)!.label)
    .join(", ");

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Backdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <IconButton icon="chevron-back" label="Back" onPress={() => router.back()} />
        </View>

        {/* Hero tile */}
        <View style={[styles.hero, { backgroundColor: MealTints[recipe.mealTypes[0]] }]}>
          <Text style={styles.heroEmoji} accessibilityElementsHidden importantForAccessibility="no">
            {recipe.emoji}
          </Text>
          <View style={styles.kcalBadge}>
            <Ionicons name="flame" size={14} color={Colors.brand} />
            <Text style={styles.kcalText}>{recipe.calories} kcal</Text>
          </View>
        </View>

        <Text style={styles.title} accessibilityRole="header">{recipe.name}</Text>
        {(recipe.tags.length > 0 || recipe.vegetarian) && (
          <View style={styles.tags}>
            {recipe.tags.map((t) => <TagChip key={t} tag={t} />)}
            {recipe.vegetarian && !recipe.tags.includes("Vegan") && (
              <View style={styles.plainChip}><Text style={styles.plainChipText}>Vegetarian</Text></View>
            )}
          </View>
        )}

        {/* Info tiles */}
        <View style={styles.infoRow}>
          <InfoTile label="Time" value={`${recipe.minutes}`} unit="min" tint={Tints.peach} />
          <InfoTile label="Calories" value={`${recipe.calories}`} unit="kcal" tint={Tints.sky} />
          <InfoTile label="Serves" value="1" tint={Tints.olive} />
          <InfoTile label="Steps" value={`${recipe.steps.length}`} tint={Tints.blush} />
        </View>

        {/* Nutrition */}
        <View style={styles.sectionHead}>
          <Text style={Type.heading}>Nutrition summary</Text>
          <Text style={Type.label}>Per serving</Text>
        </View>
        <View style={styles.macroRow}>
          <MacroCard label="Protein" grams={recipe.protein} target={targets.protein} color={MacroColors.protein} />
          <MacroCard label="Carbs" grams={recipe.carbs} target={targets.carbs} color={MacroColors.carbs} />
          <MacroCard label="Fat" grams={recipe.fat} target={targets.fat} color={MacroColors.fat} />
        </View>
        <Text style={styles.note}>Bars show the share of your daily target. Values are estimates.</Text>

        {/* Ingredients */}
        <View style={styles.sectionHead}>
          <Text style={Type.heading}>Ingredients</Text>
          <Text style={Type.label}>{recipe.ingredients.length} items</Text>
        </View>
        <View style={styles.card}>
          {recipe.ingredients.map((ing, i) => (
            <View key={ing.name} style={[styles.ingRow, i > 0 && styles.divider]}>
              <View style={styles.ingDot} />
              <Text style={styles.ingName}>{ing.name}</Text>
              <Text style={styles.ingQty}>{ing.quantity}</Text>
            </View>
          ))}
        </View>

        {/* Steps */}
        <View style={styles.sectionHead}>
          <Text style={Type.heading}>Method</Text>
          <Text style={Type.label}>Best for {bestFor.toLowerCase()}</Text>
        </View>
        <View style={styles.card}>
          {recipe.steps.map((step, i) => (
            <View key={i} style={[styles.stepRow, i > 0 && styles.divider]}>
              <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Bottom action */}
      <SafeAreaView edges={["bottom"]} style={styles.bottom}>
        {added && (
          <View style={styles.banner} accessibilityLiveRegion="polite">
            <Ionicons name="checkmark-circle" size={20} color={Colors.olive} />
            <Text style={styles.bannerText}>Added to {added}</Text>
            <TouchableOpacity onPress={() => router.navigate("/planner")} style={styles.bannerLink} accessibilityRole="link">
              <Text style={styles.bannerLinkText}>View plan</Text>
            </TouchableOpacity>
          </View>
        )}
        <TouchableOpacity style={styles.addBtn} onPress={() => setSheetOpen(true)} accessibilityRole="button">
          <Ionicons name="add" size={22} color={Colors.onPrimary} />
          <Text style={Type.button}>Add to plan</Text>
        </TouchableOpacity>
      </SafeAreaView>

      <AddToPlanSheet
        recipe={recipe}
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onAdded={(where) => {
          setSheetOpen(false);
          setAdded(where);
        }}
      />
    </SafeAreaView>
  );
}

function InfoTile({ label, value, unit, tint }: { label: string; value: string; unit?: string; tint: string }) {
  return (
    <View style={[styles.infoTile, { backgroundColor: tint }]} accessible accessibilityLabel={`${label}: ${value} ${unit ?? ""}`}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>
        {value}
        {unit && <Text style={styles.infoUnit}> {unit}</Text>}
      </Text>
    </View>
  );
}

function MacroCard({ label, grams, target, color }: { label: string; grams: number; target: number; color: string }) {
  const pct = target > 0 ? Math.min(grams / target, 1) : 0;
  return (
    <View
      style={styles.macroCard}
      accessible
      accessibilityLabel={`${label}: ${grams} grams, ${Math.round(pct * 100)} percent of your daily target`}
    >
      <Text style={styles.macroLabel}>{label}</Text>
      <View style={styles.macroTrack}>
        <View style={[styles.macroFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.macroValue}>{grams} g</Text>
    </View>
  );
}

/** Bottom sheet: pick a day this week and a meal slot, then add the recipe. */
function AddToPlanSheet({
  recipe,
  visible,
  onClose,
  onAdded,
}: {
  recipe: Recipe;
  visible: boolean;
  onClose: () => void;
  onAdded: (where: string) => void;
}) {
  const { getDay, setMeal } = usePlan();
  const days = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
  const [dayIndex, setDayIndex] = useState(0);
  const [meal, setMealType] = useState<MealType>(recipe.mealTypes[0]);

  const date = days[dayIndex];
  const key = toDateKey(date);
  const current = getDay(key)[meal];
  const mealLabel = MEAL_TYPES.find((m) => m.key === meal)!.label;
  const dayLabel = dayIndex === 0 ? "today" : formatLong(date).split(",")[0];
  const sameRecipe = current?.kind === "recipe" && current.recipeId === recipe.id;

  const confirm = () => {
    setMeal(key, meal, { kind: "recipe", recipeId: recipe.id });
    onAdded(`${dayLabel}'s ${mealLabel.toLowerCase()}`);
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        {/* Tapping outside closes. Kept out of the Tab order on the web, where Escape closes. */}
        <Pressable
          accessibilityRole="button"
          style={[StyleSheet.absoluteFill, styles.scrim]}
          onPress={onClose}
          accessibilityLabel="Close"
          focusable={false}
        />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.grabber} />
          <Text style={[Type.heading, { marginBottom: 4 }]}>Add to plan</Text>
          <Text style={[Type.muted, { marginBottom: 16 }]} numberOfLines={1}>{recipe.name}</Text>

          <Text style={styles.sheetLabel}>Day</Text>
          <View style={styles.dayRow}>
            {days.map((d, i) => {
              const active = i === dayIndex;
              return (
                <TouchableOpacity
                  key={i}
                  style={[styles.dayChip, active && styles.dayChipActive]}
                  onPress={() => setDayIndex(i)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={i === 0 ? "Today" : formatLong(d)}
                >
                  <Text style={[styles.dayChipName, active && styles.onInk]}>
                    {i === 0 ? "Today" : dayShort(d).charAt(0) + dayShort(d).slice(1).toLowerCase()}
                  </Text>
                  <Text style={[styles.dayChipNum, active && styles.onInk]}>{d.getDate()}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.sheetLabel}>Meal</Text>
          <View style={styles.mealRow}>
            {recipe.mealTypes.map((m) => {
              const active = m === meal;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.mealChip, active && styles.dayChipActive]}
                  onPress={() => setMealType(m)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.mealChipText, active && styles.onInk]}>
                    {MEAL_TYPES.find((t) => t.key === m)!.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.replaceNote, !current && { opacity: 0 }]} accessibilityLiveRegion="polite">
            {sameRecipe
              ? "Already planned for this slot."
              : current
                ? `Replaces ${entryInfo(current).name}.`
                : " "}
          </Text>

          <TouchableOpacity
            style={[styles.addBtn, sameRecipe && { opacity: 0.4 }]}
            onPress={confirm}
            disabled={sameRecipe}
            accessibilityRole="button"
          >
            <Text style={Type.button}>
              {current && !sameRecipe ? "Replace" : "Add to"} {dayLabel}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingBottom: 140 },
  topBar: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8 },
  hero: { height: 230, borderRadius: Radius.lg, alignItems: "center", justifyContent: "center", marginTop: 4 },
  heroEmoji: { fontSize: 110 },
  kcalBadge: {
    position: "absolute",
    left: 14,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  kcalText: { fontSize: 13, fontWeight: "700", color: Colors.text },
  title: { ...Type.display, fontSize: 28, textAlign: "center", marginTop: 20 },
  tags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6, marginTop: 10 },
  plainChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.pill, backgroundColor: Colors.cardRaised },
  plainChipText: { fontSize: 13, fontWeight: "700", color: Colors.text },
  infoRow: { flexDirection: "row", gap: 8, marginTop: 22 },
  infoTile: { flex: 1, borderRadius: Radius.md, paddingVertical: 12, alignItems: "center" },
  infoLabel: { fontSize: 12, fontWeight: "500", color: Colors.textMuted },
  infoValue: { fontSize: 18, fontWeight: "700", color: Colors.text, marginTop: 2 },
  infoUnit: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginTop: 26, marginBottom: 12 },
  macroRow: { flexDirection: "row", gap: 8 },
  macroCard: { flex: 1, backgroundColor: Colors.card, borderRadius: Radius.md, padding: 12, ...Shadow },
  macroLabel: { fontSize: 13, color: Colors.textMuted },
  macroTrack: { height: 5, borderRadius: 3, backgroundColor: Colors.cardRaised, marginVertical: 10, overflow: "hidden" },
  macroFill: { height: 5, borderRadius: 3 },
  macroValue: { fontSize: 18, fontWeight: "700", color: Colors.text },
  note: { ...Type.muted, fontSize: 12, marginTop: 8 },
  card: { backgroundColor: Colors.card, borderRadius: Radius.md, paddingHorizontal: 16, ...Shadow },
  divider: { borderTopWidth: 1, borderTopColor: Colors.border },
  ingRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 13 },
  ingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: Colors.brand },
  ingName: { flex: 1, fontSize: 15, color: Colors.text },
  ingQty: { fontSize: 14, fontWeight: "600", color: Colors.textMuted },
  stepRow: { flexDirection: "row", gap: 12, paddingVertical: 14 },
  stepNum: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  stepNumText: { fontSize: 13, fontWeight: "700", color: Colors.accent },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22, color: Colors.text },
  bottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    backgroundColor: "rgba(246,242,238,0.94)",
  },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    paddingLeft: 14,
    marginBottom: 10,
    ...Shadow,
  },
  bannerText: { flex: 1, fontSize: 15, fontWeight: "600", color: Colors.text },
  bannerLink: { minHeight: MIN_TAP, paddingHorizontal: 14, justifyContent: "center" },
  bannerLinkText: { fontSize: 15, fontWeight: "700", color: Colors.accent },
  addBtn: {
    flexDirection: "row",
    gap: 8,
    minHeight: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  scrim: { backgroundColor: "rgba(22,20,18,0.35)" },
  sheet: {
    width: "100%",
    maxWidth: FRAME_MAX_WIDTH, // a modal renders outside the app column on the web
    alignSelf: "center",
    backgroundColor: Colors.background,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  grabber: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: Colors.border, marginBottom: 14 },
  sheetLabel: { ...Type.label, marginBottom: 8 },
  dayRow: { flexDirection: "row", gap: 6, marginBottom: 18 },
  dayChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: Radius.sm,
    backgroundColor: Colors.card,
    minHeight: 56,
    justifyContent: "center",
  },
  dayChipActive: { backgroundColor: Colors.ink },
  dayChipName: { fontSize: 11, fontWeight: "600", color: Colors.textMuted },
  dayChipNum: { fontSize: 16, fontWeight: "700", color: Colors.text, marginTop: 2 },
  onInk: { color: Colors.onPrimary },
  mealRow: { flexDirection: "row", gap: 8 },
  mealChip: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: Radius.pill,
    backgroundColor: Colors.card,
    justifyContent: "center",
  },
  mealChipText: { fontSize: 15, fontWeight: "600", color: Colors.text },
  replaceNote: { ...Type.muted, fontSize: 14, marginTop: 14, marginBottom: 10 },
});
