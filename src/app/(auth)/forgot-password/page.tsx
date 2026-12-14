import type { Metadata } from "next";
import ForgotPasswordForm from "@/components/account/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot your password? — Srizoni.com" };

export default function ForgotPasswordPage() {
  return (
    <main className="container auth">
      <ForgotPasswordForm />
    </main>
  );
}
