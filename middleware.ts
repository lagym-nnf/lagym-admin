import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Origins allowed to call /api/* from a browser (the Flutter web app).
// Native mobile apps are unaffected — CORS only applies to browsers.
const WEB_APP_ORIGINS = (
  process.env.WEB_APP_ALLOWED_ORIGINS ?? "https://lagym.hr,https://www.lagym.hr"
).split(",");

function isAllowedOrigin(origin: string): boolean {
  return (
    WEB_APP_ORIGINS.includes(origin) ||
    // Local flutter web dev servers use arbitrary ports
    origin.startsWith("http://localhost:") ||
    origin.startsWith("http://127.0.0.1:")
  );
}

function withCors(response: NextResponse, origin: string): NextResponse {
  response.headers.set("Access-Control-Allow-Origin", origin);
  response.headers.set("Vary", "Origin");
  response.headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Authorization, Content-Type"
  );
  response.headers.set("Access-Control-Max-Age", "86400");
  return response;
}

export async function middleware(request: NextRequest) {
  // API routes: no session redirect (they authenticate themselves via
  // Bearer tokens / webhook secrets — redirecting them to /login breaks
  // the mobile app and the Stripe/RevenueCat webhooks). The middleware
  // only adds CORS headers so the Flutter web app can call them.
  if (request.nextUrl.pathname.startsWith("/api/")) {
    const origin = request.headers.get("origin");
    const allowed = origin !== null && isAllowedOrigin(origin);

    if (request.method === "OPTIONS") {
      const preflight = new NextResponse(null, { status: 204 });
      return allowed ? withCors(preflight, origin) : preflight;
    }

    const response = NextResponse.next();
    return allowed ? withCors(response, origin) : response;
  }

  return await updateSession(request);
}

export const config = {
  matcher: [
    // Admin pages (session auth), excluding static assets and public pages
    "/((?!api/|terms|privacy|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    // API routes (CORS only — see above)
    "/api/:path*",
  ],
};
