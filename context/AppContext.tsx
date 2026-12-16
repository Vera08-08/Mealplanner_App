import React, { createContext, useContext, useMemo, useState } from "react";

export type Goal = "lose" | "muscle" | "healthy";
export type Diet = "none" | "vegetarian" | "vegan" | "lowcarb";

export type User = { name: string; email: string };

export type Profile = {
  goal: Goal;
  diet: Diet;
  mealsPerDay: number;
  calorieTarget: number;
};

// Starting calorie targets per goal; editable later from Profile (FR9).
export const DEFAULT_CALORIES: Record<Goal, number> = {
  lose: 1800,
  muscle: 2600,
  healthy: 2200,
};

type AppState = {
  user: User | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  completeOnboarding: (profile: Profile) => void;
};

const AppContext = createContext<AppState | null>(null);

// TODO(backend, weeks 2–3): replace these in-memory stubs with calls to the
// Express API (JWT auth) and persist the profile against the user (FR1, FR2).
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const value = useMemo<AppState>(
    () => ({
      user,
      profile,
      signIn: async (email) => {
        setUser({ name: email.split("@")[0], email });
      },
      signUp: async (name, email) => {
        setUser({ name, email });
        setProfile(null);
      },
      signOut: () => {
        setUser(null);
        setProfile(null);
      },
      completeOnboarding: setProfile,
    }),
    [user, profile],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
