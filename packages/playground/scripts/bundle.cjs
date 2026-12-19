const path = require("node:path");

const root = path.join(__dirname, "..");

module.exports = {
  entryPoints: [path.join(root, "src/main.tsx")],
  outfile: path.join(root, "dist/assets/app.js"),
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2020",
  sourcemap: true,
  minify: true,
  loader: { ".tsx": "tsx", ".css": "css" },
  alias: {
    "butterfly-garden": path.join(root, "../butterfly-garden/src/index.ts")
  }
};
