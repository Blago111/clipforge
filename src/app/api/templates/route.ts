import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const TemplateSchema = z.object({
    name: z.string().min(1).max(60),
    logoUrl: z.string().url().optional(),
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#7c3aed"),
    fontFamily: z.string().default("Inter"),
    fontColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#ffffff"),
    captionPosition: z.enum(["top", "middle", "bottom"]).default("bottom"),
    captionAnimation: z.enum(["pop", "highlight", "none"]).default("highlight"),
});

// GET /api/templates — list all templates for the current user
export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const templates = await prisma.brandTemplate.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ templates });
}

// POST /api/templates — create a new brand template
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = TemplateSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const template = await prisma.brandTemplate.create({
        data: { ...parsed.data, userId: session.user.id },
    });

    return NextResponse.json({ template }, { status: 201 });
}
