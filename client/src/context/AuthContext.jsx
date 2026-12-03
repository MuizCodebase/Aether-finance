import { createContext, useContext, useEffect, useState } from "react";
import { loginUser, registerUser, getCurrentUser } from "../api/endpoints";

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
  }

  async function register(name, email, password) {
    const data = await registerUser({ name, email, password });
    localStorage.setItem("aether-token", data.token);
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("aether-token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Tiny hook so components read auth without importing useContext everywhere.
export function useAuth() {
  return useContext(AuthContext);
}
