import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Radius, Type } from "@/constants/theme";

type Props = {
  kicker: string;
  title: string;
  children?: React.ReactNode;
};

// Shared page shell: compact uppercase kicker + heavy title, dark background.
export function Screen({ kicker, title, children }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.kicker}>{kicker}</Text>
        <Text style={styles.title}>{title}</Text>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

// Placeholder card for features scheduled in later phases.
export function ComingSoon({
  icon,
  text,
  color = Colors.lime,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  color?: string;
}) {
  return (
    <View style={styles.card}>
      <Ionicons name={icon} size={36} color={color} />
      <Text style={styles.cardText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: 40 },
  kicker: { ...Type.label, color: Colors.lime, marginBottom: 6 },
  title: { ...Type.display, marginBottom: 20 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    padding: 24,
    alignItems: "center",
    gap: 12,
  },
  cardText: { ...Type.muted, textAlign: "center", lineHeight: 22 },
});
