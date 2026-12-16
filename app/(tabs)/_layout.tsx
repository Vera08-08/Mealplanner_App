import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";
import React from "react";

import { Colors } from "@/constants/theme";
import { useApp } from "@/context/AppContext";

type IconName = keyof typeof Ionicons.glyphMap;

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: "planner", title: "Planner", icon: "calendar" },
  { name: "nutrition", title: "Nutrition", icon: "pie-chart" },
  { name: "recipes", title: "Recipes", icon: "book" },
  { name: "grocery", title: "Grocery", icon: "cart" },
  { name: "profile", title: "Profile", icon: "person" },
];

export default function TabsLayout() {
  const { user, profile } = useApp();
  if (!user) return <Redirect href="/" />;
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.lime,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: Colors.card,
          borderTopColor: Colors.border,
        },
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11 },
        sceneStyle: { backgroundColor: Colors.background },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? t.icon : (`${t.icon}-outline` as IconName)}
                size={size}
                color={color}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
