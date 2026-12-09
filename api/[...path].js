// Vercel serverless entry point. Files in a root-level api/ directory are served
// as functions, and the [..path] catch-all makes this file receive every /api/*
// request, so Express can do the routing it already knows how to do.
//
// The Express app connects to MongoDB lazily on first request, so exporting it
// directly is enough: Vercel calls app(req, res) for each invocation.
module.exports = require("../server/app");
