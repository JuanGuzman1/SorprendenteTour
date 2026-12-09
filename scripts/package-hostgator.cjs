const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const project = path.resolve(__dirname, "..");
const build = path.join(project, "build");
const destination = path.join(project, "tmp");
const archive = path.join(destination, "sorprendente-tour-hostgator.zip");
const { publicPaths, privatePaths, legacyRedirects } = JSON.parse(fs.readFileSync(path.join(build, "route-manifest.json"), "utf8"));
const escapePattern = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const routePattern = routes => routes.filter(route => route !== "/").map(route => escapePattern(route.slice(1))).join("|");

function apacheRules() {
  const publicRoutes = routePattern(publicPaths);
  const privateRoutes = routePattern(privatePaths);
  const redirects = Object.entries(legacyRedirects)
    .map(([source, target]) => `RewriteRule ^${escapePattern(source.slice(1))}/?$ ${target} [R=301,L]`);
  return [
    "# Sorprendente Tour",
    "DirectoryIndex index.html",
    "DirectorySlash Off",
    "ErrorDocument 404 /404.html",
    "RewriteEngine On",
    "RewriteOptions AllowNoSlash",
    "RewriteRule ^\\.well-known(?:/|$) - [L]",
    "RewriteCond %{HTTP_HOST} ^sorprendentetour\\.com$ [NC,OR]",
    "RewriteCond %{SERVER_PORT} =80",
    "RewriteCond %{HTTP_HOST} ^(?:www\\.)?sorprendentetour\\.com$ [NC]",
    "RewriteRule ^ https://www.sorprendentetour.com%{REQUEST_URI} [R=301,L,NE]",
    ...redirects,
    `RewriteRule ^(${publicRoutes}|${privateRoutes})/$ /$1 [R=301,L]`,
    `RewriteRule ^(?:${privateRoutes})$ /client.html [END]`,
    `RewriteRule ^(${publicRoutes})$ /$1/index.html [END]`,
    "RewriteRule ^$ /index.html [END]",
    "RewriteCond %{REQUEST_FILENAME} -f",
    "RewriteRule ^ - [END]",
    "RewriteRule ^ - [R=404,L]",
    "",
  ].join("\n");
}

const home = fs.readFileSync(path.join(build, "index.html"), "utf8");
if (!home.includes('content="index,follow"') || home.includes("preview-banner")) throw new Error("Ejecuta el build de producción antes de empacar.");

const excluded = new Set(["route-manifest.json", "amplify-redirects.json", "asset-manifest.json"]);
fs.mkdirSync(destination, { recursive: true });
const site = fs.mkdtempSync(path.join(destination, "hostgator-site-"));
fs.cpSync(build, site, {
  recursive: true,
  filter: file => !excluded.has(path.basename(file)) && !file.endsWith(".map"),
});
fs.writeFileSync(path.join(site, ".htaccess"), apacheRules());
const result = spawnSync("tar.exe", ["-a", "-cf", archive, "-C", site, "."], { stdio: "inherit" });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error("No se pudo crear el ZIP de HostGator.");
console.log("Sitio preparado en " + site);
console.log("Paquete de HostGator: " + archive);
