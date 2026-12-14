export type ServiceRow = { title: string; body: string };

/**
 * Shipping and guarantee rows under the buy box — layout-spec.md section 3
 * ("delivery estimate line"), extended with the buyer-protection lines the
 * reference pattern shows. The copy comes from the admin-editable footer trust
 * items (site settings), so it is not hardcoded here.
 */
export default function ServiceRows({ rows }: { rows: ServiceRow[] }) {
  if (rows.length === 0) return null;
  return (
    <ul className="service-rows">
      {rows.map((row) => (
        <li key={row.title} className="service-rows__row">
          <span className="service-rows__title">{row.title}</span>
          <span className="service-rows__body">{row.body}</span>
        </li>
      ))}
    </ul>
  );
}
