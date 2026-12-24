// HTTP client for the NOURISH API (server/).

import Constants from "expo-constants";
import { Platform } from "react-native";

const API_PORT = 4000;
const TIMEOUT_MS = 10_000;
/**
 * For sign-in and sign-up, which can't be queued for later. A free-tier host
 * puts the API to sleep when idle and waking it can take most of a minute.
 */
export const SLOW_TIMEOUT_MS = 70_000;

/**
 * Where the API lives. Set EXPO_PUBLIC_API_URL to override (e.g. a deployed
 * server). In development it defaults to port 4000 on the same computer that
 * serves the app, so a phone on the same Wi-Fi reaches it too.
 */
export const API_URL: string = (() => {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:${API_PORT}/api`;
  }
  const host = Constants.expoConfig?.hostUri?.split(":")[0] ?? "localhost";
  return `http://${host}:${API_PORT}/api`;
})();

/** The server answered with an error. `message` is safe to show the user. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** The server couldn't be reached (offline, server down, timeout). */
export class NetworkError extends Error {
  constructor() {
    super("Can't reach the NOURISH server. Check your connection and try again.");
  }
}

export type Method = "GET" | "POST" | "PUT" | "DELETE";

export async function apiRequest<T = unknown>(
  method: Method,
  path: string,
  { body, token, timeoutMs = TIMEOUT_MS }: { body?: unknown; token?: string | null; timeoutMs?: number } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new NetworkError();
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON (e.g. a proxy error page); fall through with data = null.
  }
  if (!res.ok) {
    const serverMessage = (data as { error?: unknown } | null)?.error;
    throw new ApiError(
      res.status,
      typeof serverMessage === "string" && serverMessage ? serverMessage : "Something went wrong. Please try again.",
    );
  }
  return data as T;
}

/** Message to show for any error thrown by apiRequest. */
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError || e instanceof NetworkError) return e.message;
  return "Something went wrong. Please try again.";
}
