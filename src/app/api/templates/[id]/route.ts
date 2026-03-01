import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const UpdateSchema = z.object({
    name: z.string().min(1).max(60).optional(),
    logoUrl: z.string().url().optional().nullable(),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    fontFamily: z.string().optional(),
    fontColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    captionPosition: z.enum(["top", "middle", "bottom"]).optional(),
    captionAnimation: z.enum(["pop", "highlight", "none"]).optional(),
});

async function getOwnedTemplate(id: string, userId: string) {
    return prisma.brandTemplate.findFirst({ where: { id, userId } });
}

// GET /api/templates/[id]
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const template = await getOwnedTemplate(params.id, session.user.id);
    if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({ template });
}

// PATCH /api/templates/[id]
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await getOwnedTemplate(params.id, session.user.id);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const template = await prisma.brandTemplate.update({
        where: { id: params.id },
        data: parsed.data,
    });

    return NextResponse.json({ template });
}

// DELETE /api/templates/[id]
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const existing = await getOwnedTemplate(params.id, session.user.id);
    if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.brandTemplate.delete({ where: { id: params.id } });

    return NextResponse.json({ ok: true });
}
