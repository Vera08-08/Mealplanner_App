import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Card, IconButton, Screen } from "@/components/Screen";
import { useToast } from "@/components/Toast";
import {
  Colors,
  MacroColors,
  MealColors,
  MealTints,
  MIN_TAP,
  Radius,
  Shadow,
  Type,
} from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { useNotifications } from "@/context/NotificationContext";
import { usePlan } from "@/context/PlanContext";
import { MEAL_TYPES, MealType } from "@/data/recipes";
import { addDays, dayShort, formatLong, formatWeekRange, startOfWeek, toDateKey } from "@/lib/dates";
import { dayTotals, entryInfo } from "@/lib/nutrition";

// FR3: weekly planner with breakfast, lunch, dinner and snack slots per day.
export default function PlannerScreen() {
  const router = useRouter();
  const { user, profile } = useApp();
  const { plan, getDay, setMeal, removeMeal } = usePlan();
  const { unread } = useNotifications();
  const toast = useToast();

  const todayKey = toDateKey(new Date());
  const [selected, setSelected] = useState(() => new Date());
  const weekStart = startOfWeek(selected);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const selectedKey = toDateKey(selected);
  const isToday = selectedKey === todayKey;
  const day = getDay(selectedKey);
  const totals = dayTotals(day);
  const target = profile?.calorieTarget ?? 2000;
  const pct = totals.calories / target;
  const over = totals.calories > target;
  const plannedCount = MEAL_TYPES.filter(({ key }) => day[key]).length;
  const firstEmpty = MEAL_TYPES.find(({ key }) => !day[key]);

  const openPicker = (meal: MealType) =>
    router.push({ pathname: "/add-meal", params: { date: selectedKey, meal } });

  return (
    <Screen
      variant="hero"
      kicker={formatLong(new Date())}
      title={`${user?.name ?? "Your"}'s plan`}
      right={
        <View style={styles.headerBtns}>
          <View>
            <IconButton
              glass
              icon={unread ? "notifications" : "notifications-outline"}
              label={unread ? `Notifications, ${unread} new` : "Notifications"}
              onPress={() => router.push("/notifications")}
            />
            {unread > 0 && (
              <View style={styles.badge} pointerEvents="none">
                <Text style={styles.badgeText}>{unread > 9 ? "9+" : unread}</Text>
              </View>
            )}
          </View>
          {firstEmpty && (
            <IconButton
              glass
              icon="add"
              label={`Add ${firstEmpty.label.toLowerCase()}`}
              onPress={() => openPicker(firstEmpty.key)}
            />
          )}
        </View>
      }
    >
      {/* Daily balance, large on the orange header */}
      <View
        style={styles.hero}
        accessible
        accessibilityLabel={`${Math.abs(target - totals.calories)} calories ${over ? "over target" : "left"}, ${Math.round(pct * 100)} percent of target`}
      >
        <Text style={styles.heroBig}>
          {Math.abs(target - totals.calories).toLocaleString()}
          <Text style={styles.heroUnit}> kcal</Text>
        </Text>
        <Text style={styles.heroSub}>
          {over ? "over target" : isToday ? "left today" : `left on ${formatLong(selected).split(",")[0]}`}
          {"  ·  "}
          {Math.round(pct * 100)}%
        </Text>
      </View>

      {/* Week navigation */}
      <View style={styles.weekHeader}>
        <RoundButton icon="chevron-back" label="Previous week" onPress={() => setSelected(addDays(selected, -7))} />
        <Text style={styles.weekRange}>{formatWeekRange(weekStart)}</Text>
        <RoundButton icon="chevron-forward" label="Next week" onPress={() => setSelected(addDays(selected, 7))} />
      </View>

      {/* Day selector */}
      <View style={styles.dayRow}>
        {week.map((d) => {
          const key = toDateKey(d);
          const active = key === selectedKey;
          const today = key === todayKey;
          const hasMeals = Object.keys(plan[key] ?? {}).length > 0;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.dayPill, active && styles.dayPillActive]}
              onPress={() => setSelected(d)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${formatLong(d)}${today ? ", today" : ""}${hasMeals ? ", has meals" : ""}`}
            >
              <Text style={[styles.dayName, today && { color: Colors.accent }]}>
                {dayShort(d).charAt(0) + dayShort(d).slice(1).toLowerCase()}
              </Text>
              <View style={[styles.dayNumWrap, active && styles.dayNumWrapActive]}>
                <Text style={[styles.dayNum, active && { color: Colors.onPrimary }]}>{d.getDate()}</Text>
              </View>
              <View style={[styles.dot, hasMeals && { backgroundColor: Colors.brand }]} />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Progress */}
      <Card style={styles.progress}>
        <View style={styles.rowBetween}>
          <Text style={Type.heading}>Daily balance</Text>
          <TouchableOpacity
            style={styles.chip}
            onPress={() => router.navigate("/nutrition")}
            accessibilityRole="link"
          >
            <Text style={styles.chipText}>View report</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${Math.min(pct, 1) * 100}%`, backgroundColor: over ? Colors.coral : Colors.brand },
            ]}
          />
        </View>
        <View style={styles.rowBetween}>
          <Text style={styles.progressText}>
            {totals.calories.toLocaleString()} / {target.toLocaleString()} kcal
          </Text>
          <Text style={[styles.progressPct, over && { color: Colors.coral }]}>{Math.round(pct * 100)}%</Text>
        </View>
        <View style={styles.macroRow}>
          <Macro label="Protein" grams={totals.protein} color={MacroColors.protein} />
          <Macro label="Carbs" grams={totals.carbs} color={MacroColors.carbs} />
          <Macro label="Fat" grams={totals.fat} color={MacroColors.fat} />
        </View>
      </Card>

      {/* Meals for the day */}
      <View style={[styles.rowBetween, { marginBottom: 12 }]}>
        <Text style={Type.heading}>{isToday ? "Today's plan" : formatLong(selected)}</Text>
        <Text style={Type.label}>{plannedCount} of {MEAL_TYPES.length} planned</Text>
      </View>

      {MEAL_TYPES.map(({ key, label }) => {
        const entry = day[key];
        const color = MealColors[key];
        const tint = MealTints[key];

        if (!entry) {
          return (
            <TouchableOpacity
              key={key}
              style={[styles.slot, styles.slotEmpty]}
              onPress={() => openPicker(key)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${label.toLowerCase()}`}
            >
              <View style={[styles.thumb, { backgroundColor: tint }]}>
                <Ionicons name="add" size={26} color={color} />
              </View>
              <View style={styles.slotBody}>
                <MealChip label={label} color={color} tint={tint} />
                <Text style={styles.addText}>Add {label.toLowerCase()}</Text>
              </View>
            </TouchableOpacity>
          );
        }

        const info = entryInfo(entry);
        return (
          <View key={key} style={styles.slot}>
            <View style={[styles.thumb, { backgroundColor: tint }]}>
              <Text style={styles.emoji}>{info.emoji}</Text>
            </View>
            <View style={styles.slotBody}>
              <MealChip label={label} color={color} tint={tint} />
              <Text style={styles.mealName} numberOfLines={2}>{info.name}</Text>
              <Text style={styles.mealMeta}>
                {info.calories} kcal{info.minutes ? ` · ${info.minutes} min` : ""}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => openPicker(key)}
              accessibilityRole="button"
              accessibilityLabel={`Replace ${label.toLowerCase()}`}
            >
              <Ionicons name="swap-horizontal" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => {
                const removed = entry;
                const day = selectedKey;
                removeMeal(day, key);
                toast({
                  message: `${label} removed`,
                  icon: "trash-outline",
                  action: { label: "Undo", onPress: () => setMeal(day, key, removed) },
                });
              }}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${label.toLowerCase()}`}
            >
              <Ionicons name="trash-outline" size={20} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        );
      })}

      {firstEmpty && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => openPicker(firstEmpty.key)}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={22} color={Colors.onPrimary} />
          <Text style={styles.addButtonText}>Add a meal</Text>
        </TouchableOpacity>
      )}
    </Screen>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity accessibilityRole="button" style={styles.roundBtn} onPress={onPress} accessibilityLabel={label}>
      <Ionicons name={icon} size={20} color={Colors.text} />
    </TouchableOpacity>
  );
}

