/** The public information pages, grouped as in the footer. Used by the side menu on every such page. */
export const INFO_GROUPS: { title: string; links: { label: string; href: string }[] }[] = [
  { title: "Company info", links: [{ label: "About Srizoni", href: "/about" }, { label: "Careers", href: "/careers" }, { label: "Sell on Srizoni", href: "/sell" }, { label: "Terms of use", href: "/terms" }, { label: "Privacy policy", href: "/privacy" }] },
  { title: "Customer service", links: [{ label: "Return & refund policy", href: "/returns" }, { label: "Shipping info", href: "/shipping" }, { label: "Price adjustment", href: "/price-adjustment" }, { label: "Report a problem", href: "/report-problem" }] },
  { title: "Help", links: [{ label: "Support center", href: "/support" }, { label: "Track your order", href: "/track-order" }, { label: "Payment methods", href: "/payments" }, { label: "Buying guides", href: "/guides" }, { label: "Contact us", href: "/contact" }] },
];
