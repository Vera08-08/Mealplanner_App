import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { ApiError, apiRequest, SLOW_TIMEOUT_MS } from "@/lib/api";
import { loadToken, saveToken } from "@/lib/secureToken";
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

type AppContextValue = {
  /** False until the saved session and token have been read from the device. */
  ready: boolean;
  user: User | null;
  profile: Profile | null;
  /** JWT for API calls; null when signed out. */
  token: string | null;
  /** Throws ApiError / NetworkError with a user-facing message on failure. */
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => void;
  completeOnboarding: (profile: Profile) => void;
  /** Change goal, diet, meals per day or calorie target (FR9). Saved locally, then synced. */
  updateProfile: (profile: Profile) => void;
};

/** Offline copy of each account that has signed in on this device, keyed by lower-case email. */
type CachedAccount = {
  name: string;
  email: string;
  profile: Profile | null;
  /** Profile changed on the device and not yet saved to the server. */
  profileDirty?: boolean;
};

type AuthResponse = { token: string; user: { id: number; name: string; email: string }; profile: Profile | null };
type MeResponse = Omit<AuthResponse, "token">;

const AppContext = createContext<AppContextValue | null>(null);

const normalise = (email: string) => email.trim().toLowerCase();

// FR1, FR2: accounts and the onboarding profile, backed by the API (JWT auth).
// The profile is cached on the device so the app opens offline.
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts, accountsReady] = usePersistentState<Record<string, CachedAccount>>("accounts", {});
  const [sessionEmail, setSessionEmail, sessionReady] = usePersistentState<string | null>("session", null);
  const [token, setToken] = useState<string | null>(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    loadToken().then((t) => {
      setToken(t);
      setTokenReady(true);
    });
  }, []);

  // Retry background work (profile upload) when the app comes back to the foreground.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => s === "active" && setRetryTick((n) => n + 1));
    return () => sub.remove();
  }, []);

  const ready = accountsReady && sessionReady && tokenReady;
  // A session without a token (e.g. from before the API existed) counts as signed out.
  const account = sessionEmail && token ? accounts[sessionEmail] : undefined;

  const signOut = useCallback(() => {
    saveToken(null);
    setToken(null);
    setSessionEmail(null);
  }, [setSessionEmail]);

  const startSession = useCallback(
    async (res: AuthResponse) => {
      const key = normalise(res.user.email);
      await saveToken(res.token);
      setAccounts((a) => {
        const cached = a[key];
        // Keep a profile made offline that the server hasn't seen yet.
        const keepLocal = cached?.profileDirty && cached.profile;
        return {
          ...a,
          [key]: {
            name: res.user.name,
            email: res.user.email,
            profile: keepLocal ? cached.profile : res.profile,
            profileDirty: !!keepLocal,
          },
        };
      });
      setSessionEmail(key);
      setToken(res.token);
    },
    [setAccounts, setSessionEmail],
  );

  // Refresh name and profile from the server once per sign-in / app start.
  useEffect(() => {
    if (!ready || !token || !sessionEmail) return;
    let cancelled = false;
    apiRequest<MeResponse>("GET", "/me", { token })
      .then((me) => {
        if (cancelled) return;
        setAccounts((a) => {
          const cached = a[sessionEmail];
          return {
            ...a,
            [sessionEmail]: {
              name: me.user.name,
              email: me.user.email,
              profile: cached?.profileDirty ? cached.profile : (me.profile ?? cached?.profile ?? null),
              profileDirty: cached?.profileDirty,
            },
          };
        });
      })
      .catch((e) => {
        if (!cancelled && e instanceof ApiError && e.status === 401) signOut();
        // Offline: keep using the cached profile.
      });
    return () => {
      cancelled = true;
    };
  }, [ready, token, sessionEmail, setAccounts, signOut]);

  // Upload a profile changed on the device.
  const dirtyProfile = account?.profileDirty ? account.profile : null;
  useEffect(() => {
    if (!token || !sessionEmail || !dirtyProfile) return;
    let cancelled = false;
    apiRequest("PUT", "/profile", { token, body: dirtyProfile })
      .then(() => {
        if (cancelled) return;
        setAccounts((a) =>
          a[sessionEmail]?.profile === dirtyProfile ? { ...a, [sessionEmail]: { ...a[sessionEmail], profileDirty: false } } : a,
        );
      })
      .catch((e) => {
        if (cancelled || !(e instanceof ApiError)) return; // offline: retry later
        if (e.status === 401) signOut();
        else if (e.status < 500) {
          console.warn("Server rejected the profile", e.message);
          setAccounts((a) => ({ ...a, [sessionEmail]: { ...a[sessionEmail], profileDirty: false } }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, sessionEmail, dirtyProfile, retryTick, setAccounts, signOut]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      user: account ? { name: account.name, email: account.email } : null,
      profile: account?.profile ?? null,
      token: account ? token : null,
      signIn: async (email, password) => {
        const body = { email, password };
        await startSession(await apiRequest<AuthResponse>("POST", "/auth/login", { body, timeoutMs: SLOW_TIMEOUT_MS }));
      },
      signUp: async (name, email, password) => {
        const body = { name, email, password };
        await startSession(await apiRequest<AuthResponse>("POST", "/auth/register", { body, timeoutMs: SLOW_TIMEOUT_MS }));
      },
      signOut,
      completeOnboarding: (profile) => {
        if (!sessionEmail) return;
        setAccounts((a) => ({ ...a, [sessionEmail]: { ...a[sessionEmail], profile, profileDirty: true } }));
      },
      updateProfile: (profile) => {
        if (!sessionEmail) return;
        setAccounts((a) => ({ ...a, [sessionEmail]: { ...a[sessionEmail], profile, profileDirty: true } }));
      },
    }),
    [ready, account, token, sessionEmail, startSession, signOut, setAccounts],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
