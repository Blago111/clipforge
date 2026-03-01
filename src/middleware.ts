import { auth } from "@/lib/auth";
import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { locales, defaultLocale } from "@/i18n";

const intlMiddleware = createMiddleware({
    locales,
    defaultLocale,
    localePrefix: "always",
});

const PUBLIC_PATHS = [
    "/api/auth",
    "/_next",
    "/favicon.ico",
    "/clips",       // public static clips
];

export default async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Skip middleware for public/static paths
    if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
        return NextResponse.next();
    }

    // API routes: require auth, no i18n redirect
    if (pathname.startsWith("/api/")) {
        const session = await auth();
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        return NextResponse.next();
    }

    // All other routes: apply i18n + auth
    return intlMiddleware(request);
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
