// Vercel may look for index.js instead of server.js as the Express entrypoint,
// so this re-exports the same handler. Keeping both names costs one line and
// removes the guesswork.
module.exports = require("./server");