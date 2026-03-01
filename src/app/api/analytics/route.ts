import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/analytics
 * Returns engagement analytics for all the user's clips across all platforms.
 * Query params:
 *   - from: ISO date string (default: 30 days ago)
 *   - to: ISO date string (default: now)
 *   - platform: filter by platform (optional)
 */
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const platform = searchParams.get("platform") ?? undefined;
    const from = searchParams.get("from")
        ? new Date(searchParams.get("from")!)
        : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const to = searchParams.get("to") ? new Date(searchParams.get("to")!) : new Date();

    // Get all clip IDs owned by this user
    const userClips = await prisma.clip.findMany({
        where: { project: { userId: session.user.id } },
        select: { id: true, title: true, score: true, cloudinaryUrl: true },
    });
    const clipIds = userClips.map((c: { id: string }) => c.id);

    // Aggregate analytics
    const analytics = await prisma.clipAnalytic.findMany({
        where: {
            clipId: { in: clipIds },
            recordedAt: { gte: from, lte: to },
            ...(platform ? { platform: platform as never } : {}),
        },
        orderBy: { recordedAt: "desc" },
    });

    // Aggregate totals per clip
    const totalsMap: Record<string, { views: number; likes: number; shares: number; comments: number }> = {};
    for (const a of analytics) {
        if (!totalsMap[a.clipId]) totalsMap[a.clipId] = { views: 0, likes: 0, shares: 0, comments: 0 };
        totalsMap[a.clipId].views += a.views;
        totalsMap[a.clipId].likes += a.likes;
        totalsMap[a.clipId].shares += a.shares;
        totalsMap[a.clipId].comments += a.comments;
    }

    type Totals = { views: number; likes: number; shares: number; comments: number };
    type ClipRow = { id: string; title: string; score: number; cloudinaryUrl: string | null; totals: Totals };
    const topClips: ClipRow[] = (userClips as Array<{ id: string; title: string; score: number; cloudinaryUrl: string | null }>)
        .map((clip): ClipRow => ({ ...clip, totals: (totalsMap[clip.id] ?? { views: 0, likes: 0, shares: 0, comments: 0 }) as Totals }))
        .sort((a: ClipRow, b: ClipRow) => b.totals.views - a.totals.views)
        .slice(0, 20);

    type AnalyticRow = { views: number; likes: number; shares: number; comments: number };
    const globalTotals = analytics.reduce(
        (acc: Totals, a: AnalyticRow) => ({ views: acc.views + a.views, likes: acc.likes + a.likes, shares: acc.shares + a.shares, comments: acc.comments + a.comments }),
        { views: 0, likes: 0, shares: 0, comments: 0 }
    );

    return NextResponse.json({ globalTotals, topClips, analytics });
}

/**
 * POST /api/analytics — record a new data point (called by a webhook or cron job)
 */
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    if (!body?.clipId || !body?.platform) {
        return NextResponse.json({ error: "clipId and platform required" }, { status: 400 });
    }

    // Verify ownership
    const clip = await prisma.clip.findFirst({
        where: { id: body.clipId, project: { userId: session.user.id } },
    });
    if (!clip) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const entry = await prisma.clipAnalytic.create({
        data: {
            clipId: body.clipId,
            platform: body.platform,
            views: body.views ?? 0,
            likes: body.likes ?? 0,
            shares: body.shares ?? 0,
            comments: body.comments ?? 0,
        },
    });

    return NextResponse.json({ entry }, { status: 201 });
}
