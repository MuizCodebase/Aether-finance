import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PasswordField from "../components/PasswordField";

// Shared shell for both auth pages: a statement on the left, the form on the
// right. The statement is prose, not decoration — it says what the product is.
export function AuthLayout({ statement, support, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between border-r border-rule-soft p-12 lg:flex">
        <span className="font-display text-[19px] font-medium tracking-display">Aether</span>

        <div className="max-w-[420px]">
          <p className="font-display text-[38px] font-medium leading-[1.08] tracking-display">
            {statement}
          </p>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">{support}</p>
        </div>

        {/* The shape of the ledger, with every figure withheld. A signed-out
            visitor should see what the app does, never a number they could
            mistake for a real balance. */}
        <div className="max-w-[420px]">
          <div className="flex items-baseline justify-between border-t border-rule-soft py-3 text-[13px]">
            <span className="text-muted">Cash</span>
            <span className="text-ink-2">•••••</span>
          </div>
          <div className="flex items-baseline justify-between border-t border-rule-soft py-3 text-[13px]">
            <span className="text-muted">Crypto</span>
            <span className="text-ink-2">•••••</span>
          </div>
          <div className="flex items-baseline justify-between border-t border-rule py-3">
            <span className="text-[13px] text-ink">Net worth</span>
            <span className="text-ink-2">•••••</span>
          </div>
        </div>
      </aside>

      <main className="flex flex-col justify-center px-6 py-14 sm:px-12">
        <div className="mx-auto w-full max-w-[360px]">
          <span className="mb-10 block font-display text-[19px] font-medium tracking-display lg:hidden">
            Aether
          </span>
          {children}
          <p className="mt-6 text-[13px] text-muted">{footer}</p>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      statement="Every account, in one column."
      support="Cash and crypto are tracked in the same ledger, so the number at the top is the one that matters — what you actually have."
      footer={
        <>
          New here?{" "}
          <Link to="/register" className="text-ink underline decoration-rule hover:decoration-ink">
            Create an account
          </Link>
        </>
      }
    >
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-display">
        Sign in
      </h1>
        <div className="mt-1.5 flex items-baseline justify-between gap-4">
          <p className="text-[14px] text-muted">Welcome back.</p>
          <Link
            to="/forgot-password"
            className="text-[13px] text-muted underline decoration-rule transition-colors hover:text-ink hover:decoration-ink"
          >
            Forgot password?
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-muted">Email</span>
            <input
              className="input"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <PasswordField
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />

          {error && <p className="text-[13px] text-loss">{error}</p>}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </AuthLayout>
  );
}