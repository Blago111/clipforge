import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enqueueClip } from "@/lib/queue";
import { z } from "zod";

const GenerateClipSchema = z.object({
    clipId: z.string(),
    videoPath: z.string(), // server-side path to the source video
    aspectRatio: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
});

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = GenerateClipSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, videoPath, aspectRatio } = parsed.data;

    const clip = await prisma.clip.findFirst({
        where: { id: clipId },
        include: { project: { select: { userId: true, id: true } } },
    });

    if (!clip || clip.project.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await enqueueClip({
        clipId,
        projectId: clip.project.id,
        videoPath,
        startSec: clip.startSec,
        endSec: clip.endSec,
        aspectRatio,
    });

    return NextResponse.json({ status: "queued", clipId });
}
