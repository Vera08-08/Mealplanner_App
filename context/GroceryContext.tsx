import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useSync } from "@/context/SyncContext";
import { GroceryCategory } from "@/data/recipes";
import { startOfWeek, toDateKey } from "@/lib/dates";
import { usePersistentState } from "@/lib/storage";

export type CustomGroceryItem = {
  id: string;
  weekKey: string; // date key of the week's Monday
  name: string;
  quantity: string;
  category: GroceryCategory;
};

type GroceryState = {
  isChecked: (weekKey: string, itemId: string) => boolean;
  toggle: (weekKey: string, itemId: string) => void;
  clearChecked: (weekKey: string) => void;
  customItems: (weekKey: string) => CustomGroceryItem[];
  addCustom: (weekKey: string, name: string, category: GroceryCategory, quantity?: string) => void;
  removeCustom: (id: string) => void;
  /** Tell the provider which week is on screen so it fetches that week from the server. */
  viewWeek: (weekKey: string) => void;
};

type RemoteWeek = { ticks: string[]; items: { id: string; name: string; quantity: string; category: GroceryCategory }[] };

const GroceryContext = createContext<GroceryState | null>(null);

const tickKey = (weekKey: string, itemId: string) => `${weekKey}|${itemId}`;
const enc = encodeURIComponent;

// FR6: ticked items and the user's own items, remembered per week. Saved on
// the device per account (works offline in the shop) and synced to the API.
export function GroceryProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const [checked, setChecked] = usePersistentState<Record<string, true>>(`grocery-ticks:${account}`, {});
  const [custom, setCustom] = usePersistentState<CustomGroceryItem[]>(`grocery-items:${account}`, []);
  const [week, setWeek] = useState(() => toDateKey(startOfWeek(new Date())));
  const { enqueue, fetchJson, canPull, pullSignal } = useSync();

  // Fetch the week on screen when nothing local is waiting to upload.
  useEffect(() => {
    if (!canPull) return;
    let cancelled = false;
    fetchJson<RemoteWeek>(`/grocery/${week}`)
      .then((remote) => {
        if (cancelled) return;
        setChecked((c) => {
          const others = Object.entries(c).filter(([k]) => !k.startsWith(`${week}|`));
          return Object.fromEntries([...others, ...remote.ticks.map((id) => [tickKey(week, id), true])]);
        });
        setCustom((list) => [
          ...list.filter((i) => i.weekKey !== week),
          ...remote.items.map((i) => ({ ...i, weekKey: week })),
        ]);
      })
      .catch(() => {
        // Offline: keep the saved list.
      });
    return () => {
      cancelled = true;
    };
  }, [canPull, pullSignal, week, fetchJson, setChecked, setCustom]);

  const isChecked = useCallback((w: string, id: string) => !!checked[tickKey(w, id)], [checked]);

  const toggle = useCallback(
    (w: string, id: string) => {
      const k = tickKey(w, id);
      const nowChecked = !checked[k];
      setChecked((c) => {
        if (!nowChecked) {
          const { [k]: _removed, ...rest } = c;
          return rest;
        }
        return { ...c, [k]: true };
      });
      enqueue({
        key: `tick:${k}`,
        method: nowChecked ? "PUT" : "DELETE",
        path: `/grocery/${w}/ticks/${enc(id)}`,
      });
    },
    [checked, setChecked, enqueue],
  );

  const clearChecked = useCallback(
    (w: string) => {
      setChecked((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith(`${w}|`))) as Record<string, true>);
      enqueue({ key: `ticks-clear:${w}`, method: "DELETE", path: `/grocery/${w}/ticks` });
    },
    [setChecked, enqueue],
  );

  const customItems = useCallback((w: string) => custom.filter((i) => i.weekKey === w), [custom]);

  const addCustom = useCallback(
    (w: string, name: string, category: GroceryCategory, quantity = "") => {
      const id = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      setCustom((list) => [...list, { id, weekKey: w, name, category, quantity }]);
      enqueue({ key: `item:${id}`, method: "POST", path: `/grocery/${w}/items`, body: { id, name, quantity, category } });
    },
    [setCustom, enqueue],
  );

  const removeCustom = useCallback(
    (id: string) => {
      setCustom((list) => list.filter((i) => i.id !== id));
      setChecked((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.endsWith(`|${id}`))) as Record<string, true>);
      enqueue({ key: `item:${id}`, method: "DELETE", path: `/grocery/items/${enc(id)}` });
    },
    [setCustom, setChecked, enqueue],
  );

  const value = useMemo(
    () => ({ isChecked, toggle, clearChecked, customItems, addCustom, removeCustom, viewWeek: setWeek }),
    [isChecked, toggle, clearChecked, customItems, addCustom, removeCustom],
  );

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGrocery() {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error("useGrocery must be used inside <GroceryProvider>");
  return ctx;
}
