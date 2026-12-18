const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname,"../build");
if(!fs.existsSync(path.join(root,"route-manifest.json"))) throw new Error("Ejecuta npm run build antes de iniciar.");
const { publicPaths, privatePaths, legacyRedirects = {} } = JSON.parse(fs.readFileSync(path.join(root,"route-manifest.json"),"utf8"));
const types = {".html":"text/html; charset=utf-8",".xml":"application/xml; charset=utf-8",".txt":"text/plain; charset=utf-8",".json":"application/json; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".mp4":"video/mp4",".woff":"font/woff",".woff2":"font/woff2"};
const server = http.createServer((request,response) => {
 const url = new URL(request.url,"http://localhost");
 if(process.env.CANONICAL_REDIRECT === "true" && (request.headers.host?.split(":")[0] !== "www.sorprendentetour.com" || request.headers["x-forwarded-proto"] === "http")) { response.writeHead(301,{Location:"https://www.sorprendentetour.com" + url.pathname + url.search}); return response.end(); }
 let pathname;
 try { pathname = decodeURIComponent(url.pathname); } catch { response.writeHead(400); return response.end("Bad request"); }
 if(pathname !== "/" && pathname.endsWith("/") && publicPaths.includes(pathname.replace(/\/+$/,""))) { response.writeHead(301,{Location:pathname.replace(/\/+$/,"") + url.search}); return response.end(); }
 const redirect = legacyRedirects[pathname.replace(/\/+$/, "")];
 if(redirect) { response.writeHead(301,{Location:redirect + url.search}); return response.end(); }
 let status = 200;
 let target = publicPaths.includes(pathname) ? path.join(root,pathname.slice(1),"index.html") : privatePaths.includes(pathname) ? path.join(root,"client.html") : path.resolve(root,"." + pathname);
 if(!target.startsWith(root + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) { status = 404; target=path.join(root,"404.html"); }
 // Generated manifests and templates are deployment artifacts, not public pages.
 if(["/client.html","/route-manifest.json","/amplify-redirects.json"].includes(pathname)) { status=404; target=path.join(root,"404.html"); }
 response.writeHead(status,{"Content-Type":types[path.extname(target)] || "application/octet-stream","X-Content-Type-Options":"nosniff","Cache-Control":pathname.startsWith("/static/")?"public, max-age=31536000, immutable":"no-cache"});
 if(request.method === "HEAD") return response.end();
 fs.createReadStream(target).pipe(response);
});
server.listen(Number(process.env.PORT || 4173),process.env.HOST || "127.0.0.1",()=>console.log("Sorprendente Tour: http://" + (process.env.HOST || "127.0.0.1") + ":" + (process.env.PORT || 4173)));
