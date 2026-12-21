export const ORDER_TABS = [
  { key: "all", label: "All orders", statuses: null },
  { key: "processing", label: "Processing", statuses: ["pending", "confirmed", "processing"] },
  { key: "shipped", label: "Shipped", statuses: ["shipped"] },
  { key: "delivered", label: "Delivered", statuses: ["delivered"] },
  // Orders that came back or were cancelled live together under Returns.
  { key: "returns", label: "Returns", statuses: ["returned", "cancelled"] },
] as const;
export type OrderTabKey = (typeof ORDER_TABS)[number]["key"];

export const tabFromParam = (v: string | undefined): OrderTabKey => ORDER_TABS.find((t) => t.key === v)?.key ?? "all";
export const tabOf = (status: string): OrderTabKey => ORDER_TABS.find((t) => t.statuses?.some((s) => s === status))?.key ?? "all";
