import { Redirect, Tabs } from "expo-router";
import React from "react";

import { GlassTabBar } from "@/components/GlassTabBar";
import { Colors } from "@/constants/theme";
import { useApp } from "@/context/AppContext";

const TABS: { name: string; title: string }[] = [
  { name: "planner", title: "Planner" },
  { name: "nutrition", title: "Nutrition" },
  { name: "recipes", title: "Recipes" },
  { name: "grocery", title: "Grocery" },
  { name: "profile", title: "Profile" },
];

export default function TabsLayout() {
  const { user, profile } = useApp();
  if (!user) return <Redirect href="/" />;
  if (!profile) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Colors.background },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title }} />
      ))}
    </Tabs>
  );
}
