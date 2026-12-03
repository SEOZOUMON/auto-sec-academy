import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { memberCookie, memberFromCookie } from "./lib/memberSession";
import { safeReturnPath } from "./lib/returnPath";

const privateCache = "private, no-store";
const developmentRuntimeAssets = new Set([
  "static/chunks/app-pages-internals.js",
  "static/chunks/_app-pages-browser_node_modules_next_dist_client_dev_noop-turbopack-hmr_js.js",
]);

function publicAsset(path: string) {
  const asset = path.slice("/_next/".length);
  if (process.env.NODE_ENV === "development" && developmentRuntimeAssets.has(asset)) return true;
  try {
    const dist = join(process.cwd(), ".next");
    const app = JSON.parse(readFileSync(join(dist, "app-build-manifest.json"), "utf8"));
    const build = JSON.parse(readFileSync(join(dist, "build-manifest.json"), "utf8"));
    const entryFiles = ["/layout", "/page", "/auth/page"].flatMap((entry) => app.pages[entry] ?? []);
    return [...entryFiles, ...(build.polyfillFiles ?? []), ...(build.rootMainFiles ?? []),
      ...(build.devFiles ?? []), ...(build.lowPriorityFiles ?? [])].includes(asset);
  } catch {
    return false;
  }
}

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/" || path === "/auth" || path === "/favicon.ico" || path === "/api/session" ||
      path === "/api/verified-labs/sil-ids" ||
      (process.env.NODE_ENV === "development" && path === "/_next/webpack-hmr")) {
    return NextResponse.next();
  }

  if (path.startsWith("/_next/static/") && publicAsset(path)) return NextResponse.next();

  if (memberFromCookie(request.cookies.get(memberCookie)?.value)) {
    return NextResponse.next({ headers: { "Cache-Control": privateCache, Vary: "Cookie" } });
  }
  if (path.startsWith("/_next/")) {
    return new NextResponse(null, { status: 404, headers: { "Cache-Control": privateCache } });
  }
  if (path.startsWith("/api/")) {
    return NextResponse.json({ error: "Connecte-toi pour accéder à la formation." }, {
      status: 401, headers: { "Cache-Control": privateCache },
    });
  }
  const login = new URLSearchParams({ mode: "login" });
  const search = new URLSearchParams(request.nextUrl.searchParams);
  if (path === "/account" || path === "/profile") {
    const code = search.get("code");
    if (code) {
      login.set("code", code);
      search.delete("code");
    }
  }
  login.set("next", safeReturnPath(path + (search.size ? `?${search}` : "")));
  const destination = new URL("/auth", request.url);
  const host = request.headers.get("host");
  if (host && /^(?:[a-z0-9.-]+|\[[a-f0-9:]+\])(?::[0-9]{1,5})?$/i.test(host)) destination.host = host;
  destination.search = login.toString();
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", privateCache);
  return response;
}

export const config = { runtime: "nodejs", matcher: "/:path*" };
