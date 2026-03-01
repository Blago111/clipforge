import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/teams/join?token=xxx
 * Accept a team invite via one-time token.
 */
export async function GET(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id) {
        // Redirect to sign-in, preserving invite URL
        const callbackUrl = encodeURIComponent(req.url);
        return NextResponse.redirect(`/api/auth/signin?callbackUrl=${callbackUrl}`);
    }

    const token = new URL(req.url).searchParams.get("token");
    if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });

    const invite = await prisma.teamInvite.findUnique({ where: { token } });
    if (!invite || invite.status !== "PENDING" || invite.expiresAt < new Date()) {
        return NextResponse.json({ error: "Invite is invalid or expired" }, { status: 410 });
    }

    // Add user to team
    await prisma.$transaction([
        prisma.teamMember.upsert({
            where: { teamId_userId: { teamId: invite.teamId, userId: session.user.id! } },
            create: { teamId: invite.teamId, userId: session.user.id!, role: invite.role },
            update: { role: invite.role },
        }),
        prisma.teamInvite.update({
            where: { token },
            data: { status: "ACCEPTED" },
        }),
    ]);

    return NextResponse.redirect(`${process.env.NEXT_PUBLIC_URL ?? ""}/dashboard?joined=team`);
}
