// Startup file for hosts that run a Node.js file directly (cPanel "Setup Node.js App"). Build first: npm run build.
const { createServer } = require("node:http");
const next = require("next");

process.env.NODE_ENV = "production";
const app = next({ dev: false, dir: __dirname });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(process.env.PORT || 3000);
});
