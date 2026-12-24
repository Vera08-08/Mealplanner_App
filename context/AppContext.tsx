import React, { createContext, useContext, useMemo } from "react";

import { usePersistentState } from "@/lib/storage";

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
  /** False until the saved session has been read from the device. */
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  completeOnboarding: (profile: Profile) => void;
};

/** Accounts that have signed in on this device, keyed by lower-case email. */
type LocalAccounts = Record<string, { name: string; email: string; profile: Profile | null }>;

const AppContext = createContext<AppState | null>(null);

const normalise = (email: string) => email.trim().toLowerCase();

// TODO(backend, weeks 2–3): replace these local stubs with calls to the
// Express API (JWT auth, bcrypt). There is no password check yet: any password
// signs in. Profiles are kept on the device per account so they survive
// restarts and sign-out (FR1, FR2).
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts, accountsReady] = usePersistentState<LocalAccounts>("accounts", {});
  const [sessionEmail, setSessionEmail, sessionReady] = usePersistentState<string | null>("session", null);

  const account = sessionEmail ? accounts[sessionEmail] : undefined;

  const value = useMemo<AppState>(
    () => ({
      ready: accountsReady && sessionReady,
      user: account ? { name: account.name, email: account.email } : null,
      profile: account?.profile ?? null,
      signIn: async (email) => {
        const key = normalise(email);
        // Returning account: keep its name and profile. New on this device: start fresh.
        setAccounts((a) =>
          a[key] ? a : { ...a, [key]: { name: email.trim().split("@")[0], email: email.trim(), profile: null } },
        );
        setSessionEmail(key);
      },
      signUp: async (name, email) => {
        const key = normalise(email);
        setAccounts((a) => ({ ...a, [key]: { name, email: email.trim(), profile: null } }));
        setSessionEmail(key);
      },
      signOut: () => setSessionEmail(null),
      completeOnboarding: (profile) => {
        if (!sessionEmail) return;
        setAccounts((a) => ({ ...a, [sessionEmail]: { ...a[sessionEmail], profile } }));
      },
    }),
    [accountsReady, sessionReady, account, sessionEmail, setAccounts, setSessionEmail],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
