import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { guestRegex, isDevelopmentEnvironment } from "./lib/constants";
import { isBot, isStaticAsset } from "./lib/bot-detection";
import { locales, defaultLocale } from "./i18n/request";

function getLocaleFromCookie(request: NextRequest) {
  const cookie = request.cookies.get("NEXT_LOCALE")?.value;
  return locales.includes(cookie as typeof locales[number]) ? cookie! : defaultLocale;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  /*
   * Playwright starts the dev server and requires a 200 status to
   * begin the tests, so this ensures that the tests can start
   */
  if (pathname.startsWith("/ping")) {
    return new Response("pong", { status: 200 });
  }

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Allow static assets (prevents blocking OG images, favicons, etc.)
  if (isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  // Allow bots/crawlers for SEO
  const userAgent = request.headers.get('user-agent') || '';
  if (isBot(userAgent)) {
    return NextResponse.next();
  }

  // Forward locale as a request header so layouts can read it without
  // accessing cookies() directly (which conflicts with cacheComponents).
  const locale = getLocaleFromCookie(request);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", locale);

  // Public routes
  const publicRoutes = [
    "/about", "/how-it-works", "/faq", "/developers",
    "/quran", "/hadith", "/search", "/topics", "/questions", "/speak",
    "/api/v1", // Public API endpoints
    "/api/mcp", // MCP server endpoint
    "/.well-known", // OAuth discovery endpoints
  ];

  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: !isDevelopmentEnvironment,
  });

  if (!token) {
    const redirectUrl = encodeURIComponent(request.url);

    return NextResponse.redirect(
      new URL(`/api/auth/guest?redirectUrl=${redirectUrl}`, request.url)
    );
  }

  const isGuest = guestRegex.test(token?.email ?? "");

  if (token && !isGuest && ["/login", "/register"].includes(pathname)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    "/",
    "/chat/:id",
    "/api/:path*",
    "/login",
    "/register",

    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt (metadata files)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
