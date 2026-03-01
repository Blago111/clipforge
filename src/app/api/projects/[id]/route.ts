import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const { id } = await params;
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const project = await prisma.project.findFirst({
        where: { id, userId: session.user.id, deletedAt: null },
        include: {
            transcript: { select: { language: true, fullText: true } },
            clips: {
                orderBy: { score: "desc" },
                include: { brandTemplate: { select: { name: true, primaryColor: true, fontFamily: true } } },
            },
            jobLogs: { orderBy: { createdAt: "desc" }, take: 20 },
        },
    });

    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ project });
}

export async function DELETE(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    await prisma.project.updateMany({
        where: { id, userId: session.user.id },
        data: { deletedAt: new Date() },
    });

    return NextResponse.json({ ok: true });
}
