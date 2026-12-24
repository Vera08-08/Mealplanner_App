import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, Radius, Shadow } from "@/constants/theme";
import { useApp } from "@/context/AppContext";

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "planner", title: "Planner", icon: "calendar" },
  { name: "nutrition", title: "Nutrition", icon: "pie-chart" },
  { name: "recipes", title: "Recipes", icon: "restaurant" },
  { name: "grocery", title: "Grocery", icon: "bag-handle" },
  { name: "profile", title: "Profile", icon: "person" },
];

const BAR_HEIGHT = 68;

export default function TabsLayout() {
  const { user, profile } = useApp();
  const insets = useSafeAreaInsets();
  if (!user) return <Redirect href="/" />;
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false, // icon-only floating pill; titles stay as a11y labels
        tabBarActiveTintColor: Colors.onPrimary,
        tabBarInactiveTintColor: Colors.tabInactive,
        tabBarStyle: [styles.bar, { bottom: Math.max(insets.bottom, 12) }],
        tabBarItemStyle: styles.item,
        sceneStyle: { backgroundColor: Colors.background },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarAccessibilityLabel: t.title,
            tabBarIcon: ({ color, focused }) => (
              <View style={[styles.icon, focused && styles.iconActive]}>
                <Ionicons
                  name={focused ? t.icon : (`${t.icon}-outline` as IconName)}
                  size={22}
                  color={color}
                />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 24,
    right: 24,
    height: BAR_HEIGHT,
    paddingBottom: 0,
    paddingHorizontal: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.tabBar,
    borderTopWidth: 0,
    ...Shadow,
    shadowOpacity: 0.25,
  },
  item: { height: BAR_HEIGHT, justifyContent: "center", alignItems: "center", paddingTop: 0 },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  iconActive: { backgroundColor: Colors.brand, width: 58 },
});
