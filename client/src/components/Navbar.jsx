import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// Three destinations, so a slim top rail beats a sidebar.
const links = [
  { to: "/", label: "Overview" },
  { to: "/expenses", label: "Cash" },
  { to: "/crypto", label: "Crypto" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navRef = useRef(null);
  const [indicator, setIndicator] = useState(null);

  // The active underline is one element that slides between links rather than a
  // per-link border switching on. Measuring the live DOM keeps it exact at any width.
  useEffect(() => {
    function measure() {
      const nav = navRef.current;
      if (!nav) return;

      const active = nav.querySelector('[data-active="true"]');
      if (!active) {
        setIndicator(null);
        return;
      }

      setIndicator({
        left: active.offsetLeft + 10,
        width: Math.max(active.offsetWidth - 20, 0),
      });
    }

    measure();
    // Re-measure after fonts load, since the label widths depend on the face.
    document.fonts?.ready.then(measure).catch(() => {});
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-rule-soft bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1180px] items-center gap-8 px-5 md:px-8">
        <NavLink to="/" className="flex items-baseline gap-2">
          <span className="font-display text-[19px] font-medium tracking-display text-ink">
            Aether
          </span>
          <span className="hidden text-[11px] text-muted sm:inline">Finance</span>
        </NavLink>

        <nav ref={navRef} className="relative flex items-center gap-1">
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-[14px] transition-colors duration-200 ${
                  isActive ? "text-ink" : "text-muted hover:text-ink-2"
                }`
              }
            >
              {({ isActive }) => <span data-active={isActive}>{label}</span>}
            </NavLink>
          ))}

          {/* The travelling underline. Rendered only once measured, so it never
              flashes at the wrong position on first paint. */}
          {indicator && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-px bg-accent transition-[left,width] duration-300 ease-out"
              style={{ left: indicator.left, width: indicator.width }}
            />
          )}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <span className="hidden text-[13px] text-muted md:inline">{user?.name}</span>
          <button
            onClick={logout}
            className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
          >
            <LogOut size={15} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}