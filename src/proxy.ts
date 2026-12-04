import { NextResponse, type NextRequest } from "next/server";
import { isProtected } from "@/lib/routes";

/**
 * Optimistic route guard only: `gamb_s` is a non-secret hint that a session exists (it outlives the
 * 15-minute access cookie). The backend still authorizes every API call.
 */
const GUEST_ONLY = ["/login", "/register"];

export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const hasSession = req.cookies.has("gamb_s");
  if (!hasSession && isProtected(pathname)) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (hasSession && GUEST_ONLY.includes(pathname)) return NextResponse.redirect(new URL("/", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/bets/:path*", "/wallet/:path*", "/profile/:path*", "/notifications/:path*", "/pnl/:path*", "/stake-settings/:path*", "/login", "/register"],
};
