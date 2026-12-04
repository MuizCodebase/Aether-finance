import { useState } from "react";
import { MailWarning } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// A persistent, quiet nag. Verification is not enforced, so this informs rather
// than blocks — one line, one action, sitting under the nav rail.
export default function VerifyBanner() {
  const { user, resendVerification } = useAuth();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!user || user.emailVerified) return null;

  async function handleResend() {
    setBusy(true);
    try {
      await resendVerification();
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-b border-rule-soft bg-paper-2">
      <div className="mx-auto flex max-w-[1180px] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 md:px-8">
        <MailWarning size={15} className="shrink-0 text-highlight" />
        <p className="text-[13px] text-ink-2">
          {sent
            ? `Verification link sent to ${user.email}.`
            : `Confirm ${user.email} to secure your account.`}
        </p>
        {!sent && (
          <button
            onClick={handleResend}
            disabled={busy}
            className="action ml-auto underline disabled:opacity-50"
          >
            {busy ? "Sending…" : "Resend link"}
          </button>
        )}
      </div>
    </div>
  );
}
