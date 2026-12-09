// A thin progress bar. Calm by default; it only turns to the loss colour when
// something is actually wrong (`tone="over"`), so colour means something.
export default function ProgressBar({ percent, tone = "accent", height = 4 }) {
  const fill =
    tone === "over" ? "bg-loss" : tone === "highlight" ? "bg-highlight" : "bg-accent";

  return (
    <div
      className="w-full overflow-hidden rounded-full bg-paper-3"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      {/* Scale is animated instead of width so the bar stays on the compositor. */}
      <div
        className={`h-full w-full origin-left rounded-full ${fill} transition-transform duration-500 ease-out`}
        style={{ transform: `scaleX(${Math.min(Math.max(percent, 0), 100) / 100})` }}
      />
    </div>
  );
}