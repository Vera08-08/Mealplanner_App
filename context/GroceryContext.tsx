import React, { createContext, useCallback, useContext, useMemo } from "react";

import { GroceryCategory } from "@/data/recipes";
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
};

const GroceryContext = createContext<GroceryState | null>(null);

const tickKey = (weekKey: string, itemId: string) => `${weekKey}|${itemId}`;

// FR6: ticked items and the user's own items, remembered per week.
// Saved on the device per account so the list works offline in the shop.
// TODO(backend, weeks 4–8): sync with the API.
export function GroceryProvider({ account, children }: { account: string; children: React.ReactNode }) {
  const [checked, setChecked] = usePersistentState<Record<string, true>>(`grocery-ticks:${account}`, {});
  const [custom, setCustom] = usePersistentState<CustomGroceryItem[]>(`grocery-items:${account}`, []);

  const isChecked = useCallback((w: string, id: string) => !!checked[tickKey(w, id)], [checked]);

  const toggle = useCallback((w: string, id: string) => {
    setChecked((c) => {
      const k = tickKey(w, id);
      if (c[k]) {
        const { [k]: _removed, ...rest } = c;
        return rest;
      }
      return { ...c, [k]: true };
    });
  }, []);

  const clearChecked = useCallback((w: string) => {
    setChecked((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.startsWith(`${w}|`))) as Record<string, true>);
  }, []);

  const customItems = useCallback((w: string) => custom.filter((i) => i.weekKey === w), [custom]);

  const addCustom = useCallback((w: string, name: string, category: GroceryCategory, quantity = "") => {
    const id = `custom:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    setCustom((list) => [...list, { id, weekKey: w, name, category, quantity }]);
  }, []);

  const removeCustom = useCallback((id: string) => {
    setCustom((list) => list.filter((i) => i.id !== id));
    setChecked((c) => Object.fromEntries(Object.entries(c).filter(([k]) => !k.endsWith(`|${id}`))) as Record<string, true>);
  }, []);

  const value = useMemo(
    () => ({ isChecked, toggle, clearChecked, customItems, addCustom, removeCustom }),
    [isChecked, toggle, clearChecked, customItems, addCustom, removeCustom],
  );

  return <GroceryContext.Provider value={value}>{children}</GroceryContext.Provider>;
}

export function useGrocery() {
  const ctx = useContext(GroceryContext);
  if (!ctx) throw new Error("useGrocery must be used inside <GroceryProvider>");
  return ctx;
}
