"use client";
import { create } from "zustand";

interface UiState {
  signInOpen: boolean;
  openSignIn: () => void;
  closeSignIn: () => void;
}

export const useUi = create<UiState>((set) => ({
  signInOpen: false,
  openSignIn: () => set({ signInOpen: true }),
  closeSignIn: () => set({ signInOpen: false }),
}));
