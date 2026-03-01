import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enqueueIngest } from "@/lib/queue";
import { z } from "zod";

const CreateProjectSchema = z.object({
    title: z.string().min(1).max(200),
    sourceUrl: z.string().url().optional(),
    mode: z.enum(["auto", "custom"]).default("auto"),
    customPrompt: z.string().max(500).optional(),
    aspectRatio: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
});

export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const projects = await prisma.project.findMany({
        where: { userId: session.user.id, deletedAt: null },
        include: { clips: { select: { id: true, status: true } }, _count: { select: { clips: true } } },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = CreateProjectSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
    }

    const { title, sourceUrl, mode, customPrompt, aspectRatio } = parsed.data;

    if (!sourceUrl) {
        return NextResponse.json(
            { error: "sourceUrl is required. File upload is handled via /api/upload" },
            { status: 400 }
        );
    }

    const project = await prisma.project.create({
        data: {
            userId: session.user.id,
            title,
            sourceUrl,
            sourceType: "YOUTUBE_URL",
            status: "PENDING",
        },
    });

    // Log the job
    await prisma.jobLog.create({
        data: { projectId: project.id, jobType: "INGEST", status: "PENDING" },
    });

    // Enqueue ingest → transcribe → analyze pipeline
    await enqueueIngest({ projectId: project.id, sourceUrl });

    return NextResponse.json({ project }, { status: 201 });
}
