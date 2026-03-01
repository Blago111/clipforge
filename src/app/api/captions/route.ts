import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buildAssSubtitles, burnCaptions } from "@/lib/ffmpeg";
import { uploadFile } from "@/lib/storage";
import { z } from "zod";
import { v4 as uuid } from "uuid";
import fs from "fs";
import path from "path";

const CaptionStyleSchema = z.object({
    font: z.string().default("Inter"),
    fontSize: z.number().int().min(16).max(120).default(52),
    primaryColor: z.string().regex(/^[0-9A-Fa-f]{6}$/).default("00FFFF"),
    outlineColor: z.string().regex(/^[0-9A-Fa-f]{6}$/).default("000000"),
    bold: z.boolean().default(true),
    animation: z.enum(["pop", "highlight", "none"]).default("highlight"),
});

const CaptionsSchema = z.object({
    clipId: z.string(),
    localVideoPath: z.string(), // server-side path (dev) or Cloudinary URL (prod)
    style: CaptionStyleSchema.optional(),
});

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = CaptionsSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, localVideoPath, style } = parsed.data;

    const clip = await prisma.clip.findFirst({
        where: { id: clipId },
        include: {
            project: {
                select: { userId: true, transcript: { select: { words: true } } },
            },
        },
    });

    if (!clip || clip.project.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Get word-timestamped captions for clip's time range
    const allWords = (clip.project.transcript?.words ?? []) as {
        word: string; start: number; end: number; confidence: number;
    }[];

    const clipWords = allWords.filter(
        (w) => w.start >= clip.startSec && w.end <= clip.endSec
    ).map((w) => ({ ...w, start: w.start - clip.startSec, end: w.end - clip.startSec }));

    const assContent = buildAssSubtitles(clipWords, style ?? {});

    const outputId = uuid();
    const tmpDir = path.join(process.cwd(), "tmp", "captions");
    fs.mkdirSync(tmpDir, { recursive: true });

    const assPath = path.join(tmpDir, `${outputId}.ass`);
    fs.writeFileSync(assPath, assContent, "utf-8");

    const captionedPath = await burnCaptions(localVideoPath, assPath, outputId);
    const { url } = await uploadFile(captionedPath, "clipforge/clips");

    await prisma.clip.update({
        where: { id: clipId },
        data: { cloudinaryUrl: url, captionStyle: style ?? {} },
    });

    // Cleanup
    [assPath, captionedPath].forEach((f) => { if (fs.existsSync(f)) fs.unlinkSync(f); });

    return NextResponse.json({ url });
}
