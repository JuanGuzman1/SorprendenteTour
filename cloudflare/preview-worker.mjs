import routes from "../build-preview/route-manifest.json" with { type: "json" };

const csp = `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://i.ytimg.com https://img.youtube.com; font-src 'self' data:; connect-src 'self' ${routes.catalogOrigin}; frame-src https://www.youtube-nocookie.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`;
function decorate(response) {
  const result = new Response(response.body, response);
  result.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  result.headers.set("X-Content-Type-Options", "nosniff");
  result.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  result.headers.set("Content-Security-Policy", csp);
  result.headers.set("Cache-Control", "no-cache");
  return result;
}
export default {
  async fetch(request, env) {
    if (!["GET", "HEAD"].includes(request.method)) return decorate(new Response("Método no permitido.", { status: 405, headers: { Allow: "GET, HEAD" } }));
    const url = new URL(request.url);
    let pathname;
    try { pathname = decodeURIComponent(url.pathname); } catch { return decorate(new Response("Bad request", { status: 400 })); }
    const normalized = pathname.replace(/\/+$/, "") || "/";
    if (routes.legacyRedirects[normalized]) return decorate(new Response(null, { status: 301, headers: { Location: routes.legacyRedirects[normalized] + url.search } }));
    if (pathname !== normalized && routes.publicPaths.includes(normalized)) return decorate(new Response(null, { status: 301, headers: { Location: normalized + url.search } }));
    const hidden = ["/route-manifest.json", "/amplify-redirects.json", "/asset-manifest.json", "/client.html", "/sitemap.xml"];
    let target = routes.publicPaths.includes(pathname) ? (pathname === "/" ? "" : pathname) + "/index.html" : routes.privatePaths.includes(normalized) ? "/client.html" : pathname;
    let status = 200;
    if (hidden.includes(pathname) || pathname.startsWith("/api/") || pathname.endsWith(".map")) { target = "/404.html"; status = 404; }
    const assetUrl = new URL(target, url.origin);
    let response = await env.ASSETS.fetch(new Request(assetUrl, { method: request.method }));
    if (response.status === 404) {
      response = await env.ASSETS.fetch(new Request(new URL("/404.html", url.origin), { method: request.method }));
      status = 404;
    }
    return decorate(new Response(response.body, { status: status === 404 ? 404 : response.status, headers: response.headers }));
  }
};
