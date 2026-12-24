import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";

import { Colors } from "@/constants/theme";
import { AppProvider, useApp } from "@/context/AppContext";
import { PlanProvider } from "@/context/PlanContext";

// Remounting on user change gives each account a fresh plan (and clears it on sign-out).
function UserScopedProviders({ children }: { children: React.ReactNode }) {
  const { user } = useApp();
  return <PlanProvider key={user?.email ?? "guest"}>{children}</PlanProvider>;
}

export default function RootLayout() {
  return (
    <AppProvider>
      <UserScopedProviders>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.background },
          }}
        >
          <Stack.Screen name="add-meal" options={{ presentation: "modal" }} />
        </Stack>
      </UserScopedProviders>
    </AppProvider>
  );
}
