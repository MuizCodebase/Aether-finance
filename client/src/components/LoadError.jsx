// The failed state, shared by every screen that loads data. It never pretends
// the data is empty: it says the connection broke, reassures that nothing was
// lost, and offers the one action that helps.
export default function LoadError({ title, message, onRetry }) {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h2 className="text-section font-medium tracking-display">
        {title || "Could not load this."}
      </h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        {message || "The server did not answer."} Your data is safe; this is a
        connection problem.
      </p>
      {onRetry && (
        <button onClick={onRetry} className="btn-ghost mt-6">
          Try again
        </button>
      )}
    </div>
  );
}
