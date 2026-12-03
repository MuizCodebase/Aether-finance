import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { AuthLayout } from "./LoginPage";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      await register(name, email, password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Could not create your account");
    } finally {
      setBusy(false);
    }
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