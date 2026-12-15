import type { ReactNode } from "react";

export default function TrustBadge({ icon, text, color = "text-srizoni-green" }: { icon: ReactNode; text: string; color?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[12px] font-semibold ${color}`}>
      {icon}
      {text}
    </span>
  );
}
