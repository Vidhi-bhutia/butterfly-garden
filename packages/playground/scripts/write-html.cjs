const fs = require("node:fs");
const path = require("node:path");

module.exports = function writeHtml() {
  const root = path.join(__dirname, "..");
  fs.mkdirSync(path.join(root, "dist"), { recursive: true });
  let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  html = html.replace(
    '<script type="module" src="/src/main.tsx"></script>',
    '<link rel="stylesheet" href="./assets/app.css"><script type="module" src="./assets/app.js"></script>'
  );
  fs.writeFileSync(path.join(root, "dist/index.html"), html);
};
