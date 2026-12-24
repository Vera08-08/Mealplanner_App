import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Card, IconButton, Screen } from "@/components/Screen";
import { Colors, MacroColors, MealColors, MIN_TAP, Radius, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { MEAL_TYPES } from "@/data/recipes";
import { addDays, dayShort, formatLong, startOfWeek, toDateKey } from "@/lib/dates";
import { dayTotals, entryInfo, macroTargets } from "@/lib/nutrition";

type IconName = keyof typeof Ionicons.glyphMap;

// FR4: daily calories and macros against the user's targets, plus the week at a glance.
export default function NutritionScreen() {
  const { profile } = useApp();
  const { getDay } = usePlan();
  const [date, setDate] = useState(() => new Date());

  if (!profile) return null;

  const todayKey = toDateKey(new Date());
  const key = toDateKey(date);
  const isToday = key === todayKey;
  const day = getDay(key);
  const totals = dayTotals(day);
  const target = profile.calorieTarget;
  const macros = macroTargets(target, profile.goal);
  const over = totals.calories > target;

  const weekStart = startOfWeek(date);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return { date: d, key: toDateKey(d), calories: dayTotals(getDay(toDateKey(d))).calories };
  });

  const planned = MEAL_TYPES.flatMap(({ key: meal, label }) => {
    const entry = day[meal];
    return entry ? [{ meal, label, info: entryInfo(entry) }] : [];
  });

  return (
    <Screen kicker={isToday ? "Today" : formatLong(date)} title="Nutrition">
      {/* Day stepper */}
      <View style={styles.stepper}>
        <IconButton icon="chevron-back" label="Previous day" onPress={() => setDate(addDays(date, -1))} />
        <TouchableOpacity accessibilityRole="button"
          onPress={() => setDate(new Date())}
          disabled={isToday}
          style={styles.stepperLabel}
          accessibilityLabel={isToday ? formatLong(date) : "Jump to today"}
        >
          <Text style={styles.stepperText}>{formatLong(date)}</Text>
          {!isToday && <Text style={styles.todayLink}>Back to today</Text>}
        </TouchableOpacity>
        <IconButton icon="chevron-forward" label="Next day" onPress={() => setDate(addDays(date, 1))} />
      </View>

      {/* Food: calories with ring, macros as dot grids */}
      <Card style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="restaurant-outline" size={18} color={Colors.textMuted} />
          <Text style={styles.cardTitle}>{isToday ? "Today's food" : "Food"}</Text>
        </View>
        <View style={styles.foodTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kcalBig}>
              {totals.calories.toLocaleString()}
              <Text style={styles.kcalUnit}> kcal</Text>
            </Text>
            <Text
              style={[styles.remaining, over && { color: Colors.coral }]}
              accessibilityLiveRegion="polite"
            >
              {over
                ? `${(totals.calories - target).toLocaleString()} over your ${target.toLocaleString()} target`
                : `${(target - totals.calories).toLocaleString()} left of ${target.toLocaleString()}`}
            </Text>
          </View>
          <View style={styles.ringWrap}>
            <Ring size={84} stroke={10} progress={totals.calories / target} color={over ? Colors.coral : Colors.brand} />
            <Text style={styles.ringPct}>{Math.round((totals.calories / target) * 100)}%</Text>
          </View>
        </View>
        <View style={styles.macroRow}>
          <MacroDots label="Protein" icon="barbell-outline" value={totals.protein} target={macros.protein} color={MacroColors.protein} />
          <MacroDots label="Carbs" icon="leaf-outline" value={totals.carbs} target={macros.carbs} color={MacroColors.carbs} />
          <MacroDots label="Fat" icon="water-outline" value={totals.fat} target={macros.fat} color={MacroColors.fat} />
        </View>
      </Card>

      {/* Week: one bar per day, tap to open that day */}
      <Card style={styles.card}>
        <View style={styles.cardTitleRow}>
          <Ionicons name="stats-chart-outline" size={18} color={Colors.textMuted} />
          <Text style={styles.cardTitle}>Calorie balance</Text>
        </View>
        <Text style={[Type.heading, { marginBottom: 16 }]}>This week</Text>
        <View style={styles.bars}>
          {week.map((d) => (
            <DayBar
              key={d.key}
              label={dayShort(d.date).charAt(0) + dayShort(d.date).slice(1, 3).toLowerCase()}
              fullLabel={formatLong(d.date)}
              pct={d.calories / target}
              selected={d.key === key}
              today={d.key === todayKey}
              onPress={() => setDate(d.date)}
            />
          ))}
        </View>
      </Card>

      {/* Per-meal breakdown */}
      <Card style={styles.card}>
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
      </Card>

      <Text style={styles.note}>Values are estimates for guidance only, not medical advice.</Text>
    </Screen>
  );
}

