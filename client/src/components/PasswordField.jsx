import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// A password input with a show/hide control. The toggle is a real button (so it
// is keyboard-reachable and announced), but it sits inside the field's padding,
// which is why the input needs extra room on the right.
export default function PasswordField({
  value,
  onChange,
  label = "Password",
  placeholder = "••••••••",
  autoComplete = "current-password",
  minLength,
  autoFocus,
  required = true,
}) {
  const [shown, setShown] = useState(false);

  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] text-muted">{label}</span>
      <span className="relative block">
        <input
          className="input pr-10"
          type={shown ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          minLength={minLength}
          autoFocus={autoFocus}
          required={required}
        />
        <button
          type="button"
          onClick={() => setShown((current) => !current)}
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          title={shown ? "Hide password" : "Show password"}
          className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center justify-center rounded-[6px] p-1.5 text-muted transition-colors hover:text-ink"
        >
          {shown ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </span>
    </label>
  );
}
