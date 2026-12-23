import HistoryList from "@/components/portal/HistoryList";

export const metadata = { title: "Browsing history" };

export default function HistoryPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <h1 className="text-[24px] font-extrabold text-srizoni-ink">Browsing history</h1>
      <HistoryList />
    </div>
  );
}
