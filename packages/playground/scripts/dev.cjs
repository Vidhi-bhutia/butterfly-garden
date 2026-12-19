const esbuild = require("esbuild");
const fs = require("node:fs");
const path = require("node:path");
const buildOptions = require("./bundle.cjs");
const { spawn } = require("node:child_process");
const writeHtml = require("./write-html.cjs");

async function start() {
  fs.mkdirSync(path.dirname(buildOptions.outfile), { recursive: true });
  const context = await esbuild.context(buildOptions);
  await context.rebuild();
  writeHtml();
  await context.watch();

  const server = spawn(process.execPath, [path.join(__dirname, "serve.cjs")], {
    stdio: "inherit",
    env: process.env
  });

  const shutdown = async () => {
    server.kill();
    await context.dispose();
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
