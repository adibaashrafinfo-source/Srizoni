import type { ReactNode } from "react";

/**
 * Welcome band at the top of a dashboard overview (admin, vendor, customer).
 * Purely presentational: a short greeting, one line of context and optional
 * quick-action buttons. The decorative glow is CSS only and hidden from
 * assistive tech.
 */
export default function DashHero({
  eyebrow,
  title,
  text,
  as: Heading = "h2",
  children,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  /** The customer overview has no other h1, so it passes "h1". */
  as?: "h1" | "h2";
  children?: ReactNode;
}) {
  return (
    <section className="dash-hero">
      <div className="dash-hero__text">
        {eyebrow ? <p className="dash-hero__eyebrow">{eyebrow}</p> : null}
        <Heading className="dash-hero__title">{title}</Heading>
        {text ? <p className="dash-hero__lead">{text}</p> : null}
      </div>
      {children ? <div className="dash-hero__actions">{children}</div> : null}
    </section>
  );
}
