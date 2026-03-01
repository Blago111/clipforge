import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const InviteSchema = z.object({
    email: z.string().email(),
    role: z.enum(["EDITOR", "VIEWER"]).default("EDITOR"),
});

async function isOwnerOrEditor(teamId: string, userId: string) {
    const m = await prisma.teamMember.findFirst({
        where: { teamId, userId, role: { in: ["OWNER", "EDITOR"] } },
    });
    return !!m;
}

// GET /api/teams/[teamId] — team details + members + pending invites
export async function GET(req: NextRequest, { params }: { params: { teamId: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const membership = await prisma.teamMember.findFirst({
        where: { teamId: params.teamId, userId: session.user.id },
    });
    if (!membership) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const team = await prisma.team.findUnique({
        where: { id: params.teamId },
        include: {
            members: { include: { user: { select: { id: true, name: true, email: true, image: true } } } },
            invites: { where: { status: "PENDING" }, select: { id: true, email: true, role: true, expiresAt: true } },
        },
    });

    return NextResponse.json({ team, myRole: membership.role });
}

// POST /api/teams/[teamId]/invite — send an email invite (creates TeamInvite record)
export async function POST(req: NextRequest, { params }: { params: { teamId: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!(await isOwnerOrEditor(params.teamId, session.user.id))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const parsed = InviteSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invite = await prisma.teamInvite.create({
        data: {
            teamId: params.teamId,
            email: parsed.data.email,
            role: parsed.data.role,
            expiresAt,
        },
    });

    // TODO: send invite email via Resend/SendGrid with link:
    // `${process.env.NEXT_PUBLIC_URL}/teams/join?token=${invite.token}`
    console.log(`[Teams] Invite token for ${invite.email}: ${invite.token}`);

    return NextResponse.json({ invite }, { status: 201 });
}

// DELETE /api/teams/[teamId]?memberId=xxx — remove a member or cancel invite
export async function DELETE(req: NextRequest, { params }: { params: { teamId: string } }) {
    const session = await auth();
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!(await isOwnerOrEditor(params.teamId, session.user.id))) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const memberId = searchParams.get("memberId");
    const inviteId = searchParams.get("inviteId");

    if (memberId) {
        await prisma.teamMember.deleteMany({ where: { teamId: params.teamId, userId: memberId } });
    } else if (inviteId) {
        await prisma.teamInvite.deleteMany({ where: { id: inviteId, teamId: params.teamId } });
    } else {
        return NextResponse.json({ error: "Provide memberId or inviteId" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
}
