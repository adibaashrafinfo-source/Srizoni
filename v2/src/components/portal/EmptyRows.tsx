/** A full-width "nothing here yet" row for admin/seller tables. Render it inside <tbody> when the list is empty. */
export default function EmptyRows({ cols, children }: { cols: number; children: React.ReactNode }) {
  return <tr><td colSpan={cols} className="px-4 py-10 text-center text-[13px] text-srizoni-muted">{children}</td></tr>;
}
