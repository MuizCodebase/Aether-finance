import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Check } from "lucide-react";

// A toast confirms an action the user just took. It is the only element that
// overshoots on entry: a small pop reads as "done", where a fade reads as "maybe".
const ToastContext = createContext(null);

let nextId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message) => {
    const id = ++nextId;
    setToasts((list) => [...list, { id, message }]);
    setTimeout(() => {
      setToasts((list) => list.filter((toast) => toast.id !== id));
    }, 2600);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="animate-toast flex items-center gap-2.5 rounded-[10px] border border-rule bg-paper-3 px-4 py-2.5 text-[13px] text-ink shadow-lift"
          >
            <Check size={14} className="text-accent" />
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}