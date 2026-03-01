import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const ScheduleSchema = z.object({
    clipId: z.string(),
    platform: z.enum(["YOUTUBE_SHORTS", "TIKTOK", "INSTAGRAM_REELS", "LINKEDIN", "TWITTER_X"]),
    scheduledAt: z.string().datetime(),
});

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const posts = await prisma.scheduledPost.findMany({
        where: {
            clip: { project: { userId: session.user.id } },
        },
        include: {
            clip: { select: { id: true, title: true, thumbnailUrl: true, cloudinaryUrl: true } },
        },
        orderBy: { scheduledAt: "asc" },
    });

    return NextResponse.json({ posts });
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = ScheduleSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, platform, scheduledAt } = parsed.data;

    // Verify ownership
    const clip = await prisma.clip.findFirst({
        where: { id: clipId, project: { userId: session.user.id } },
    });
    if (!clip) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const post = await prisma.scheduledPost.create({
        data: { clipId, platform, scheduledAt: new Date(scheduledAt) },
    });

    return NextResponse.json({ post }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const postId = searchParams.get("id");
    if (!postId) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    await prisma.scheduledPost.deleteMany({
        where: {
            id: postId,
            clip: { project: { userId: session.user.id } },
        },
    });

    return NextResponse.json({ ok: true });
}
