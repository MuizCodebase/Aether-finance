const app = require("./app");
const connectToDatabase = require("./config/db");
const env = require("./config/env");

// Local entry point: connect to MongoDB, then listen on a port.
// On Vercel the platform imports ./app directly, so nothing here runs there.
async function startServer() {
  await connectToDatabase();

  const server = app.listen(env.port, () => {
    console.log(`Aether Finance API running on http://localhost:${env.port}`);
  });

  // Port already taken is common (a previous run did not exit). Say so plainly
  // instead of letting an unhandled 'error' event dump a stack trace.
  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`ERROR: Port ${env.port} is already in use.`);
      console.error("   Stop the other process, or set PORT to something else in server/.env.");
      process.exit(1);
    }
    throw error;
  });
}

startServer();