function Ring({ size, stroke, progress, color }: { size: number; stroke: number; progress: number; color: string }) {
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

const DOT_COLS = 7;
const DOT_ROWS = 5;

/** Grid of dots that fills from the bottom row up as the macro nears its target. */
function MacroDots({
  label,
  icon,
  value,
  target,
  color,
}: {
  label: string;
  icon: IconName;
  value: number;
  target: number;
  color: string;
}) {
  const total = DOT_COLS * DOT_ROWS;
  const filled = target > 0 ? Math.min(Math.round((value / target) * total), total) : 0;
  return (
    <View style={styles.macro} accessible accessibilityLabel={`${label}: ${value} of ${target} grams`}>
      <View style={styles.dotGrid}>
        {Array.from({ length: DOT_ROWS }, (_, row) => (
          <View key={row} style={styles.dotRow}>
            {Array.from({ length: DOT_COLS }, (_, col) => {
              // Index counted from the bottom-left so the grid fills upwards.
              const index = (DOT_ROWS - 1 - row) * DOT_COLS + col;
              return (
                <View
                  key={col}
                  style={[styles.dot, { backgroundColor: index < filled ? color : Colors.cardRaised }]}
                />
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.macroLabelRow}>
        <Ionicons name={icon} size={14} color={Colors.textMuted} />
        <Text style={styles.macroValue}>{value}g</Text>
        <Text style={styles.macroTarget}>/ {target}g</Text>
      </View>
      <Text style={styles.macroName}>{label}</Text>
    </View>
  );
}

const BAR_HEIGHT = 150;

function DayBar({
  label,
  fullLabel,
  pct,
  selected,
  today,
  onPress,
}: {
  label: string;
  fullLabel: string;
  pct: number;
  selected: boolean;
  today: boolean;
  onPress: () => void;
}) {
  const over = pct > 1;
  const height = pct > 0 ? Math.max(Math.min(pct, 1) * BAR_HEIGHT, 28) : 0;
  return (
    <TouchableOpacity
      style={styles.barCol}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${fullLabel}${today ? ", today" : ""}: ${Math.round(pct * 100)} percent of target`}
    >
      <Text style={[styles.barPct, over && { color: Colors.coral }]}>{pct > 0 ? `${Math.round(pct * 100)}%` : "–"}</Text>
      <View style={[styles.barTrack, selected && styles.barTrackSelected]}>
        {height > 0 && (
          <View
            style={[
              styles.barFill,
              { height, backgroundColor: over ? Colors.coral : Colors.brand, opacity: selected ? 1 : 0.75 },
            ]}
          />
        )}
      </View>
      <Text style={[styles.barLabel, (selected || today) && { color: Colors.text, fontWeight: "700" }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  stepperLabel: { alignItems: "center", minHeight: MIN_TAP, justifyContent: "center" },
  stepperText: { fontSize: 16, fontWeight: "700", color: Colors.text },
  todayLink: { fontSize: 13, fontWeight: "700", color: Colors.accent, marginTop: 2 },
  card: { marginBottom: 16 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  cardTitle: { fontSize: 15, fontWeight: "500", color: Colors.textMuted },
  foodTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  kcalBig: { fontSize: 48, fontWeight: "700", color: Colors.text, letterSpacing: -1.5 },
  kcalUnit: { fontSize: 16, fontWeight: "600", color: Colors.textMuted, letterSpacing: 0 },
  remaining: { fontSize: 14, fontWeight: "600", color: Colors.accent, marginTop: 2 },
  ringWrap: { alignItems: "center", justifyContent: "center" },
  ringPct: { position: "absolute", fontSize: 17, fontWeight: "700", color: Colors.text },
  macroRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
  macro: { alignItems: "flex-start" },
  dotGrid: { gap: 4 },
  dotRow: { flexDirection: "row", gap: 4 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  macroLabelRow: { flexDirection: "row", alignItems: "baseline", gap: 4, marginTop: 10 },
  macroValue: { fontSize: 16, fontWeight: "700", color: Colors.text },
  macroTarget: { fontSize: 13, color: Colors.textMuted },
  macroName: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  bars: { flexDirection: "row", justifyContent: "space-between", gap: 6 },
  barCol: { flex: 1, alignItems: "center", gap: 6, minHeight: MIN_TAP },
  barPct: { fontSize: 11, fontWeight: "700", color: Colors.textMuted },
  barTrack: {
    width: "100%",
    maxWidth: 38,
    height: BAR_HEIGHT,
    borderRadius: Radius.sm,
    backgroundColor: Colors.cardRaised,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barTrackSelected: { backgroundColor: Colors.brandSoft },
  barFill: { width: "100%", borderRadius: Radius.sm },
  barLabel: { fontSize: 12, fontWeight: "500", color: Colors.textMuted },
  mealRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  mealDot: { width: 10, height: 10, borderRadius: 5 },
  mealName: { fontSize: 16, fontWeight: "600", color: Colors.text, marginTop: 2 },
  mealKcal: { fontSize: 15, fontWeight: "700", color: Colors.text },
  note: { ...Type.muted, fontSize: 13, textAlign: "center", marginTop: 4 },
});
