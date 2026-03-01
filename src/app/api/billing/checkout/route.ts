import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { PLANS, createCheckoutSession } from "@/lib/stripe";
import { z } from "zod";

const CheckoutSchema = z.object({
    plan: z.enum(["PRO", "TEAM"]),
});

/**
 * POST /api/billing/checkout
 * Creates a Stripe Checkout Session and returns the redirect URL.
 */
export async function POST(req: NextRequest) {
    const session = await auth();
    if (!session?.user?.id || !session.user.email) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = CheckoutSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

    const plan = PLANS[parsed.data.plan];

    const baseUrl = process.env.NEXT_PUBLIC_URL ?? "http://localhost:3000";

    const checkoutUrl = await createCheckoutSession({
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        priceId: plan.priceId!,
        successUrl: `${baseUrl}/settings/billing?success=1`,
        cancelUrl: `${baseUrl}/settings/billing?canceled=1`,
    });

    return NextResponse.json({ url: checkoutUrl });
}
