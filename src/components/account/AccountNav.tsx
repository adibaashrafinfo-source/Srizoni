"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import Icon, { type IconName } from "@/components/portal/Icon";

const ITEMS: { href: string; label: string; icon: IconName; exact?: boolean }[] = [
  { href: "/account", label: "Overview", icon: "dashboard", exact: true },
  { href: "/account/orders", label: "My orders", icon: "box" },
  { href: "/account/addresses", label: "Addresses", icon: "home" },
  { href: "/account/settings", label: "Account settings", icon: "user" },
];

/**
 * The customer dashboard's side menu: a card with who is signed in, the
 * sections, and sign out. On a phone it becomes a row of tabs above the page.
 */
export default function AccountNav({ name, email, preview }: { name: string; email: string; preview: boolean }) {
  const pathname = usePathname() ?? "";
  const initial = (name.trim().charAt(0) || "?").toUpperCase();

  return (
    <aside className="acct__side" aria-label="Your account">
      <div className="acct__who">
        <span className="acct__avatar" aria-hidden="true">{initial}</span>
        <div className="acct__who-text">
          <strong className="acct__name">{name}</strong>
          <span className="acct__email">{email}</span>
        </div>
      </div>
      <nav className="acct__nav">
        {ITEMS.map((item) => {
          const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link key={item.href} href={item.href} className={active ? "acct__link is-active" : "acct__link"} aria-current={active ? "page" : undefined}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          );
        })}
        {preview ? null : (
          <button type="button" className="acct__link acct__signout" onClick={() => signOut({ callbackUrl: "/" })}>
            <Icon name="logout" />
            <span>Sign out</span>
          </button>
        )}
      </nav>
    </aside>
  );
}
