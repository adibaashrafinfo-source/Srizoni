/**
 * The one-tap demo logins of the design preview. There are no accounts behind them: in preview mode "signing in"
 * with one only sets the preview cookie and opens that dashboard. They are never offered once a real database is
 * connected, because a password written here would let anyone into the admin panel.
 * No imports: the sign-in modal and the middleware both read this file.
 */
export type DemoRole = "admin" | "seller" | "hub_staff" | "customer";

export const DEMO_PASSWORD = "demo1234";

export const DEMO_LOGINS: { role: DemoRole; label: string; email: string; home: string; user: { id: number; name: string; email: string; role: DemoRole } }[] = [
  { role: "admin", label: "Admin", email: "admin@demo.srizoni", home: "/admin", user: { id: 7, name: "Preview Admin", email: "admin@preview.srizoni", role: "admin" } },
  { role: "seller", label: "Seller", email: "seller@demo.srizoni", home: "/seller", user: { id: 2, name: "Rahim Uddin", email: "rahim@seller.preview", role: "seller" } },
  { role: "hub_staff", label: "Hub", email: "hub@demo.srizoni", home: "/hub", user: { id: 20, name: "Demo Hub Staff", email: "hub@preview.srizoni", role: "hub_staff" } },
  { role: "customer", label: "User", email: "user@demo.srizoni", home: "/account", user: { id: 1, name: "Demo Shopper", email: "shopper@preview.srizoni", role: "customer" } },
];

/** The demo login these two fields name, if any. */
export function matchDemoLogin(email: string, password: string) {
  return password === DEMO_PASSWORD ? DEMO_LOGINS.find((d) => d.email === email.trim().toLowerCase()) : undefined;
}
