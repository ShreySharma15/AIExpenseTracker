import { Users } from "lucide-react";
/** Each metadata item owns its baseline; separators are decorative, not text glue. */
export function TransactionMetadata({
  shared,
  category,
  group,
  voided,
}: {
  shared: boolean;
  category: string;
  group?: string | null;
  voided: boolean;
}) {
  const items = [
    ...(shared
      ? [
          <span key="shared" className="metadata-shared">
            <Users size={13} aria-hidden="true" />
            Shared
          </span>,
        ]
      : []),
    <span key="category">{category}</span>,
    ...(group ? [<span key="group">{group}</span>] : []),
    ...(voided ? [<span key="voided">Voided</span>] : []),
  ];
  return (
    <small className="transaction-metadata">
      {items.map((item, i) => (
        <span key={item.key} className="metadata-item">
          {i > 0 && (
            <span className="metadata-separator" aria-hidden="true">
              ·
            </span>
          )}
          {item}
        </span>
      ))}
    </small>
  );
}
