import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const PublishSchema = z.object({
    clipId: z.string(),
    platform: z.enum(["YOUTUBE_SHORTS", "TIKTOK", "INSTAGRAM_REELS", "LINKEDIN"]),
    // Platform OAuth tokens (stored per-user; in production, fetch from DB)
    accessToken: z.string(),
    // Platform-specific optional fields
    instagramAccountId: z.string().optional(),
    linkedInPersonUrn: z.string().optional(),
    caption: z.string().optional(),
    title: z.string().optional(),
});

/**
 * POST /api/publish
 * Publish a clip to an external social platform immediately.
 */
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = PublishSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, platform, accessToken, instagramAccountId, linkedInPersonUrn, caption, title } = parsed.data;

    // Verify clip ownership and get Cloudinary URL
    const clip = await prisma.clip.findFirst({
        where: { id: clipId, project: { userId: session.user.id } },
        select: { id: true, title: true, cloudinaryUrl: true, hook: true },
    });
    if (!clip?.cloudinaryUrl) return NextResponse.json({ error: "Clip not found or not yet processed" }, { status: 404 });

    const finalTitle = (title ?? clip.title).slice(0, 100);
    const finalCaption = (caption ?? clip.hook).slice(0, 2200);
    const videoUrl = clip.cloudinaryUrl;

    try {
        let result;

        switch (platform) {
            case "YOUTUBE_SHORTS": {
                const { publishToYouTube } = await import("@/lib/social");
                // For YouTube we need a local path — in production, download from Cloudinary first
                result = await publishToYouTube(videoUrl, finalTitle, finalCaption, accessToken);
                break;
            }
            case "TIKTOK": {
                const { publishToTikTok } = await import("@/lib/social");
                result = await publishToTikTok(videoUrl, finalTitle, accessToken);
                break;
            }
            case "INSTAGRAM_REELS": {
                if (!instagramAccountId) return NextResponse.json({ error: "instagramAccountId required" }, { status: 400 });
                const { publishToInstagram } = await import("@/lib/social");
                result = await publishToInstagram(videoUrl, finalCaption, instagramAccountId, accessToken);
                break;
            }
            case "LINKEDIN": {
                if (!linkedInPersonUrn) return NextResponse.json({ error: "linkedInPersonUrn required" }, { status: 400 });
                const { publishToLinkedIn } = await import("@/lib/social");
                result = await publishToLinkedIn(videoUrl, finalCaption, linkedInPersonUrn, accessToken);
                break;
            }
        }

        // Record in ScheduledPost as PUBLISHED
        await prisma.scheduledPost.create({
            data: {
                clipId,
                platform,
                scheduledAt: new Date(),
                publishedAt: new Date(),
                status: "PUBLISHED",
            },
        });

        return NextResponse.json({ ok: true, result });
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unknown error";

        // Record failed attempt
        await prisma.scheduledPost.create({
            data: { clipId, platform, scheduledAt: new Date(), status: "FAILED", errorMsg: msg },
        });

        return NextResponse.json({ error: `Publish failed: ${msg}` }, { status: 500 });
    }
}
