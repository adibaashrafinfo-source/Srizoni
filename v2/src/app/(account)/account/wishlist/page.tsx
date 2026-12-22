import WishlistPage from "@/app/(shop)/wishlist/page";

export const metadata = { title: "Wishlist" };

// The same saved-items list as the shop's /wishlist, but inside the dashboard.
export default function AccountWishlist() {
  return <WishlistPage />;
}
