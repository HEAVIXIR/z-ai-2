import { NextResponse, type NextRequest } from "next/server";
import { safeInternalRedirect } from "@/lib/auth-redirect";

const USER_COOKIE_NAME = "heavix-user";
const ADMIN_PAGE_PREFIX = "/admin";
const ADMIN_API_PREFIX = "/api/admin";
const LISTING_CREATE_PATH = "/listings/new";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isBrandDirectory = pathname === "/brands" || pathname.startsWith("/brands/");
  const userAgent = req.headers.get("user-agent") ?? "";
  const isPreview = process.env.HEAVIX_ENV === "preview";
  const isPreviewCrawler =
    isPreview &&
    /bot|crawler|spider|slurp|facebookexternalhit|meta-externalagent/i.test(userAgent);

  // HEAD probes must not execute the dynamic homepage and its database fan-out.
  // Keep this fast path Preview-only; normal GET and all Production traffic pass through.
  if (isPreview && pathname === "/" && req.method === "HEAD") {
    return new NextResponse(null, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/html; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  // Preview is explicitly noindex. Some social/AI crawlers ignore robots.txt
  // and repeatedly trigger expensive dynamic brand-directory renders.
  // Return a cheap 404 only for crawlers on Preview; Production is untouched.
  if (isBrandDirectory && isPreviewCrawler) {
    return new NextResponse(null, {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const isAdminPage = pathname === ADMIN_PAGE_PREFIX || pathname.startsWith(`${ADMIN_PAGE_PREFIX}/`);
  const isAdminApi = pathname.startsWith(`${ADMIN_API_PREFIX}/`);
  const isListingCreate = pathname === LISTING_CREATE_PATH || pathname.startsWith(`${LISTING_CREATE_PATH}/`);

  if (!isAdminPage && !isAdminApi && !isListingCreate) return NextResponse.next();
  if (pathname.endsWith("/health")) return NextResponse.next();

  const userCookie = req.cookies.get(USER_COOKIE_NAME)?.value;
  if (userCookie && userCookie.length > 0) return NextResponse.next();

  if (isAdminApi) {
    return NextResponse.json(
      { error: "Unauthorized", message: "User authentication required." },
      { status: 401 },
    );
  }

  const loginUrl = req.nextUrl.clone();
  const redirectTo = safeInternalRedirect(pathname + (req.nextUrl.search ?? ""), "/");
  loginUrl.pathname = "/login";
  loginUrl.search = "";
  loginUrl.searchParams.set("redirect", redirectTo);
  return NextResponse.redirect(loginUrl, 307);
}

export const config = { matcher: ["/", "/admin/:path*", "/api/admin/:path*", "/listings/new/:path*", "/brands/:path*"] };
