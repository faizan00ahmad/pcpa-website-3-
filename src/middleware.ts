import { NextResponse, type NextRequest } from "next/server";

/*
 * A second lock on the administration area: without the sign-in cookie nobody gets past this point.
 * The cookie's signature and expiry are still checked by requireAdmin() on every admin page and action.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login" || request.cookies.has("pcpa-admin")) return NextResponse.next();
  return NextResponse.redirect(new URL("/admin/login", request.url));
}

export const config = { matcher: ["/admin/:path*"] };
