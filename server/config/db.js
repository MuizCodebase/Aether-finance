const dns = require("dns");
const mongoose = require("mongoose");
const env = require("./env");

// Node's SRV lookups (needed by mongodb+srv:// Atlas URIs) use a separate
// resolver from Windows'. Some VPN clients (WARP, ProtonVPN) leave it pointing at
// 127.0.0.1 with nothing listening, which fails with ECONNREFUSED. If the app
// asked for custom DNS servers we use those, and otherwise fall back to public
// resolvers only when the inherited ones are unusable.
function configureDns() {
  if (env.dnsServers.length) {
    dns.setServers(env.dnsServers);
    return;
  }

  const inherited = dns.getServers();
  const isLoopback = (server) => /^(127\.|::1$|localhost)/.test(server);
  if (!inherited.length || inherited.every(isLoopback)) {
    const publicResolvers = ["1.1.1.1", "8.8.8.8"];
    dns.setServers(publicResolvers);
    console.log(`DNS override in use (${publicResolvers.join(", ")})`);
  }
}

// Connect once when the server starts. Mongoose keeps the connection open for us,
// but on a serverless platform this module can be imported by more than one code
// path, so the in-flight promise is memoized: repeated calls reuse one connection
// instead of opening several.
let connection = null;

function connectToDatabase() {
  if (connection) return connection;

  connection = openConnection().catch((error) => {
    // Allow a later attempt rather than caching a permanent failure.
    connection = null;
    throw error;
  });

  return connection;
}

async function openConnection() {
  configureDns();

  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 15000 });
  } catch (error) {
    // A failed Atlas lookup is usually local DNS, not a dead cluster, so say that.
    if (error.code === "ECONNREFUSED" || /querySrv/i.test(error.message)) {
      console.error(
        "ERROR: MongoDB hostname lookup failed. This is local DNS, not your database."
      );
      console.error(
        "   Set DNS_SERVERS=1.1.1.1,8.8.8.8 in server/.env, or use a standard mongodb:// URI."
      );
    }
    throw error;
  }

  console.log("OK: MongoDB connected");
}

module.exports = connectToDatabase;
