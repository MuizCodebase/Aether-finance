const app = require("./app");
const connectToDatabase = require("./config/db");
const env = require("./config/env");

// Vercel's Services mode runs this app as a serverless function, so the file has
// to export a handler instead of listening on a port. Locally we still want a
// real server, which is why the listen block below only runs when this file is
// executed directly (node server.js) rather than imported.

let ready = null;

async function handler(req, res) {
  if (!ready) {
    ready = connectToDatabase().catch((error) => {
      // Reset so the next request retries instead of caching a failed connect.
      ready = null;
      throw error;
    });
  }

  await ready;
  return app(req, res);
}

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

if (require.main === module) {
  startServer();
}

module.exports = handler;