function MealChip({ label, color, tint }: { label: string; color: string; tint: string }) {
  return (
    <View style={[styles.mealChip, { backgroundColor: tint }]}>
      <Text style={[styles.mealChipText, { color }]}>{label}</Text>
    </View>
  );
}

function Macro({ label, grams, color }: { label: string; grams: number; color: string }) {
  return (
    <View style={styles.macro}>
      <View style={[styles.macroDot, { backgroundColor: color }]} />
      <Text style={styles.macroText}>
        <Text style={{ color: Colors.text, fontWeight: "800" }}>{grams}g</Text> {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerBtns: { flexDirection: "row", gap: 10 },
  badge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: Colors.ink,
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: Colors.onPrimary, fontSize: 11, fontWeight: "800" },
  hero: { marginTop: -4, marginBottom: 28 },
  heroBig: { fontSize: 56, fontWeight: "700", color: Colors.onPrimary, letterSpacing: -1.5 },
  heroUnit: { fontSize: 24, fontWeight: "700", letterSpacing: 0 },
  heroSub: { fontSize: 20, fontWeight: "700", color: Colors.onPrimary, marginTop: 2 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  weekHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  weekRange: { fontSize: 16, fontWeight: "700", color: Colors.text },
  roundBtn: {
    width: MIN_TAP,
    height: MIN_TAP,
    borderRadius: MIN_TAP / 2,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow,
  },
  dayRow: { flexDirection: "row", gap: 6, marginBottom: 20 },
  dayPill: {
    flex: 1,
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    borderWidth: 1.5,
    borderColor: Colors.card,
    ...Shadow,
  },
  dayPillActive: { borderColor: Colors.brand, backgroundColor: Colors.brandSoft },
  dayName: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  dayNumWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
    backgroundColor: Colors.cardRaised,
  },
  dayNumWrapActive: { backgroundColor: Colors.ink },
  dayNum: { fontSize: 15, fontWeight: "800", color: Colors.text },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 6, backgroundColor: "transparent" },
  progress: { marginBottom: 24, gap: 12 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.pill,
    backgroundColor: Colors.cardRaised,
    justifyContent: "center",
  },
  chipText: { fontSize: 13, fontWeight: "700", color: Colors.text },
  track: { height: 10, borderRadius: 5, backgroundColor: Colors.cardRaised, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
  progressText: { fontSize: 14, fontWeight: "600", color: Colors.textMuted },
  progressPct: { fontSize: 14, fontWeight: "800", color: Colors.text },
  macroRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 2 },
  macro: { flexDirection: "row", alignItems: "center", gap: 6 },
  macroDot: { width: 8, height: 8, borderRadius: 4 },
  macroText: { fontSize: 13, color: Colors.textMuted },
  slot: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: 12,
    minHeight: 88,
    ...Shadow,
  },
  slotEmpty: {
    backgroundColor: "rgba(255,255,255,0.55)",
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: "dashed",
    shadowOpacity: 0,
    elevation: 0,
  },
  thumb: { width: 64, height: 64, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  emoji: { fontSize: 32 },
  slotBody: { flex: 1, gap: 4, alignItems: "flex-start" },
  mealChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: Radius.pill },
  mealChipText: { fontSize: 12, fontWeight: "700" },
  addText: { fontSize: 16, fontWeight: "700", color: Colors.textMuted },
  mealName: { fontSize: 16, fontWeight: "700", color: Colors.text },
  mealMeta: { fontSize: 13, color: Colors.textMuted },
  iconBtn: { width: 44, height: MIN_TAP, alignItems: "center", justifyContent: "center" },
  addButton: {
    flexDirection: "row",
    gap: 8,
    minHeight: 56,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  addButtonText: Type.button,
});
