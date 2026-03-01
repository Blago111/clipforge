import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const CreateTeamSchema = z.object({
    name: z.string().min(1).max(80),
});

// GET /api/teams — list all teams the current user belongs to
export async function GET() {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const memberships = await prisma.teamMember.findMany({
        where: { userId: session.user.id },
        include: {
            team: {
                include: {
                    _count: { select: { members: true, projects: true } },
                },
            },
        },
        orderBy: { createdAt: "asc" },
    });

    return NextResponse.json({ teams: memberships.map((m: { role: string; team: object }) => ({ ...m.team, role: m.role })) });
}

// POST /api/teams — create a team; creator becomes OWNER
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json().catch(() => null);
    const parsed = CreateTeamSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const team = await prisma.team.create({
        data: {
            name: parsed.data.name,
            members: {
                create: { userId: session.user.id, role: "OWNER" },
            },
        },
        include: { members: true },
    });

    return NextResponse.json({ team }, { status: 201 });
}
