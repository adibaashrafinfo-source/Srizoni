/** The options of a product as one key: ids in order, "12-15". "" for a product without options. */
export const variantKey = (ids: number[]) => [...ids].sort((a, b) => a - b).join("-");
export const keyIds = (key: string) => (key ? key.split("-").map(Number) : []);
/** Lines ordered before variant_key existed only carry their first option. */
export const lineKey = (i: { variantKey?: string | null; variantId: number | null }) => i.variantKey || (i.variantId ? String(i.variantId) : "");
/** "Black, XL" for slips and order lists. */
export const lineOptions = (i: { options?: string | null; variant?: { variantValue: string } | null }) => i.options || i.variant?.variantValue || "";
