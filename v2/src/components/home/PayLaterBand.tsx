export default function PayLaterBand() {
  return (
    <section aria-label="Payment options" className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue px-5 py-3.5 text-white sm:flex-row sm:gap-5">
      <h2 className="text-base font-extrabold md:text-lg">Shop now, pay later with</h2>
      <div className="flex gap-2">
        <span className="rounded-md bg-white px-4 py-1.5 text-[13px] font-bold text-srizoni-navy">bKash</span>
        <span className="rounded-md bg-white px-4 py-1.5 text-[13px] font-bold text-srizoni-pink">Nagad</span>
        <span className="rounded-md bg-white px-4 py-1.5 text-[13px] font-bold text-srizoni-orange">COD</span>
      </div>
    </section>
  );
}
