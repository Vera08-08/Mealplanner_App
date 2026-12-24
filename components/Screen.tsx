import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Gradient, Radius, Shadow, Type } from "@/constants/theme";

// Space kept free at the bottom of tab screens for the floating tab bar.
export const TAB_BAR_SPACE = 120;

/** Peach-to-mint gradient that fills its parent. Put it first inside a screen. */
export function Backdrop() {
  return (
    <LinearGradient
      colors={Gradient}
      locations={[0, 0.45, 1]}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}

type Props = {
  kicker: string;
  title: string;
  /** Optional element on the right of the header, e.g. an icon button. */
  right?: React.ReactNode;
  children?: React.ReactNode;
};

// Shared page shell for tab screens: small greeting line, bold title, gradient.
export function Screen({ kicker, title, right, children }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <Backdrop />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.kicker}>{kicker}</Text>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
          </View>
          {right}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** White rounded card with a soft shadow. */
export function Card({ style, children }: { style?: ViewStyle | ViewStyle[]; children: React.ReactNode }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// Placeholder card for features scheduled in later phases.
export function ComingSoon({
  icon,
  text,
  color = Colors.accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  color?: string;
}) {
  return (
    <Card style={styles.soon}>
      <Ionicons name={icon} size={36} color={color} />
      <Text style={styles.soonText}>{text}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, paddingBottom: TAB_BAR_SPACE },
  header: { flexDirection: "row", alignItems: "flex-end", marginBottom: 20, gap: 12 },
  kicker: { ...Type.label, fontSize: 14, marginBottom: 4 },
  title: Type.display,
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, ...Shadow },
  soon: { padding: 24, alignItems: "center", gap: 12 },
  soonText: { ...Type.muted, textAlign: "center", lineHeight: 22 },
});
