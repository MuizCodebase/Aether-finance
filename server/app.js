const express = require("express");
const cors = require("cors");

const connectToDatabase = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const holdingRoutes = require("./routes/holdingRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const goalRoutes = require("./routes/goalRoutes");
const billRoutes = require("./routes/billRoutes");
const insightRoutes = require("./routes/insightRoutes");

// The app is built separately from the listener so the same code can run two
// ways: as a normal Node server locally, or as a serverless function on Vercel.
// Vercel's Express runtime looks for a file that imports express and exports the
// app, which is exactly what this module is.
const app = express();

// Behind a proxy (Vercel), trust the forwarded protocol/host.
app.set("trust proxy", 1);

// Allow the React dev server to call us, and let us read JSON bodies.
app.use(cors());
app.use(express.json());

// A tiny health check so you can confirm the server is awake. Declared before the
// database middleware so it answers even when the database is unreachable.
app.get(["/api/health", "/health"], (req, res) => {
  res.json({ status: "ok", app: "Aether Finance" });
});

// Connect once per instance and reuse it. On a serverless platform the module
// stays warm between requests, so this avoids reconnecting on every call.
let databaseReady = null;
app.use((req, res, next) => {
  if (!databaseReady) {
    databaseReady = connectToDatabase().catch((error) => {
      // Reset so the next request retries instead of reusing a failed connect.
      databaseReady = null;
      throw error;
    });
  }
  databaseReady.then(() => next()).catch(next);
});

// Vercel's Services mode can forward the path with the /api prefix removed,
// while local dev sends /api/... intact. Rather than guess, mount every router
// at both spellings and let Express pick whichever matched.
const routers = {
  auth: authRoutes,
  transactions: transactionRoutes,
  holdings: holdingRoutes,
  dashboard: dashboardRoutes,
  budgets: budgetRoutes,
  goals: goalRoutes,
  bills: billRoutes,
  insights: insightRoutes,
};

for (const [name, router] of Object.entries(routers)) {
  app.use(`/api/${name}`, router);
  app.use(`/${name}`, router);
}

// One error handler catches anything thrown by controllers and sends a clean message.
// A rejection the client caused (bad field, malformed id) is a 400, not a 500:
// reporting "the server broke" for a typo sends people looking in the wrong place.
app.use((error, req, res, next) => {
  if (error.name === "ValidationError") {
    const first = Object.values(error.errors || {})[0];
    return res.status(400).json({ message: first?.message || "That value is not valid" });
  }

  if (error.name === "CastError") {
    return res.status(400).json({ message: `Invalid value for ${error.path}` });
  }

  console.error(error.message);
  res.status(500).json({ message: "Something went wrong on the server" });
});

module.exports = app;
