const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const buildOptions = require("./bundle.cjs");
const writeHtml = require("./write-html.cjs");

fs.mkdirSync(path.dirname(buildOptions.outfile), { recursive: true });
esbuild.build(buildOptions).then(() => {
  writeHtml();
  console.log("Playground build complete.");
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
