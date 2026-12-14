"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon, { type IconName } from "@/components/portal/Icon";

/**
 * The application frame of the admin panel and the vendor portal: a fixed sidebar with grouped
 * navigation, a top bar (menu button on phones, link back to the shop, account menu) and the
 * page itself. On phones the sidebar becomes a drawer: it closes on a route change, on Escape
 * and when the dimmed page behind it is tapped.
 */

export type FrameNavItem = { key: string; label: string; href: string; icon: IconName; upcoming?: boolean };
export type FrameNavGroup = { label: string; items: FrameNavItem[] };

export default function PortalFrame({
  eyebrow,
  heading,
  groups,
  active,
  title,
  actions,
  user,
  preview,
  children,
}: {
  eyebrow: string;
  heading: string;
  groups: FrameNavGroup[];
  active: string;
  title: string;
  actions?: ReactNode;
  user: { name: string; email: string } | null;
  /** True when there is no database: the page shows sample data and nothing can be changed. */
  preview: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDrawer(false);
    setMenu(false);
  }, [pathname]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawer(false);
        setMenu(false);
      }
    }
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const initials = (user?.name || user?.email || "?")
    .split(/[\s@]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  return (
    <div className={drawer ? "app is-drawer-open" : "app"}>
      <a className="skip-link" href="#app-main">
        Skip to content
      </a>

      <aside className="app__sidebar" id="app-sidebar" aria-label={`${eyebrow} navigation`}>
        <div className="app__brand">
          <span className="app__brand-mark" aria-hidden="true">
            S
          </span>
          <span className="app__brand-text">
            <span className="app__eyebrow">{eyebrow}</span>
            <span className="app__heading-name">{heading}</span>
          </span>
          <button type="button" className="app__icon-btn app__close" onClick={() => setDrawer(false)} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        <nav className="app__nav">
          {groups.map((group) => (
            <div className="app__nav-group" key={group.label}>
              <p className="app__nav-label">{group.label}</p>
              {group.items.map((item) => {
                if (item.upcoming) {
                  return (
                    <span key={item.key} className="app__nav-link is-upcoming">
                      <Icon name={item.icon} />
                      {item.label}
                      <span className="app__soon">Soon</span>
                    </span>
                  );
                }
                const isActive = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={isActive ? "app__nav-link is-active" : "app__nav-link"}
                    aria-current={isActive ? "page" : undefined}
                  >
                    <Icon name={item.icon} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="app__sidebar-foot">
          <Link className="app__nav-link" href="/">
            <Icon name="external" />
            View store
          </Link>
        </div>
      </aside>
      {drawer ? <button type="button" className="app__scrim" aria-label="Close menu" onClick={() => setDrawer(false)} /> : null}

      <div className="app__body">
        {preview ? (
          <p className="app__preview" role="status">
            <strong>Design preview.</strong> Sample data only — nothing here is real, and nothing can be changed until the database is connected.
          </p>
        ) : null}
        <header className="app__topbar">
          <button
            type="button"
            className="app__icon-btn app__menu-btn"
            onClick={() => setDrawer(true)}
            aria-label="Open menu"
            aria-expanded={drawer}
            aria-controls="app-sidebar"
          >
            <Icon name="menu" />
          </button>
          <p className="app__crumb">
            <span>{eyebrow}</span>
            <span aria-hidden="true">/</span>
            <span className="app__crumb-current">{title}</span>
          </p>
          <div className="app__topbar-right">
            <Link className="app__top-link" href="/">
              <Icon name="external" />
              <span>View store</span>
            </Link>
            <div className="app__user" ref={menuRef}>
              <button
                type="button"
                className="app__user-btn"
                onClick={() => setMenu((m) => !m)}
                aria-haspopup="menu"
                aria-expanded={menu}
                aria-label="Account menu"
              >
                <span className="app__avatar" aria-hidden="true">
                  {preview ? "P" : initials}
                </span>
                <span className="app__user-name">{preview ? "Preview" : user?.name || "Account"}</span>
                <Icon name="chevron" className="app__chev" />
              </button>
              {menu ? (
                <div className="app__menu" role="menu">
                  <p className="app__menu-who">
                    <strong>{preview ? "Design preview" : user?.name}</strong>
                    <span>{preview ? "Not signed in" : user?.email}</span>
                  </p>
                  <Link role="menuitem" className="app__menu-item" href="/">
                    <Icon name="home" />
                    Go to the shop
                  </Link>
                  {preview ? null : (
                    <button role="menuitem" type="button" className="app__menu-item" onClick={() => signOut({ callbackUrl: "/" })}>
                      <Icon name="logout" />
                      Sign out
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main id="app-main" className="app__main" tabIndex={-1}>
          <div className="app__heading">
            <h1 className="app__title">{title}</h1>
            {actions ? <div className="app__actions">{actions}</div> : null}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
