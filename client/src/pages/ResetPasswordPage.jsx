import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { resetPassword } from "../api/endpoints";
import PasswordField from "../components/PasswordField";
import { AuthLayout } from "./LoginPage";

// The page a reset link lands on: choose a new password. The token is sent to the
// server with the new password, and the server decides whether it is still good.
export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const tooShort = password.length > 0 && password.length < 8;
  const mismatch = confirm.length > 0 && confirm !== password;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("The two passwords do not match");
      return;
    }

    setBusy(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.message || "Could not reset your password");
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout
        statement="That link is incomplete."
        support="A reset link carries a token. Request a fresh email and open the link from there."
        footer={null}
      >
        <XCircle size={30} className="text-loss" />
        <h1 className="mt-5 font-display text-[28px] font-medium leading-tight tracking-display">
          No link to use
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          This page expects a reset link from your email.
        </p>
        <Link to="/forgot-password" className="btn-primary mt-8 w-full">
          Request a new link
        </Link>
      </AuthLayout>
    );
  }

  if (done) {
    return (
      <AuthLayout
        statement="New password set."
        support="Sign in with it now. Any earlier reset links no longer work."
        footer={null}
      >
        <CheckCircle2 size={30} className="text-accent" />
        <h1 className="mt-5 font-display text-[28px] font-medium leading-tight tracking-display">
          Password updated
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Your password has been changed.
        </p>
        <button onClick={() => navigate("/login")} className="btn-primary mt-8 w-full">
          Go to sign in
        </button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      statement="Choose something new."
      support="Eight characters at least. A short phrase you can remember beats a short scramble you cannot."
      footer={
        <>
          Changed your mind?{" "}
          <Link to="/login" className="text-ink underline decoration-rule hover:decoration-ink">
            Back to sign in
          </Link>
        </>
      }
    >
      <h1 className="font-display text-[28px] font-medium leading-tight tracking-display">
        Set a new password
      </h1>
      <p className="mt-1.5 text-[14px] text-muted">Then sign in with it.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <PasswordField
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          label="New password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          minLength={8}
          autoFocus
        />

        <PasswordField
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          label="Confirm password"
          placeholder="Type it again"
          autoComplete="new-password"
          minLength={8}
        />

        {tooShort && <p className="text-[13px] text-muted">Use at least 8 characters.</p>}
        {mismatch && <p className="text-[13px] text-loss">The two passwords do not match.</p>}
        {error && <p className="text-[13px] text-loss">{error}</p>}

        <button
          type="submit"
          className="btn-primary w-full"
          disabled={busy || tooShort || mismatch}
        >
          {busy ? "Saving…" : "Set new password"}
        </button>
      </form>
    </AuthLayout>
  );
}
