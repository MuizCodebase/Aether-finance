import { createContext, useContext, useEffect, useState } from "react";
import {
  loginUser,
  registerUser,
  getCurrentUser,
  resendVerification as resendVerificationRequest,
} from "../api/endpoints";

// One context holds the logged-in user for the whole app.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, if a token exists, ask the server who we are.
  useEffect(() => {
    const token = localStorage.getItem("aether-token");
    if (!token) {
      setLoading(false);
      return;
    }

    getCurrentUser()
      .then((data) => setUser(data.user))
      .catch(() => localStorage.removeItem("aether-token"))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const data = await loginUser({ email, password });
    localStorage.setItem("aether-token", data.token);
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
    setUser((current) => (current ? { ...current, emailVerified: true } : current));
  }

  function logout() {
    localStorage.removeItem("aether-token");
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
