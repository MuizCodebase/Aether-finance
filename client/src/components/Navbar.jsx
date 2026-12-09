import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { CircleUserRound, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCurrency } from "../context/CurrencyContext";
import CurrencyPicker from "./CurrencyPicker";

// Five destinations is the most a slim rail can hold without crowding, so the
// labels are short and the two planning pages sit next to each other.
const links = [
  { to: "/", label: "Overview" },
  { to: "/expenses", label: "Cash" },
  { to: "/budgets", label: "Budgets" },
  { to: "/goals", label: "Goals" },
  { to: "/crypto", label: "Crypto" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { code } = useCurrency();
  const [picking, setPicking] = useState(false);
  const location = useLocation();
  const navRef = useRef(null);
  const [indicator, setIndicator] = useState(null);

  // The active underline is one element that slides between links rather than a
  // per-link border switching on. It is a fixed-width tick moved only by
  // transform, so the animation stays on the compositor at any label width.
  const TICK = 18;

  useEffect(() => {
    function measure() {
      const nav = navRef.current;
      if (!nav) return;

      const active = nav.querySelector('[data-active="true"]');
      if (!active) {
        setIndicator(null);
        return;
      }

      // offsetLeft is relative to the scrolling row, so the tick measures in the
      // same space it is drawn — no drift when the mobile row is scrolled.
      setIndicator({
        x: active.offsetLeft + active.offsetWidth / 2 - TICK / 2,
      });
    }

    measure();
    // Re-measure after fonts load, since the label widths depend on the face.
    document.fonts?.ready.then(measure).catch(() => {});
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-rule-soft bg-paper">
      {/* Two rows until there is genuinely room for one. The five destinations
          plus the brand and the controls measure about 835px, so the single row
          only appears from 860px up; below that the links take their own
          scrollable line rather than squeezing the controls off. */}
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5 min-[860px]:h-16 min-[860px]:flex-nowrap min-[860px]:gap-8 min-[860px]:px-6 min-[860px]:py-0 xl:px-8">
        <NavLink to="/" className="flex shrink-0 items-baseline gap-2">
          <span className="font-display text-[19px] font-medium tracking-display text-ink">
            Aether
          </span>
          <span className="hidden text-[11px] text-muted sm:inline">Finance</span>
        </NavLink>

        {/* Below 860px this row moves to the second line and scrolls sideways, so
            a destination is never clipped off the edge. From 860px it is a plain
            inline rail that fits. */}
        <nav
          ref={navRef}
          className="relative order-last -mx-4 flex w-[calc(100%+2rem)] items-center gap-1 overflow-x-auto px-4
                     [scrollbar-width:none] min-[860px]:order-none min-[860px]:mx-0 min-[860px]:w-auto min-[860px]:overflow-visible min-[860px]:px-0"
        >
          {links.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `shrink-0 rounded-md px-3 py-2 text-[14px] transition-colors duration-200 ${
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
              className="pointer-events-none absolute bottom-0 left-0 h-px w-[18px] bg-accent transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${indicator.x}px)` }}
            />
          )}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-3">
          <button
            onClick={() => setPicking(true)}
            className="tnum-mono flex items-center gap-1 rounded-md px-2 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
            aria-label={`Display currency: ${code}. Change it`}
            title="Change display currency"
          >
            {code}
          </button>
          <span className="flex items-center gap-2" title={user?.name}>
            <CircleUserRound size={20} className="text-muted" aria-hidden="true" />
            <span className="hidden text-[13px] text-muted md:inline">{user?.name}</span>
          </span>
          <button
            onClick={logout}
            className="group flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-muted transition-colors hover:text-ink"
            aria-label="Sign out"
          >
            <LogOut size={15} className="transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      <CurrencyPicker open={picking} onClose={() => setPicking(false)} />
    </header>
  );
}