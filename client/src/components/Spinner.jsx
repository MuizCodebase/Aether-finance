export default function Spinner({ label = "Loading" }) {
  return (
    <div className="flex items-center justify-center gap-3 py-24 text-[13px] text-muted">
      <span className="h-3.5 w-3.5 animate-spin rounded-full border border-rule border-t-accent" />
      {label}
    </div>
  );
}