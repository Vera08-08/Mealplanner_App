import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useApp } from "@/context/AppContext";
import { ApiError, apiRequest, Method } from "@/lib/api";
import { usePersistentState } from "@/lib/storage";

/**
 * A change waiting to be sent to the server. Ops with the same `key` replace
 * each other (only the latest matters), so the queue stays short offline.
 */
export type SyncOp = {
  id: string;
  key: string;
  method: Exclude<Method, "GET">;
  path: string;
  body?: unknown;
};

export type SyncStatus = "synced" | "syncing" | "offline";

type SyncState = {
  /** Queue a change. The caller has already applied it to local state. */
  enqueue: (op: Omit<SyncOp, "id">) => void;
  /** GET from the API with the current token. */
  fetchJson: <T>(path: string) => Promise<T>;
  /**
   * True when it's safe to replace local data with the server's: signed in and
   * nothing waiting to upload (so no local change can be overwritten).
   */
  canPull: boolean;
  /** Bumps when the app returns to the foreground or the queue drains; re-pull on change. */
  pullSignal: number;
  status: SyncStatus;
  pending: number;
};

const SyncContext = createContext<SyncState | null>(null);

const RETRY_MS = 15_000;

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// Offline-first sync (proposal NFR): every change is saved on the device at
// once and queued here; the queue is sent in order whenever the server is
// reachable, and survives app restarts.
export function SyncProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const { token, signOut } = useApp();
  const [queue, setQueue, queueReady] = usePersistentState<SyncOp[]>(`outbox:${account}`, []);
  const [status, setStatus] = useState<SyncStatus>("synced");
  const [pullSignal, setPullSignal] = useState(0);
  const [retryTick, setRetryTick] = useState(0);

  const queueRef = useRef(queue);
  queueRef.current = queue;
  const flushing = useRef(false);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleRetry = useCallback(() => {
    if (retryTimer.current) return;
    retryTimer.current = setTimeout(() => {
      retryTimer.current = null;
      setRetryTick((n) => n + 1);
    }, RETRY_MS);
  }, []);

  const flush = useCallback(async () => {
    if (flushing.current || !token) return;
    flushing.current = true;
    let sentAny = false;
    try {
      while (queueRef.current.length) {
        const op = queueRef.current[0];
        setStatus("syncing");
        try {
          await apiRequest(op.method, op.path, { body: op.body, token });
          sentAny = true;
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) {
            signOut();
            return;
          }
          if (!(e instanceof ApiError) || e.status >= 500 || e.status === 429) {
            // Offline, server down or rate-limited: keep the op and try again later.
            setStatus("offline");
            scheduleRetry();
            return;
          }
          // The server rejected this change outright (4xx); drop it so the queue isn't stuck.
          console.warn(`Sync dropped ${op.method} ${op.path}: ${e.message}`);
        }
        queueRef.current = queueRef.current.filter((o) => o.id !== op.id);
        setQueue((q) => q.filter((o) => o.id !== op.id));
      }
      setStatus("synced");
      if (sentAny) setPullSignal((n) => n + 1);
    } finally {
      flushing.current = false;
    }
  }, [token, signOut, scheduleRetry, setQueue]);

  // Send whenever there is something queued (and on retries / foreground).
  useEffect(() => {
    if (queueReady && token && queue.length) flush();
  }, [queueReady, token, queue.length, retryTick, flush]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s !== "active") return;
      setRetryTick((n) => n + 1);
      setPullSignal((n) => n + 1);
    });
    return () => {
      sub.remove();
      if (retryTimer.current) clearTimeout(retryTimer.current);
    };
  }, []);

  const enqueue = useCallback(
    (op: Omit<SyncOp, "id">) => {
      if (!token) return; // not signed in to the API: local only
      const full = { ...op, id: newId() };
      const next = [...queueRef.current.filter((o) => o.key !== op.key), full];
      queueRef.current = next;
      setQueue(next);
    },
    [token, setQueue],
  );

  const fetchJson = useCallback(
    <T,>(path: string) => apiRequest<T>("GET", path, { token }),
    [token],
  );

  const value = useMemo<SyncState>(
    () => ({
      enqueue,
      fetchJson,
      canPull: !!token && queueReady && queue.length === 0,
      pullSignal,
      status: queue.length === 0 && status !== "offline" ? "synced" : status,
      pending: queue.length,
    }),
    [enqueue, fetchJson, token, queueReady, queue.length, pullSignal, status],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSync must be used inside <SyncProvider>");
  return ctx;
}
