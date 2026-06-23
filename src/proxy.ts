import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Employee / admin paths are public (uses cookie auth, not NextAuth)
  if (pathname.startsWith("/employee") || pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    return NextResponse.next();
  }

  const publicPaths = ["/login"];
  if (
    !req.auth &&
    !publicPaths.includes(pathname) &&
    !pathname.startsWith("/student-portal") &&
    !pathname.startsWith("/embed") &&
    !pathname.startsWith("/bookkeeper")
  ) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!api/upload|_next/static|_next/image|favicon.ico|login).*)"],
};
