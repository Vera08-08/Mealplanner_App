import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect } from "react";

import { ToastProvider } from "@/components/Toast";
import { Colors } from "@/constants/theme";
import { AppProvider, useApp } from "@/context/AppContext";
import { GroceryProvider } from "@/context/GroceryContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { PlanProvider } from "@/context/PlanContext";
import { SyncProvider } from "@/context/SyncContext";
import { AppFrame } from "@/components/AppFrame";

// Always start the stack at the auth screen, which redirects onwards. Without
// this, the stack would open the first screen listed below (the add-meal modal).
export const unstable_settings = { initialRouteName: "index" };

// Keep the splash screen up until the saved session has been read, so the app
// doesn't flash the login screen for someone who is already signed in.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Each account gets its own saved plan, grocery list and sync queue. Switching
// account swaps the data in place, so the navigation stack is never rebuilt.
function UserScopedProviders({ children }: { children: React.ReactNode }) {
  const { ready, user } = useApp();

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  const account = user?.email.toLowerCase() ?? "guest";
  return (
    <SyncProvider account={account}>
      <PlanProvider account={account}>
        <GroceryProvider account={account}>
          <NotificationProvider account={account}>
            <ToastProvider>{children}</ToastProvider>
          </NotificationProvider>
        </GroceryProvider>
      </PlanProvider>
    </SyncProvider>
  );
}

export default function RootLayout() {
  return (
    <AppFrame>
      <AppProvider>
        <UserScopedProviders>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
            }}
          >
            <Stack.Screen name="add-meal" options={{ presentation: "modal" }} />
            <Stack.Screen name="edit-profile" options={{ presentation: "modal" }} />
            <Stack.Screen name="notifications" options={{ presentation: "modal" }} />
          </Stack>
        </UserScopedProviders>
      </AppProvider>
    </AppFrame>
  );
}
