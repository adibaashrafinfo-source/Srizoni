import Link from "next/link";
import type { ReactNode } from "react";
import { loadSiteContent, type SiteLinkItem } from "@/lib/site";

/**
 * Footer — layout-spec.md §2.6, rebuilt to the same structure as the reference
 * marketplace footer: trust row, three link columns, app and social links,
 * then logo, tagline, payment methods and legal line.
 *
 * Every piece of copy and every URL comes from the admin "Storefront content"
 * page (see src/lib/site.ts). Empty URLs hide their block entirely.
 *
 * Social networks and app stores are shown as text labels, not their logos.
 */

const LOGO_SRC = "/brand/srizoni-logo.webp";

const SOCIAL: { key: "social.facebook" | "social.instagram" | "social.youtube" | "social.tiktok"; label: string }[] = [
  { key: "social.facebook", label: "Facebook" },
  { key: "social.instagram", label: "Instagram" },
  { key: "social.youtube", label: "YouTube" },
  { key: "social.tiktok", label: "TikTok" },
];

function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

/** Internal paths use next/link; external URLs use a plain anchor that opens safely. */
function SiteLinkOut({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  if (isExternal(href)) {
    return (
      <a href={href} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function LinkColumn({ title, items }: { title: string; items: SiteLinkItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav className="footer__col" aria-label={title}>
      <h3 className="footer__heading">{title}</h3>
      <ul className="footer__list">
        {items.map((link, index) => (
          <li key={link.id ?? `${link.label}-${index}`}>
            <SiteLinkOut href={link.href} className="footer__link">
              {link.label}
            </SiteLinkOut>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default async function Footer() {
  const { settings, links } = await loadSiteContent();

  const trust = (["1", "2", "3", "4"] as const)
    .map((n) => ({
      title: settings[`trust.${n}.title` as "trust.1.title"],
      body: settings[`trust.${n}.body` as "trust.1.body"],
    }))
    .filter((t) => t.title.trim() !== "");

  const social = SOCIAL.filter((s) => settings[s.key].trim() !== "");

  const apps = [
    { label: "Get it on Android", href: settings["app.android"] },
    { label: "Download on iOS", href: settings["app.ios"] },
  ].filter((a) => a.href.trim() !== "");

  const payments = settings["footer.payments"]
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const showConnect = apps.length > 0 || social.length > 0;

  return (
    <footer className="footer">
      <div className="container">
        {trust.length > 0 && (
          <ul className="footer__trust">
            {trust.map((t, index) => (
              <li key={`${t.title}-${index}`} className="footer__trust-item">
                <h3 className="footer__trust-title">{t.title}</h3>
                <p className="footer__trust-body">{t.body}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="footer__grid">
          <LinkColumn title="Company info" items={links["footer-company"]} />
          <LinkColumn title="Customer service" items={links["footer-customer"]} />
          <LinkColumn title="Help" items={links["footer-help"]} />

          {showConnect && (
            <div className="footer__col footer__connect">
              {apps.length > 0 && (
                <div>
                  <h3 className="footer__heading">Get the app</h3>
                  <ul className="footer__pills">
                    {apps.map((a) => (
                      <li key={a.label}>
                        <SiteLinkOut href={a.href} className="footer__pill">
                          {a.label}
                        </SiteLinkOut>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {social.length > 0 && (
                <div>
                  <h3 className="footer__heading">Follow us</h3>
                  <ul className="footer__pills">
                    {social.map((s) => (
                      <li key={s.key}>
                        <SiteLinkOut href={settings[s.key]} className="footer__pill">
                          {s.label}
                        </SiteLinkOut>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="footer__bar">
          <div className="footer__brand">
            <Link href="/" className="footer__logo" aria-label="Srizoni.com home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO_SRC} alt="Srizoni.com" width={2000} height={711} />
            </Link>
            {settings["brand.tagline"].trim() !== "" && (
              <p className="footer__tagline">{settings["brand.tagline"]}</p>
            )}
          </div>

          {payments.length > 0 && (
            <div className="footer__payments">
              <span className="footer__payments-label">We accept</span>
              {payments.map((m) => (
                <span key={m} className="footer__payment">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>

        <p className="footer__legal">
          © {new Date().getFullYear()} {settings["footer.copyright"]}
        </p>
        {/* Fixed links (not admin-editable): the app stores need these to always exist. */}
        <ul className="footer__legal-links" aria-label="Legal">
          <li><Link href="/privacy">Privacy policy</Link></li>
          <li><Link href="/terms">Terms and conditions</Link></li>
          <li><Link href="/delete-account">Delete your account</Link></li>
        </ul>
      </div>
    </footer>
  );
}
