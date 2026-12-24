import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Card, Screen } from "@/components/Screen";
import { Colors, MIN_TAP, Radius, Tints, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";
import { usePlan } from "@/context/PlanContext";
import { useSync } from "@/context/SyncContext";
import { weekStats } from "@/lib/nutrition";

const GOAL_LABEL = { lose: "Lose weight", muscle: "Build muscle", healthy: "Eat healthier" };
const DIET_LABEL = { none: "No preference", vegetarian: "Vegetarian", vegan: "Vegan", lowcarb: "Low carb" };

type IconName = keyof typeof Ionicons.glyphMap;

export default function ProfileScreen() {
  const { user, profile, signOut } = useApp();
  const { plan } = usePlan();
  const sync = useSync();
  if (!user || !profile) return null;

  const stats = weekStats(plan, new Date());

  const rows: [string, string][] = [
    ["Email", user.email],
    ["Goal", GOAL_LABEL[profile.goal]],
    ["Diet", DIET_LABEL[profile.diet]],
    ["Meals per day", String(profile.mealsPerDay)],
    ["Calorie target", `${profile.calorieTarget.toLocaleString()} kcal`],
  ];

  return (
    <Screen kicker="Profile" title={user.name}>
      <Card style={styles.glance}>
        <View style={styles.glanceHeader}>
          <Ionicons name="calendar-outline" size={18} color={Colors.text} />
          <Text style={styles.glanceTitle}>This week at a glance</Text>
        </View>
        <View style={styles.tiles}>
          <Tile icon="restaurant-outline" label="Meals planned" value={String(stats.mealsPlanned)} tint={Tints.peach} />
          <Tile
            icon="flame-outline"
            label="Avg kcal / day"
            value={stats.avgCalories ? stats.avgCalories.toLocaleString() : "–"}
            tint={Tints.blush}
          />
          <Tile icon="trophy-outline" label="Day streak" value={String(stats.streak)} tint={Tints.sky} />
        </View>
      </Card>

      <Card style={styles.details}>
        {rows.map(([label, value], i) => (
          <View key={label} style={[styles.row, i > 0 && styles.rowDivider]}>
            <Text style={Type.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </Card>

      {/* Sync status */}
      <View style={styles.syncRow} accessibilityLiveRegion="polite">
        <Ionicons
          name={sync.status === "synced" ? "cloud-done-outline" : sync.status === "syncing" ? "sync-outline" : "cloud-offline-outline"}
          size={18}
          color={sync.status === "offline" ? Colors.accent : Colors.textMuted}
        />
        <Text style={styles.syncText}>
          {sync.status === "synced"
            ? "All changes saved to your account"
            : sync.status === "syncing"
              ? "Saving changes…"
              : `Offline: ${sync.pending} ${sync.pending === 1 ? "change" : "changes"} will sync when you're back online`}
        </Text>
      </View>

      {/* Signing out clears the user; the tabs layout then redirects to login. */}
      <TouchableOpacity style={styles.signOut} onPress={signOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </TouchableOpacity>
    </Screen>
  );
}

function Tile({ icon, label, value, tint }: { icon: IconName; label: string; value: string; tint: string }) {
  return (
    <View style={[styles.tile, { backgroundColor: tint }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.tileIcon}>
        <Ionicons name={icon} size={16} color={Colors.text} />
      </View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  glance: { marginBottom: 16, padding: 14 },
  glanceHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12, paddingHorizontal: 4 },
  glanceTitle: { fontSize: 15, fontWeight: "700", color: Colors.text },
  tiles: { flexDirection: "row", gap: 8 },
  tile: { flex: 1, borderRadius: Radius.md, padding: 12, minHeight: 112 },
  tileIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.7)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  tileLabel: { fontSize: 12, fontWeight: "600", color: Colors.textMuted },
  tileValue: { fontSize: 22, fontWeight: "800", color: Colors.text, marginTop: 2 },
  details: { padding: 6 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 14, gap: 12 },
  rowDivider: { borderTopWidth: 1, borderTopColor: Colors.border },
  value: { fontSize: 15, fontWeight: "700", color: Colors.text, flexShrink: 1, textAlign: "right" },
  syncRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16, paddingHorizontal: 4 },
  syncText: { ...Type.label, flex: 1 },
  signOut: {
    marginTop: 24,
    minHeight: MIN_TAP + 6,
    borderRadius: Radius.pill,
    borderWidth: 1.5,
    borderColor: Colors.danger,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { color: Colors.danger, fontWeight: "700", fontSize: 16 },
});
