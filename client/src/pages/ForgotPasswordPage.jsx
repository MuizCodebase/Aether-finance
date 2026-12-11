import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { forgotPassword } from "../api/endpoints";
import { AuthLayout } from "./LoginPage";

// Asking for a reset link. The reply is deliberately the same whether or not the
// address exists, so this page cannot be used to find out who has an account.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not send the link");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <AuthLayout
        statement="Check your inbox."
        support="The link takes you straight to a page where you choose a new password. It stays valid for one hour."
        footer={
          <>
            Remembered it?{" "}
            <Link to="/login" className="text-ink underline decoration-rule hover:decoration-ink">
              Back to sign in
            </Link>
          </>
        }
      >
        <MailCheck size={30} className="text-accent" />
        <h1 className="mt-5 font-display text-[28px] font-medium leading-tight tracking-display">
          Check your email
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          If <span className="text-ink-2">{email}</span> is registered, a reset link is on
          its way. It expires in one hour.
        </p>
        <button onClick={() => setSent(false)} className="btn-ghost mt-8 w-full">
          Use a different email
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      statement="Locked out is not locked in."
      support="Enter the address on the account and we send a link that lets you set a new password. Your ledger is untouched."
      footer={
        <>
          Remembered it?{" "}
          <Link to="/login" className="text-ink underline decoration-rule hover:decoration-ink">
            Back to sign in
          </Link>
        </>
      }
    >
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-display">
        Forgot password
      </h1>
      <p className="mt-1.5 text-[14px] text-muted">
        We’ll email you a link to choose a new one.
      </p>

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
            autoFocus
            required
          />
        </label>

        {error && <p className="text-[13px] text-loss">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </AuthLayout>
  );
}
