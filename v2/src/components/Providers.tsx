"use client";
import { SessionProvider } from "next-auth/react";
import Toaster from "@/components/ui/Toast";
import SignInModal from "@/components/auth/SignInModal";

export default function Providers({ children, social, preview = false }: { children: React.ReactNode; social: { google: boolean; facebook: boolean }; preview?: boolean }) {
  return (
    <SessionProvider>
      {children}
      <SignInModal social={social} preview={preview} />
      <Toaster />
    </SessionProvider>
  );
}
