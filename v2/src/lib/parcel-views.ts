import type { Prisma } from "@prisma/client";

/** The tabs on both delivery pages. Cancelled and returned orders only show under "Closed". */
export const PARCEL_VIEWS = { pending: "To send", to_hub: "Going to hub", at_hub: "At hub", dispatched: "With courier", delivered: "Delivered", closed: "Closed" } as const;
export type ParcelView = keyof typeof PARCEL_VIEWS;
const CLOSED = ["cancelled", "returned"] as ("cancelled" | "returned")[];
export const parcelWhere = (v: ParcelView): Prisma.ShipmentWhereInput =>
  v === "closed" ? { order: { status: { in: CLOSED } } } : { status: v, order: { status: { notIn: CLOSED } } };
