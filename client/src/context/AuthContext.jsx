import { createContext, useContext, useEffect, useState } from "react";
import {
  loginUser,
  registerUser,
  getCurrentUser,
  resendVerification as resendVerificationRequest,
} from "../api/endpoints";

// One context holds the logged-in user for the whole app.
const AuthContext = createContext(null);

// The identity is cached beside the token so a reload can paint immediately and
// start fetching data while the token is re-checked. The server still decides;
// this only removes a serial round trip from every cold start.
const CACHED_USER = "aether-user";

function readCachedUser() {
  try {
    const raw = localStorage.getItem(CACHED_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function cacheUser(user) {
  if (user) localStorage.setItem(CACHED_USER, JSON.stringify(user));
  else localStorage.removeItem(CACHED_USER);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readCachedUser);
  const [loading, setLoading] = useState(() => !readCachedUser());

  // On first load, if a token exists, ask the server who we are.
  useEffect(() => {
    const token = localStorage.getItem("aether-token");
    if (!token) {
      cacheUser(null);
      setUser(null);
      setLoading(false);
      return;
    }

    getCurrentUser()
      .then((data) => {
        setUser(data.user);
        cacheUser(data.user);
      })
      .catch((error) => {
        // A rejected token ends the session; a network failure does not, so a
        // flaky connection cannot sign someone out.
        if (error.response?.status === 401) {
          localStorage.removeItem("aether-token");
          cacheUser(null);
          setUser(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await loginUser({ email, password });
    localStorage.setItem("aether-token", data.token);
    cacheUser(data.user);
    setUser(data.user);
    return data.user;
  }

  // Registering no longer signs you in: there is no token until the email is
  // confirmed, so this only reports whether the email actually went out.
  async function register(name, email, password) {
    return registerUser({ name, email, password });
  }

  // Called after a successful verification so the banner clears immediately
  // without needing a full page reload.
  function markVerified() {
    setUser((current) => {
      if (!current) return current;
      const next = { ...current, emailVerified: true };
      cacheUser(next);
      return next;
    });
  }

  function logout() {
    localStorage.removeItem("aether-token");
    cacheUser(null);
    setUser(null);
  }

  const resendVerification = (email) =>
    resendVerificationRequest(email || user?.email);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        markVerified,
        resendVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Tiny hook so components read auth without importing useContext everywhere.
export function useAuth() {
  return useContext(AuthContext);
}
