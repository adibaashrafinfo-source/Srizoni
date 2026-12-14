import type { Metadata } from "next";
import ResetPasswordForm from "@/components/account/ResetPasswordForm";

// The address carries the one-time token: keep it out of search results and out of
// the Referer header of anything this page might link to.
export const metadata: Metadata = {
  title: "Choose a new password — Srizoni.com",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return (
    <main className="container auth">
      <ResetPasswordForm />
    </main>
  );
}
