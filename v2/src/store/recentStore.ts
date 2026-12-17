"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductCardData } from "@/types";

interface RecentState {
  items: ProductCardData[];
  push: (p: ProductCardData) => void;
}

export const useRecent = create<RecentState>()(
  persist(
    (set, get) => ({
      items: [],
      push: (p) => set({ items: [p, ...get().items.filter((i) => i.id !== p.id)].slice(0, 12) }),
    }),
    { name: "srizoni-recent" },
  ),
);
