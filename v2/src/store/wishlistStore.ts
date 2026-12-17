"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductCardData } from "@/types";

interface WishlistState {
  items: ProductCardData[];
  toggle: (p: ProductCardData) => boolean; // returns true when the product is now saved
  remove: (id: number) => void;
}

/** Saved items live in this browser (localStorage); no sign-in needed. */
export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (p) => {
        const has = get().items.some((i) => i.id === p.id);
        set({ items: has ? get().items.filter((i) => i.id !== p.id) : [p, ...get().items].slice(0, 100) });
        return !has;
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
    }),
    { name: "srizoni-wishlist" },
  ),
);
