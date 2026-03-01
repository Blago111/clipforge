import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not set");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
    apiVersion: "2026-02-25.clover",
    typescript: true,
});

// ─── Plan definitions ──────────────────────────────────────────────────────
// These map to Stripe Price IDs configured in your dashboard.
// Set them as env vars so they can differ between test/live mode.

export const PLANS = {
    FREE: {
        id: "free",
        name: "Free",
        monthlyProjects: 3,
        maxClipsPerProject: 5,
        maxStorageGB: 1,
        priceId: null, // No Stripe price — free tier
    },
    PRO: {
        id: "pro",
        name: "Pro",
        monthlyProjects: -1, // unlimited
        maxClipsPerProject: -1,
        maxStorageGB: 50,
        priceId: process.env.STRIPE_PRO_PRICE_ID ?? "price_pro_placeholder",
    },
    TEAM: {
        id: "team",
        name: "Team",
        monthlyProjects: -1,
        maxClipsPerProject: -1,
        maxStorageGB: 500,
        priceId: process.env.STRIPE_TEAM_PRICE_ID ?? "price_team_placeholder",
    },
} as const;

export type PlanKey = keyof typeof PLANS;

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Create or retrieve a Stripe customer for a given user.
 * Stores the customer ID back in the Prisma User model.
 */
export async function getOrCreateStripeCustomer(
    userId: string,
    email: string,
    name?: string | null
): Promise<string> {
    const { prisma } = await import("./prisma");

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { stripeCustomerId: true } });
    if (user?.stripeCustomerId) return user.stripeCustomerId;

    const customer = await stripe.customers.create({ email, name: name ?? undefined, metadata: { userId } });

    await prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customer.id } });

    return customer.id;
}

/**
 * Create a Stripe Checkout Session for plan upgrade.
 */
export async function createCheckoutSession({
    userId,
    email,
    name,
    priceId,
    successUrl,
    cancelUrl,
}: {
    userId: string;
    email: string;
    name?: string | null;
    priceId: string;
    successUrl: string;
    cancelUrl: string;
}): Promise<string> {
    const customerId = await getOrCreateStripeCustomer(userId, email, name);

    const session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ["card"],
        mode: "subscription",
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        allow_promotion_codes: true,
        subscription_data: {
            metadata: { userId },
        },
    });

    return session.url!;
}

/**
 * Create a Stripe Customer Portal session (to manage billing/cancel).
 */
export async function createPortalSession(
    userId: string,
    email: string,
    returnUrl: string
): Promise<string> {
    const customerId = await getOrCreateStripeCustomer(userId, email);

    const session = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: returnUrl,
    });

    return session.url;
}

/**
 * Map a Stripe Price ID back to our Plan enum value.
 */
export function priceIdToPlan(priceId: string | null): PlanKey {
    for (const [key, plan] of Object.entries(PLANS)) {
        if (plan.priceId === priceId) return key as PlanKey;
    }
    return "FREE";
}
