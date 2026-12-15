export default function PayLaterBand() {
  return (
    <section className="rounded-2xl bg-gradient-to-br from-srizoni-navy to-srizoni-blue px-5 py-5 text-white md:flex md:items-center md:justify-between">
      <div>
        <h2 className="text-lg font-extrabold md:text-xl">Shop now, pay later with</h2>
        <p className="mt-0.5 text-[13px] text-white/80">Pay with mobile wallets or cash when it arrives at your door.</p>
      </div>
      <div className="mt-3 flex gap-2 md:mt-0">
        <span className="rounded-full bg-srizoni-navy px-4 py-1.5 text-[13px] font-bold ring-1 ring-white/40">bKash</span>
        <span className="rounded-full bg-srizoni-pink px-4 py-1.5 text-[13px] font-bold">Nagad</span>
        <span className="rounded-full bg-srizoni-orange px-4 py-1.5 text-[13px] font-bold">Cash on Delivery</span>
      </div>
    </section>
  );
}
