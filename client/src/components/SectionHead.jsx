// Sentence case, no eyebrow above it, no rule through it — the heading is the
// only marker.
export default function SectionHead({ title, note, action }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <h2 className="text-[15px] font-medium text-ink">{title}</h2>
      <div className="flex items-baseline gap-3">
        {note && <span className="text-[13px] text-muted">{note}</span>}
        {action}
      </div>
    </div>
  );
}