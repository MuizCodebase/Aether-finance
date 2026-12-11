import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "./LoginPage";

export default function RegisterPage() {
  const { register, resendVerification } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Set once the account exists. The screen switches from the form to the
  // "check your email" state, because there is nothing to sign in to yet.
  const [created, setCreated] = useState(null);
  const [resent, setResent] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const data = await register(name, email, password);
      setCreated({ email: data.email, delivered: data.emailDelivered });
    } catch (err) {
      setError(err.response?.data?.message || "Could not create your account");
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setBusy(true);
    try {
      await resendVerification(created.email);
      setResent(true);
    } finally {
      setBusy(false);
    }
  }

  if (created) {
    return (
      <AuthLayout
        statement="One step left."
        support="Confirm your email and the ledger opens. Until then the account stays locked."
        footer={
          <>
            Wrong address?{" "}
            <button
              onClick={() => {
                setCreated(null);
                setResent(false);
              }}
              className="text-ink underline decoration-rule hover:decoration-ink"
            >
              Start over
            </button>
          </>
        }
      >
        <MailCheck size={30} className="text-accent" />
        <h1 className="mt-5 font-display text-[28px] font-medium leading-tight tracking-display">
          Check your email
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          We sent a verification link to <span className="text-ink-2">{created.email}</span>.
          It expires in 24 hours.
        </p>

        {/* Only shown when the send failed (no API key configured, or a mail
            provider error), so the user is never left guessing why nothing arrived. */}
        {created.delivered === false && (
          <p className="mt-4 text-[13px] leading-relaxed text-highlight">
            The email could not be sent from this server. Check the server console for the
            link.
          </p>
        )}

        {resent && <p className="mt-4 text-[13px] text-accent">A new link is on its way.</p>}

        <div className="mt-8 flex flex-col gap-2.5">
          <button onClick={handleResend} disabled={busy} className="btn-ghost">
            {busy ? "Sending…" : "Resend the link"}
          </button>
          <Link to="/login" className="btn-primary">
            Go to sign in
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      statement="Start with one honest number."
      support="Record what comes in and goes out, add the coins you hold, and Aether keeps the total current as prices move."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-ink underline decoration-rule hover:decoration-ink">
            Sign in
          </Link>
        </>
      }
    >
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-display">
        Create an account
      </h1>
      <p className="mt-1.5 text-[14px] text-muted">Takes about thirty seconds.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Name</span>
          <input
            className="input"
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Email</span>
          <input
            className="input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-muted">Password</span>
          <input
            className="input"
            type="password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
        </label>

        {error && <p className="text-[13px] text-loss">{error}</p>}

        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}
