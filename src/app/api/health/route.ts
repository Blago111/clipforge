import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/health
 * Health check used by Docker/Railway/Fly.io load balancers and docker-compose.
 * Returns 200 if DB is reachable, 503 otherwise.
 */
export async function GET() {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return NextResponse.json({ status: "ok", db: "connected", ts: new Date().toISOString() });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "db error";
        return NextResponse.json({ status: "error", db: msg }, { status: 503 });
    }
}
