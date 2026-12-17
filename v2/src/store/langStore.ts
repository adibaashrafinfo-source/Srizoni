"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lang } from "@/lib/i18n";

interface LangState { lang: Lang; setLang: (l: Lang) => void }

export const useLang = create<LangState>()(persist((set) => ({ lang: "en", setLang: (lang) => set({ lang }) }), { name: "srizoni-lang" }));
