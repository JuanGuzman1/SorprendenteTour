process.env.NODE_ENV = "production";
require("./register.cjs");
const fs = require("fs");
const path = require("path");
const React = require("react");
const { renderToString } = require("react-dom/server");
const { StaticRouter } = require("react-router-dom/server");
const App = require("../src/App").default;
const { pageMeta, structuredData, publicPaths, privatePaths, legacyRedirects, siteOrigin } = require("../src/data/seo");
const build = path.resolve(__dirname,"..",process.env.BUILD_PATH || "build");
const indexTemplate = fs.readFileSync(path.join(build,"index.html"),"utf8");
const template = indexTemplate.includes('<div id="root"></div>') ? indexTemplate : fs.readFileSync(path.join(build,"client.html"),"utf8");
const escape = value => value.replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
function renderRoute(route) {
 const meta = pageMeta(route);
 const body = renderToString(React.createElement(StaticRouter,{location:route},React.createElement(App)));
 let html = template.replace(/<title>[\s\S]*?<\/title>/,"<title>" + escape(meta.title) + "</title>");
 for (const [attribute,name,content] of [["name","description",meta.description],["name","robots",meta.robots],["property","og:title",meta.title],["property","og:description",meta.description],["property","og:url",meta.canonical],["property","og:image",meta.image]]) {
  const pattern = new RegExp('<meta ' + attribute + '="' + name + '"[^>]*>');
  html = html.replace(pattern,'<meta ' + attribute + '="' + name + '" content="' + escape(content) + '">');
 }
 html = html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="' + escape(meta.canonical) + '">');
 html = html.replace("</head>",'<script type="application/ld+json" id="route-schema">' + JSON.stringify(structuredData(route)).replace(/</g,"\\u003c") + "</script></head>");
 return html.replace('<div id="root"></div>', '<div id="root">' + body + "</div>");
}
for(const route of publicPaths) {
 const target = path.join(build, route === "/" ? "" : route.slice(1), "index.html");
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,renderRoute(route));
}
fs.writeFileSync(path.join(build,"404.html"),renderRoute("/pagina-no-encontrada"));
fs.writeFileSync(path.join(build,"client.html"),template.replace('content="index,follow"','content="noindex,follow"'));
fs.writeFileSync(path.join(build,"sitemap.xml"),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + publicPaths.map(route => "  <url><loc>" + siteOrigin + (route === "/" ? "/" : route) + "</loc></url>").join("\n") + "\n</urlset>\n");
fs.writeFileSync(path.join(build,"route-manifest.json"),JSON.stringify({publicPaths,privatePaths,legacyRedirects},null,2));
const rules = [
 { source:"https://sorprendentetour.com",target:siteOrigin,status:"301",condition:null },
 ...Object.entries(legacyRedirects).map(([source,target]) => ({source,target,status:"301",condition:null})),
 ...publicPaths.filter(route => route !== "/").map(route => ({source:route + "/",target:route,status:"301",condition:null})),
 ...publicPaths.map(route => ({source:route,target:(route === "/" ? "" : route) + "/index.html",status:"200",condition:null})),
 ...privatePaths.map(route => ({source:route,target:"/client.html",status:"200",condition:null})),
 {source:"/<*>",target:"/404.html",status:"404",condition:null}
];
fs.writeFileSync(path.join(build,"amplify-redirects.json"),JSON.stringify(rules,null,2));
console.log("Prerendered " + publicPaths.length + " public URLs, sitemap and 404.html.");
