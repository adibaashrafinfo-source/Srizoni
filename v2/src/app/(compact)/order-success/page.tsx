import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import T from "@/components/layout/T";

export const metadata = { title: "Order placed" };

export default function OrderSuccess({ searchParams }: { searchParams: { order?: string; method?: string } }) {
  const manual = searchParams.method === "bkash" || searchParams.method === "nagad";
  return (
    <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 text-center">
      <CheckCircle2 size={56} className="mx-auto text-srizoni-green" />
      <h1 className="mt-3 text-2xl font-extrabold text-srizoni-navy"><T k="Thank you! Your order is placed" /></h1>
      {searchParams.order ? <p className="mt-2 text-sm text-srizoni-muted"><T k="Order number {n}" v={{ n: searchParams.order.replace(/[^A-Z0-9-]/gi, "") }} /></p> : null}
      <p className="mt-3 text-[13px] text-srizoni-muted">
        <T k={manual ? "Our team will verify your mobile-wallet payment and confirm the order shortly." : "Pay in cash when the parcel arrives. We will confirm your order shortly."} />
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link href="/account/orders" className="rounded-full border border-srizoni-navy px-6 py-2.5 text-sm font-bold"><T k="My orders" /></Link>
        <Link href="/" className="rounded-full bg-srizoni-orange px-6 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark hover:text-white"><T k="Keep shopping" /></Link>
      </div>
    </div>
  );
}
