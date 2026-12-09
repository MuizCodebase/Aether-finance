// One glyph per action, with the written label kept for screen readers and
// hover. A dense row cannot carry two words per control without crowding.
export default function IconButton({
  icon: Icon,
  label,
  onClick,
  tone,
  spinning = false,
  size = 16,
  framed = false,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      data-tone={tone}
      disabled={spinning}
      className={framed ? "icon-action icon-action-framed" : "icon-action"}
    >
      <Icon size={size} aria-hidden="true" className={spinning ? "animate-spin" : undefined} />
    </button>
  );
}
