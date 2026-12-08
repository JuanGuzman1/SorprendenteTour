const fs = require("fs");
const path = require("path");
const assert = require("assert/strict");
const build = path.resolve(__dirname,"../build");
const { publicPaths, privatePaths } = JSON.parse(fs.readFileSync(path.join(build,"route-manifest.json"),"utf8"));
const titles = new Set();
for(const route of publicPaths) {
 const html = fs.readFileSync(path.join(build,route.slice(1),"index.html"),"utf8");
 assert.match(html,/<html lang="es-MX">/,route);
 assert.equal((html.match(/<h1[\s>]/g)||[]).length,1,route + " must have one H1");
 assert.match(html,/<link rel="canonical" href="https:\/\/www\.sorprendentetour\.com\//,route);
 assert.match(html,/application\/ld\+json/,route);
 assert.ok(html.includes('content="index,follow"'),route);
 if(route !== "/") assert.ok(!html.includes("Tours en la Huasteca Potosina con guías locales</h1>"),"Homepage incorrectly served on "+route);
 const title=html.match(/<title>(.*?)<\/title>/)[1];
 assert.ok(!titles.has(title),"Duplicate title: " + route);titles.add(title);
 for(const match of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)){
  const target=match[1].split(/[?#]/)[0];
  if(!target.startsWith("/")) continue;
  const photoDirectory = path.join(build, "assets", "images");
  const photo = path.resolve(build, "." + target);
  const isPhoto = target.startsWith("/assets/images/") && photo.startsWith(photoDirectory + path.sep) && fs.statSync(photo, { throwIfNoEntry: false })?.isFile();
  assert.ok(publicPaths.includes(target) || privatePaths.includes(target) || isPhoto, "Broken internal link "+target+" on "+route);
 }
 for(const match of html.matchAll(/<img\b[^>]*src="([^"]+)"/g)){
  const src=match[1];
  if(src.startsWith("/")) assert.ok(fs.existsSync(path.join(build,src.slice(1))),"Missing image "+src+" on "+route);
 }
}
const sitemap = fs.readFileSync(path.join(build,"sitemap.xml"),"utf8");
assert.equal((sitemap.match(/<loc>/g)||[]).length,publicPaths.length);
for(const route of privatePaths) assert.ok(!sitemap.includes("<loc>https://www.sorprendentetour.com"+route+"</loc>"));
assert.ok(fs.readFileSync(path.join(build,"404.html"),"utf8").includes("noindex,follow"));
assert.ok(fs.readFileSync(path.join(build,"robots.txt"),"utf8").includes("Sitemap: https://www.sorprendentetour.com/sitemap.xml"));
console.log("Validated HTML, H1, unique titles, canonicals, schema, local images, internal links and sitemap for " + publicPaths.length + " URLs.");
