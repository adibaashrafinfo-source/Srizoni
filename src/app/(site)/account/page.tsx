import { redirect } from "next/navigation";

// The account area is its order history for now; /account is the address people expect.
export default function AccountPage() {
  redirect("/account/orders");
}
