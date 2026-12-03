// Vercel's Express runtime looks for a file that imports express and exports the
// application. ./app is exactly that module, so this file exists to guarantee the
// expected filename is present at the service root.
module.exports = require("./app");
