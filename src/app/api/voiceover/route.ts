import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { generateVoiceover, VoiceId } from "@/lib/tts";
import { mergeVoiceover } from "@/lib/ffmpeg";
import { uploadFile } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { v4 as uuid } from "uuid";
import fs from "fs";

const VoiceoverSchema = z.object({
    clipId: z.string(),
    text: z.string().min(1).max(2000),
    voice: z.enum(["alloy", "echo", "fable", "onyx", "nova", "shimmer"]).default("nova"),
    replaceOriginalAudio: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = VoiceoverSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const { clipId, text, voice, replaceOriginalAudio } = parsed.data;

    const clip = await prisma.clip.findFirst({
        where: { id: clipId },
        include: { project: { select: { userId: true } } },
    });

    if (!clip || clip.project.userId !== session.user.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (!clip.cloudinaryUrl) {
        return NextResponse.json({ error: "Clip not yet rendered. Generate clip first." }, { status: 400 });
    }

    const outputId = uuid();
    const audioPath = await generateVoiceover(text, voice as VoiceId, outputId);

    let finalUrl = clip.cloudinaryUrl;

    if (replaceOriginalAudio && clip.cloudinaryUrl.startsWith("/clips/")) {
        // Only possible with local clips (dev mode)
        const localClipPath = `./public${clip.cloudinaryUrl}`;
        const mergedPath = await mergeVoiceover(localClipPath, audioPath, `${outputId}_merged`);
        const { url } = await uploadFile(mergedPath, "clipforge/clips");
        finalUrl = url;
        if (fs.existsSync(mergedPath)) fs.unlinkSync(mergedPath);
    } else {
        // Upload just the audio for the frontend to play separately
        const { url } = await uploadFile(audioPath, "clipforge/voiceover");
        await prisma.clip.update({ where: { id: clipId }, data: { voiceoverUrl: url } });
        finalUrl = url;
    }

    // Cleanup temp audio
    if (fs.existsSync(audioPath)) fs.unlinkSync(audioPath);

    return NextResponse.json({ voiceoverUrl: finalUrl });
}
