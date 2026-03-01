import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cleanAudio } from "@/lib/audioclean";
import { uploadFile } from "@/lib/storage";
import { z } from "zod";
import fs from "fs";

const AudioCleanSchema = z.object({
    clipId: z.string(),
    localVideoPath: z.string(), // server-side path or Cloudinary URL
    noiseReduction: z.number().min(0).max(1).default(0.21),
    normalizeVolume: z.boolean().default(true),
    highPassHz: z.number().int().default(80),
    lowPassHz: z.number().int().default(16000),
});

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = AudioCleanSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, localVideoPath, noiseReduction, normalizeVolume, highPassHz, lowPassHz } = parsed.data;

    // Verify ownership
    const clip = await prisma.clip.findFirst({
        where: { id: clipId, project: { userId: session.user!.id! } },
    });
    if (!clip) return NextResponse.json({ error: "Not found" }, { status: 404 });

    // Run audio cleaning
    const cleanedPath = await cleanAudio(localVideoPath, clipId, {
        noiseReduction, normalizeVolume, highPassHz, lowPassHz,
    });

    // Upload cleaned video
    const { url: cleanedUrl } = await uploadFile(cleanedPath, "clipforge/audio-clean");

    // Persist AudioProfile + update clip URL
    await prisma.$transaction([
        prisma.audioProfile.upsert({
            where: { clipId },
            create: { clipId, noiseReduction, normalizeVolume, highPassHz, lowPassHz, cleanedUrl },
            update: { noiseReduction, normalizeVolume, highPassHz, lowPassHz, cleanedUrl },
        }),
        prisma.clip.update({
            where: { id: clipId },
            data: { cloudinaryUrl: cleanedUrl },
        }),
    ]);

    // Cleanup temp
    if (fs.existsSync(cleanedPath)) fs.unlinkSync(cleanedPath);

    return NextResponse.json({ url: cleanedUrl });
}

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const clipId = searchParams.get("clipId");
    if (!clipId) return NextResponse.json({ error: "Missing clipId" }, { status: 400 });

    const profile = await prisma.audioProfile.findUnique({
        where: { clipId },
        include: { clip: { select: { project: { select: { userId: true } } } } },
    });

    if (!profile || profile.clip.project.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ profile });
}
