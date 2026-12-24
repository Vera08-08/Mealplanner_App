import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Screen } from "@/components/Screen";
import { Colors, MacroColors, MealColors, MIN_TAP, Radius, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { MEAL_TYPES, MealType } from "@/data/recipes";
import {
  addDays,
  dayShort,
  formatLong,
  formatWeekRange,
  startOfWeek,
  toDateKey,
} from "@/lib/dates";
import { dayTotals, entryInfo } from "@/lib/nutrition";

export default function PlannerScreen() {
  const router = useRouter();
  const { user, profile } = useApp();
  const { plan, getDay, removeMeal } = usePlan();

  const todayKey = toDateKey(new Date());
  const [selected, setSelected] = useState(() => new Date());
  const weekStart = startOfWeek(selected);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const selectedKey = toDateKey(selected);
  const day = getDay(selectedKey);
  const totals = dayTotals(day);
  const target = profile?.calorieTarget ?? 2000;
  const pct = Math.min(totals.calories / target, 1);
  const over = totals.calories > target;

  const openPicker = (meal: MealType) =>
    router.push({ pathname: "/add-meal", params: { date: selectedKey, meal } });

  return (
    <Screen kicker={`Hi, ${user?.name ?? "there"}`} title="This week">
      {/* Week navigation */}
      <View style={styles.weekHeader}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setSelected(addDays(selected, -7))}
          accessibilityLabel="Previous week"
        >
          <Ionicons name="chevron-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.weekRange}>{formatWeekRange(weekStart)}</Text>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setSelected(addDays(selected, 7))}
          accessibilityLabel="Next week"
        >
          <Ionicons name="chevron-forward" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Day selector */}
      <View style={styles.dayRow}>
        {week.map((d) => {
          const key = toDateKey(d);
          const active = key === selectedKey;
          const isToday = key === todayKey;
          const hasMeals = Object.keys(plan[key] ?? {}).length > 0;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.dayPill, active && styles.dayPillActive]}
              onPress={() => setSelected(d)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={formatLong(d)}
            >
              <Text style={[styles.dayName, active && styles.onLime, isToday && !active && { color: Colors.lime }]}>
                {dayShort(d)}
              </Text>
              <Text style={[styles.dayNum, active && styles.onLime]}>{d.getDate()}</Text>
              <View
                style={[
                  styles.dot,
                  hasMeals && { backgroundColor: active ? Colors.onLime : Colors.lime },
                ]}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Daily summary */}
      <View style={styles.summary}>
        <View style={styles.summaryTop}>
          <View>
            <Text style={Type.label}>
              {selectedKey === todayKey ? "Today" : formatLong(selected)}
            </Text>
            <Text style={styles.kcal}>
              {totals.calories.toLocaleString()}
              <Text style={styles.kcalTarget}> / {target.toLocaleString()} kcal</Text>
            </Text>
          </View>
          <Text style={[styles.remaining, over && { color: Colors.coral }]}>
            {over
              ? `${(totals.calories - target).toLocaleString()} over`
              : `${(target - totals.calories).toLocaleString()} left`}
          </Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${pct * 100}%`, backgroundColor: over ? Colors.coral : Colors.lime },
            ]}
          />
        </View>
        <View style={styles.macroRow}>
          <Macro label="Protein" grams={totals.protein} color={MacroColors.protein} />
          <Macro label="Carbs" grams={totals.carbs} color={MacroColors.carbs} />
          <Macro label="Fat" grams={totals.fat} color={MacroColors.fat} />
        </View>
      </View>

      {/* Meal slots */}
      {MEAL_TYPES.map(({ key, label }) => {
        const entry = day[key];
        const color = MealColors[key];

        if (!entry) {
          return (
            <TouchableOpacity
              key={key}
              style={[styles.slot, styles.slotEmpty]}
              onPress={() => openPicker(key)}
              accessibilityRole="button"
              accessibilityLabel={`Add ${label.toLowerCase()}`}
            >
              <View style={[styles.slotBar, { backgroundColor: color }]} />
              <View style={styles.slotBody}>
                <Text style={[Type.label, { color }]}>{label}</Text>
                <Text style={styles.addText}>Add {label.toLowerCase()}</Text>
              </View>
              <View style={[styles.addCircle, { borderColor: color }]}>
                <Ionicons name="add" size={22} color={color} />
              </View>
            </TouchableOpacity>
          );
        }

        const info = entryInfo(entry);
        return (
          <View key={key} style={styles.slot}>
            <View style={[styles.slotBar, { backgroundColor: color }]} />
            <View style={styles.slotBody}>
              <Text style={[Type.label, { color }]}>{label}</Text>
              <Text style={styles.mealName} numberOfLines={2}>{info.name}</Text>
              <Text style={styles.mealMeta}>
                {info.calories} kcal
                {info.minutes ? ` · ${info.minutes} min` : ""}
                {`  ·  P ${info.protein}g  C ${info.carbs}g  F ${info.fat}g`}
              </Text>
            </View>
            <View style={styles.slotActions}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => openPicker(key)}
                accessibilityLabel={`Replace ${label.toLowerCase()}`}
              >
                <Ionicons name="swap-horizontal" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => removeMeal(selectedKey, key)}
                accessibilityLabel={`Remove ${label.toLowerCase()}`}
              >
                <Ionicons name="trash-outline" size={20} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
    </Screen>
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
  weekHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  weekRange: { fontSize: 16, fontWeight: "800", color: Colors.text },
  iconBtn: { width: MIN_TAP, height: MIN_TAP, alignItems: "center", justifyContent: "center" },
  dayRow: { flexDirection: "row", gap: 6, marginBottom: 20 },
  dayPill: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    minHeight: 72,
  },
  dayPillActive: { backgroundColor: Colors.lime },
  dayName: { fontSize: 11, fontWeight: "800", letterSpacing: 0.8, color: Colors.textMuted },
  dayNum: { fontSize: 20, fontWeight: "900", color: Colors.text, marginTop: 2 },
  onLime: { color: Colors.onLime },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 6, backgroundColor: "transparent" },
  summary: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, marginBottom: 20 },
  summaryTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  kcal: { fontSize: 30, fontWeight: "900", color: Colors.text, marginTop: 4 },
  kcalTarget: { fontSize: 15, fontWeight: "700", color: Colors.textMuted },
  remaining: { fontSize: 15, fontWeight: "800", color: Colors.lime, marginBottom: 6 },
  track: { height: 10, borderRadius: 5, backgroundColor: Colors.cardRaised, marginTop: 14, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
  macroRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  macro: { flexDirection: "row", alignItems: "center", gap: 6 },
  macroDot: { width: 10, height: 10, borderRadius: 5 },
  macroText: { fontSize: 14, color: Colors.textMuted },
  slot: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    marginBottom: 12,
    minHeight: 84,
    overflow: "hidden",
  },
  slotEmpty: { borderWidth: 1, borderColor: Colors.border, borderStyle: "dashed", backgroundColor: "transparent" },
  slotBar: { width: 6, alignSelf: "stretch" },
  slotBody: { flex: 1, paddingVertical: 14, paddingHorizontal: 14, gap: 4 },
  addText: { fontSize: 16, fontWeight: "700", color: Colors.textMuted },
  addCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  mealName: { fontSize: 17, fontWeight: "800", color: Colors.text },
  mealMeta: { fontSize: 13, color: Colors.textMuted },
  slotActions: { flexDirection: "row", marginRight: 4 },
});
