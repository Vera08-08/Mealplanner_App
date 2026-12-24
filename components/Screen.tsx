import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Gradient, HeroGradient, Radius, Shadow, Type } from "@/constants/theme";

// Space kept free at the bottom of tab screens for the floating tab bar.
export const TAB_BAR_SPACE = 120;

// Height of the orange header gradient on "hero" screens.
const HERO_HEIGHT = 520;

/**
 * Background gradient that fills its parent. Put it first inside a screen.
 * "hero" adds the deep orange header that fades into the page.
 */
export function Backdrop({ variant = "default" }: { variant?: "default" | "hero" }) {
  if (variant === "hero") {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.background }]} pointerEvents="none">
        <LinearGradient
          colors={HeroGradient}
          locations={[0, 0.45, 0.78, 1]}
          style={{ height: HERO_HEIGHT }}
        />
      </View>
    );
  }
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
  /** Orange gradient header with white heading text. */
  variant?: "default" | "hero";
  children?: React.ReactNode;
};

// Shared page shell for tab screens: small greeting line, bold title, gradient.
export function Screen({ kicker, title, right, variant = "default", children }: Props) {
  const hero = variant === "hero";
  const focused = useIsFocused();
  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      {/* Light status bar text over the orange header, only while this tab is showing. */}
      {hero && focused && <StatusBar style="light" />}
      <Backdrop variant={variant} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.kicker, hero && styles.onHero]}>{kicker}</Text>
            <Text style={[styles.title, hero && styles.onHero]} accessibilityRole="header">{title}</Text>
          </View>
          {right}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Round icon button; "glass" is the translucent white style used on the orange header. */
export function IconButton({
  icon,
  label,
  onPress,
  glass = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  glass?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.iconBtn, glass && styles.iconBtnGlass]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Ionicons name={icon} size={22} color={glass ? Colors.onPrimary : Colors.text} />
    </TouchableOpacity>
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
  onHero: { color: Colors.onPrimary },
  iconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.card,
    alignItems: "center",
    justifyContent: "center",
    ...Shadow,
  },
  iconBtnGlass: { backgroundColor: "rgba(255,255,255,0.22)", shadowOpacity: 0, elevation: 0 },
  card: { backgroundColor: Colors.card, borderRadius: Radius.lg, padding: 18, ...Shadow },
  soon: { padding: 24, alignItems: "center", gap: 12 },
  soonText: { ...Type.muted, textAlign: "center", lineHeight: 22 },
});
