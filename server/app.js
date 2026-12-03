const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const holdingRoutes = require("./routes/holdingRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// The app is built separately from the listener so the same code can run two
// ways: as a normal Node server locally, or as a serverless function on Vercel.
const app = express();

// Behind a proxy (Vercel), trust the forwarded protocol/host so redirects and
// secure cookies behave. Harmless locally.
app.set("trust proxy", 1);

// Allow the React dev server to call us, and let us read JSON bodies.
app.use(cors());
app.use(express.json());

// A tiny health check so you can confirm the server is awake. Mounted both
// with and without the /api prefix because Vercel's Services mode strips it.
app.get(["/api/health", "/health"], (req, res) => {
  res.json({ status: "ok", app: "Aether Finance" });
});

// Vercel's Services mode routes this app under /api and forwards the path with
// the prefix removed, while local dev sends /api/... intact. Rather than guess,
// mount every router at both spellings - Express picks whichever matched.
const routers = {
  auth: authRoutes,
  transactions: transactionRoutes,
  holdings: holdingRoutes,
  dashboard: dashboardRoutes,
};

for (const [name, router] of Object.entries(routers)) {
  app.use(`/api/${name}`, router);
  app.use(`/${name}`, router);
}

// One error handler catches anything thrown by controllers and sends a clean message.
app.use((error, req, res, next) => {
  console.error(error.message);
  res.status(500).json({ message: "Something went wrong on the server" });
});

module.exports = app;