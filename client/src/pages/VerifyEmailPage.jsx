import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle } from "lucide-react";
import { verifyEmailToken } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import Spinner from "../components/Spinner";

// The page a verification link lands on. It runs once, reports the outcome, and
// never auto-retries: a link consumed twice would fail confusingly.
export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const navigate = useNavigate();
  const { user, markVerified } = useAuth();

  const [state, setState] = useState(token ? "checking" : "invalid");
  const [message, setMessage] = useState("");
  // Guards against React's development double-invoke consuming the token twice.
  const attempted = useRef(false);

  useEffect(() => {
    if (!token || attempted.current) return;
    attempted.current = true;

    verifyEmailToken(token)
      .then((data) => {
        setState("done");
        setMessage(data.message || "Email verified");
        if (user) markVerified();
      })
      .catch((error) => {
        setState("failed");
        setMessage(error.response?.data?.message || "We could not verify that link");
      });
  }, [token, user, markVerified]);

  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-[400px] text-center">
        <span className="mb-10 block font-display text-[19px] font-medium tracking-display">
          Aether
        </span>

        {state === "checking" && <Spinner label="Confirming your email" />}

        {state === "done" && (
          <>
            <CheckCircle2 size={34} className="mx-auto text-accent" />
            <h1 className="mt-5 font-display text-[26px] font-medium tracking-display">
              Email confirmed
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              {message}. Your account is ready.
            </p>
            <button onClick={() => navigate(user ? "/" : "/login")} className="btn-primary mt-7">
              {user ? "Go to overview" : "Sign in"}
            </button>
          </>
        )}

        {(state === "failed" || state === "invalid") && (
          <>
            <XCircle size={34} className="mx-auto text-loss" />
            <h1 className="mt-5 font-display text-[26px] font-medium tracking-display">
              {state === "invalid" ? "No link to check" : "Link did not work"}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">
              {state === "invalid"
                ? "This page expects a verification link from your email."
                : message}
            </p>
            <p className="mt-3 text-[13px] text-muted">
              Sign in and use “Resend link” on the banner to get a fresh one.
            </p>
            <Link to="/login" className="btn-ghost mt-7">
              Go to sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
