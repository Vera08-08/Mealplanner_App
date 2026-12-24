import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Screen } from "@/components/Screen";
import { Colors, MacroColors, MealColors, MIN_TAP, Radius, Shadow, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { MEAL_TYPES } from "@/data/recipes";
import { addDays, formatLong, toDateKey } from "@/lib/dates";
import { dayTotals, entryInfo, macroTargets } from "@/lib/nutrition";

// FR4 — daily calorie ring and macro bars against the user's targets.
export default function NutritionScreen() {
  const { profile } = useApp();
  const { getDay } = usePlan();
  const [date, setDate] = useState(() => new Date());

  if (!profile) return null;

  const key = toDateKey(date);
  const isToday = key === toDateKey(new Date());
  const day = getDay(key);
  const totals = dayTotals(day);
  const target = profile.calorieTarget;
  const macros = macroTargets(target, profile.goal);
  const over = totals.calories > target;

  const planned = MEAL_TYPES.flatMap(({ key: meal, label }) => {
    const entry = day[meal];
    return entry ? [{ meal, label, info: entryInfo(entry) }] : [];
  });

  return (
    <Screen kicker={isToday ? "Today" : formatLong(date)} title="Nutrition">
      {/* Day stepper */}
      <View style={styles.stepper}>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setDate(addDays(date, -1))}
          accessibilityLabel="Previous day"
        >
          <Ionicons name="chevron-back" size={22} color={Colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setDate(new Date())}
          disabled={isToday}
          style={styles.stepperLabel}
          accessibilityLabel={isToday ? formatLong(date) : "Jump to today"}
        >
          <Text style={styles.stepperText}>{formatLong(date)}</Text>
          {!isToday && <Text style={styles.todayLink}>Back to today</Text>}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => setDate(addDays(date, 1))}
          accessibilityLabel="Next day"
        >
          <Ionicons name="chevron-forward" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* Calorie ring */}
      <View style={styles.card}>
        <View style={styles.ringWrap}>
          <Ring
            size={200}
            stroke={18}
            progress={totals.calories / target}
            color={over ? Colors.coral : Colors.accent}
          />
          <View style={styles.ringCenter} pointerEvents="none">
            <Text style={styles.ringValue}>{totals.calories.toLocaleString()}</Text>
            <Text style={styles.ringUnit}>of {target.toLocaleString()} kcal</Text>
          </View>
        </View>
        <Text
          style={[styles.remaining, over && { color: Colors.coral }]}
          accessibilityLiveRegion="polite"
        >
          {over
            ? `${(totals.calories - target).toLocaleString()} kcal over target`
            : `${(target - totals.calories).toLocaleString()} kcal left`}
        </Text>
      </View>

      {/* Macro bars */}
      <View style={styles.card}>
        <Text style={Type.heading}>Macros</Text>
        <MacroBar label="Protein" value={totals.protein} target={macros.protein} color={MacroColors.protein} />
        <MacroBar label="Carbs" value={totals.carbs} target={macros.carbs} color={MacroColors.carbs} />
        <MacroBar label="Fat" value={totals.fat} target={macros.fat} color={MacroColors.fat} />
      </View>

      {/* Per-meal breakdown */}
      <View style={styles.card}>
        <Text style={[Type.heading, { marginBottom: 4 }]}>By meal</Text>
        {planned.length === 0 ? (
          <Text style={Type.muted}>
            Nothing planned for this day yet. Add meals in the Planner tab to see your totals here.
          </Text>
        ) : (
          planned.map(({ meal, label, info }) => (
            <View key={meal} style={styles.mealRow}>
              <View style={[styles.mealDot, { backgroundColor: MealColors[meal] }]} />
              <View style={{ flex: 1 }}>
                <Text style={[Type.label, { color: MealColors[meal] }]}>{label}</Text>
                <Text style={styles.mealName} numberOfLines={1}>{info.name}</Text>
              </View>
              <Text style={styles.mealKcal}>{info.calories} kcal</Text>
            </View>
          ))
        )}
      </View>

      <Text style={styles.note}>
        Values are estimates for guidance only, not medical advice.
      </Text>
    </Screen>
  );
}

function Ring({
  size,
  stroke,
  progress,
  color,
}: {
  size: number;
  stroke: number;
  progress: number;
  color: string;
}) {
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(progress, 1));
  return (
    <Svg width={size} height={size} accessibilityElementsHidden importantForAccessibility="no">
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={Colors.cardRaised} strokeWidth={stroke} fill="none" />
      {clamped > 0 && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - clamped)}
          // Start at 12 o'clock rather than 3 o'clock.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </Svg>
  );
}

function MacroBar({
  label,
  value,
  target,
  color,
}: {
  label: string;
  value: number;
  target: number;
  color: string;
}) {
  const pct = target > 0 ? Math.min(value / target, 1) : 0;
  return (
    <View
      style={styles.macro}
      accessible
      accessibilityLabel={`${label}: ${value} of ${target} grams`}
    >
      <View style={styles.macroTop}>
        <Text style={styles.macroLabel}>{label}</Text>
        <Text style={styles.macroValue}>
          {value}
          <Text style={styles.macroTarget}> / {target} g</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  stepperLabel: { alignItems: "center", minHeight: MIN_TAP, justifyContent: "center" },
  stepperText: { fontSize: 16, fontWeight: "800", color: Colors.text },
  todayLink: { fontSize: 13, fontWeight: "700", color: Colors.accent, marginTop: 2 },
  iconBtn: { width: MIN_TAP, height: MIN_TAP, borderRadius: MIN_TAP / 2, backgroundColor: Colors.card, alignItems: "center", justifyContent: "center", ...Shadow },
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, marginBottom: 16, ...Shadow },
  ringWrap: { alignSelf: "center", alignItems: "center", justifyContent: "center" },
  ringCenter: { position: "absolute", alignItems: "center" },
  ringValue: { fontSize: 38, fontWeight: "800", color: Colors.text },
  ringUnit: { fontSize: 14, fontWeight: "700", color: Colors.textMuted },
  remaining: { textAlign: "center", fontSize: 16, fontWeight: "800", color: Colors.accent, marginTop: 14 },
  macro: { marginTop: 14 },
  macroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 },
  macroLabel: { fontSize: 15, fontWeight: "700", color: Colors.text },
  macroValue: { fontSize: 16, fontWeight: "800", color: Colors.text },
  macroTarget: { fontSize: 14, fontWeight: "700", color: Colors.textMuted },
  track: { height: 10, borderRadius: 5, backgroundColor: Colors.cardRaised, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
  mealRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  mealDot: { width: 10, height: 10, borderRadius: 5 },
  mealName: { fontSize: 16, fontWeight: "700", color: Colors.text, marginTop: 2 },
  mealKcal: { fontSize: 15, fontWeight: "800", color: Colors.text },
  note: { ...Type.muted, fontSize: 13, textAlign: "center", marginTop: 4 },
});
