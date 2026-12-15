"use client";
import { create } from "zustand";

export interface ToastItem {
  id: number;
  message: string;
  tone: "success" | "error";
}

interface ToastState {
  toasts: ToastItem[];
  show: (message: string, tone?: ToastItem["tone"]) => void;
  dismiss: (id: number) => void;
}

let next = 1;

export const useToast = create<ToastState>((set) => ({
  toasts: [],
  show: (message, tone = "success") => {
    const id = next++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
