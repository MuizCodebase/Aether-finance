import axios from "axios";

// The frontend and API deploy as two separate Vercel projects, so the browser
// must call the API's own domain. Set VITE_API_URL at build time to that domain
// (for example https://aether-finance-ez4c.vercel.app). Locally it stays unset
// and the Vite proxy forwards /api to Express, so no configuration is needed.
const apiOrigin = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";

const api = axios.create({
  baseURL: `${apiOrigin}/api`,
  // Sending the token in a header is enough; cookies are not used by this app.
  withCredentials: false,
  // Give up after 20s. Without this a stalled database leaves the UI spinning
  // forever with no way for the person to tell that anything went wrong.
  timeout: 20000,
});

// Attach the saved token to every request automatically.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("aether-token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;