import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { Screen } from "@/components/Screen";
import { Colors, MIN_TAP, Radius, Type } from "@/constants/theme";
import { useApp } from "@/context/AppContext";

const GOAL_LABEL = { lose: "Lose weight", muscle: "Build muscle", healthy: "Eat healthier" };
const DIET_LABEL = { none: "No preference", vegetarian: "Vegetarian", vegan: "Vegan", lowcarb: "Low carb" };

export default function ProfileScreen() {
  const { user, profile, signOut } = useApp();
  if (!user || !profile) return null;

  const rows: [string, string][] = [
    ["Email", user.email],
    ["Goal", GOAL_LABEL[profile.goal]],
    ["Diet", DIET_LABEL[profile.diet]],
    ["Meals per day", String(profile.mealsPerDay)],
    ["Calorie target", `${profile.calorieTarget.toLocaleString()} kcal`],
  ];

  return (
    <Screen kicker="Profile" title={user.name}>
      <View style={styles.card}>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.row}>
            <Text style={Type.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}
      </View>

      {/* Signing out clears the user; the tabs layout then redirects to login. */}
      <TouchableOpacity style={styles.signOut} onPress={signOut} accessibilityRole="button">
        <Text style={styles.signOutText}>SIGN OUT</Text>
      </TouchableOpacity>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.card, borderRadius: Radius.md, padding: 8 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  value: { fontSize: 16, fontWeight: "800", color: Colors.text, flexShrink: 1, textAlign: "right" },
  signOut: {
    marginTop: 24,
    minHeight: MIN_TAP + 6,
    borderRadius: Radius.pill,
    borderWidth: 2,
    borderColor: Colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { color: Colors.danger, fontWeight: "900", letterSpacing: 1.5 },
});
