import { X } from "lucide-react";

// A right-hand sheet on wide screens, a bottom sheet on phones. It is a work
// surface, so it gets a solid plane and a rule at the top rather than a blur.
export default function Modal({ open, title, onClose, children }) {
  if (!open) return null;

  return (
    <div className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-paper/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        className="animate-modal max-h-[92vh] w-full max-w-[420px] overflow-y-auto rounded-t-[18px] border border-rule bg-paper-2 sm:max-h-[88vh] sm:rounded-[16px]"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-rule-soft px-5 py-4">
          <h2 className="font-display text-[17px] font-medium tracking-display">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted transition-colors hover:text-ink"
            aria-label="Close"
          >
            <X size={17} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}