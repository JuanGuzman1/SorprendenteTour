const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
require("./register.cjs");
const root = path.resolve(__dirname, "..");
const catalogUrl = new URL(require("../src/aws-exports").default.aws_appsync_graphqlEndpoint);
if (catalogUrl.protocol !== "https:") throw new Error("El catálogo requiere una URL HTTPS.");
const env = { ...process.env, NODE_ENV: "production", REACT_APP_PREVIEW: "true", REACT_APP_GA4_MEASUREMENT_ID: "", BUILD_PATH: "build-preview", GENERATE_SOURCEMAP: "false" };
for (const entry of process.argv.includes("--prepare-only") ? [] : [require.resolve("react-scripts/scripts/build"), path.join(__dirname, "prerender.cjs")]) {
  const result = spawnSync(process.execPath, [entry], { cwd: root, env, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status || 1);
}
const build = path.join(root, "build-preview");
function sanitize(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) sanitize(file);
    else if (entry.name.endsWith(".html")) {
      let html = fs.readFileSync(file, "utf8");
      html = html.replace(/<script\b[^>]*src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>/g, "")
        .replace(/<script\b(?![^>]*(?:src=|type=))[^>]*>[\s\S]*?<\/script>/g, "")
        .replace(/<meta name="robots"[^>]*>/g, '<meta name="robots" content="noindex,nofollow">');
      fs.writeFileSync(file, html);
    }
  }
}
sanitize(build);
fs.writeFileSync(path.join(build, "robots.txt"), "User-agent: *\nDisallow: /\n");
fs.writeFileSync(path.join(build, ".assetsignore"), "**/*.map\namplify-redirects.json\nasset-manifest.json\nsitemap.xml\n");
const manifestFile = path.join(build, "route-manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
fs.writeFileSync(manifestFile, JSON.stringify({ ...manifest, catalogOrigin: catalogUrl.origin }, null, 2));
for (const route of manifest.publicPaths) {
  const html = fs.readFileSync(path.join(build, route.slice(1), "index.html"), "utf8");
  if (!html.includes('content="noindex,nofollow"') || /googletagmanager|gtag\(/.test(html)) throw new Error("Preview isolation failed: " + route);
}
console.log("Preview ready: " + manifest.publicPaths.length + " public pages, live catalog reads and WhatsApp inquiries.");
