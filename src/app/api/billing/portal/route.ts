import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createPortalSession } from "@/lib/stripe";

/**
 * POST /api/billing/portal
 * Creates a Stripe Customer Portal session for managing subscription/cancellation.
 */
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const baseUrl = process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000";

    const portalUrl = await createPortalSession(
        session.user.id,
        session.user.email,
        `${baseUrl}/settings/billing`
    );

    return NextResponse.json({ url: portalUrl });
}
