// A section head is the title and, optionally, one action. The note is set on
// the same baseline but at the meta size, so it reads as support for the title
// rather than a third competing label.
export default function SectionHead({ title, note, action }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="text-title font-medium text-ink">{title}</h2>
      {(note || action) && (
        <div className="flex items-baseline gap-3 text-meta text-muted">
          {note && <span>{note}</span>}
          {action}
        </div>
      )}
    </div>
  );
}
