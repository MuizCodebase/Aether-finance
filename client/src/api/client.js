import axios from "axios";

// Locally, the Vite proxy forwards /api to Express, so a relative path is right.
// On Vercel the API lives at /api too, so the default works there as well.
// Set VITE_API_URL only if you host the API on a different domain.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api" });

// Attach the saved token to every request automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("aether-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;