"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartLine {
  key: string; // productId + variant, one line per combination
  productId: number;
  slug: string;
  title: string;
  image: string;
  price: number;
  originalPrice: number;
  variant?: string; // human label, e.g. "Black / M"
  variantIds?: number[];
  quantity: number;
}

interface CartState {
  lines: CartLine[];
  add: (line: Omit<CartLine, "key" | "quantity">, quantity?: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  reprice: (updates: { productId: number; variantIds?: number[]; unit: number }[]) => void;
  clear: () => void;
}

export const lineKey = (productId: number, variant?: string) => `${productId}:${variant ?? ""}`;

export const cartSubtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + l.price * l.quantity, 0);

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (line, quantity = 1) =>
        set((s) => {
          const key = lineKey(line.productId, line.variant);
          const existing = s.lines.find((l) => l.key === key);
          if (existing) return { lines: s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(l.quantity + quantity, 99) } : l)) };
          return { lines: [...s.lines, { ...line, key, quantity: Math.min(quantity, 99) }] };
        }),
      setQuantity: (key, quantity) => set((s) => ({ lines: s.lines.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.min(quantity, 99)) } : l)) })),
      reprice: (updates) =>
        set((s) => ({
          lines: s.lines.map((l) => {
            const u = updates.find((x) => x.productId === l.productId && (x.variantIds ?? []).join(",") === (l.variantIds ?? []).join(","));
            return u ? { ...l, price: u.unit } : l;
          }),
        })),
      remove: (key) => set((s) => ({ lines: s.lines.filter((l) => l.key !== key) })),
      clear: () => set({ lines: [] }),
    }),
    { name: "srizoni-cart", version: 1 },
  ),
);

export const selectCount = (s: CartState) => s.lines.reduce((n, l) => n + l.quantity, 0);
