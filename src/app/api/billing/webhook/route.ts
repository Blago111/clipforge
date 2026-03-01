import { NextRequest, NextResponse } from "next/server";
import { stripe, priceIdToPlan } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import Stripe from "stripe";

const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;

/**
 * POST /api/billing/webhook
 * Stripe webhook handler — keeps our DB in sync with subscription state.
 *
 * Events handled:
 *  - checkout.session.completed     → activate subscribed plan
 *  - customer.subscription.updated  → handle plan changes / renewals
 *  - customer.subscription.deleted  → downgrade to FREE
 *  - invoice.payment_failed         → log failed payment
 */
export async function POST(req: NextRequest) {
    const body = await req.text();
    const sig = req.headers.get("stripe-signature") ?? "";

    let event: Stripe.Event;
    try {
        event = stripe.webhooks.constructEvent(body, sig, WEBHOOK_SECRET);
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        console.error("[Webhook] Signature verification failed:", msg);
        return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    try {
        switch (event.type) {
            // ─── New subscription activated ───────────────────────────────────
            case "checkout.session.completed": {
                const session = event.data.object as Stripe.Checkout.Session;
                if (session.mode !== "subscription") break;

                const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
                const priceId = subscription.items.data[0]?.price.id ?? null;
                const planKey = priceIdToPlan(priceId);
                const userId = subscription.metadata.userId;

                if (userId) {
                    const periodEnd = (subscription as unknown as { current_period_end: number }).current_period_end;
                    await prisma.user.update({
                        where: { id: userId },
                        data: {
                            plan: planKey,
                            stripeCustomerId: session.customer as string,
                            stripeSubscriptionId: subscription.id,
                            stripePriceId: priceId,
                            stripeCurrentPeriodEnd: new Date(periodEnd * 1000),
                        },
                    });
                }
                break;
            }

            // ─── Subscription renewed or plan changed ─────────────────────────
            case "customer.subscription.updated": {
                const sub = event.data.object as Stripe.Subscription;
                const priceId = sub.items.data[0]?.price.id ?? null;
                const planKey = priceIdToPlan(priceId);
                const userId = sub.metadata.userId;

                if (userId) {
                    const periodEnd = (sub as unknown as { current_period_end: number }).current_period_end;
                    await prisma.user.update({
                        where: { id: userId },
                        data: {
                            plan: planKey,
                            stripePriceId: priceId,
                            stripeCurrentPeriodEnd: new Date(periodEnd * 1000),
                        },
                    });
                }
                break;
            }

            // ─── Subscription cancelled / expired ─────────────────────────────
            case "customer.subscription.deleted": {
                const sub = event.data.object as Stripe.Subscription;
                const userId = sub.metadata.userId;

                if (userId) {
                    await prisma.user.update({
                        where: { id: userId },
                        data: {
                            plan: "FREE",
                            stripeSubscriptionId: null,
                            stripePriceId: null,
                            stripeCurrentPeriodEnd: null,
                        },
                    });
                }
                break;
            }

            // ─── Failed payment ────────────────────────────────────────────────
            case "invoice.payment_failed": {
                const invoice = event.data.object as Stripe.Invoice;
                console.warn(`[Webhook] Payment failed for customer ${invoice.customer}`);
                // Could send an email notification here via Resend/SendGrid
                break;
            }

            default:
                console.log(`[Webhook] Unhandled event: ${event.type}`);
        }
    } catch (err) {
        console.error("[Webhook] Handler error:", err);
        return NextResponse.json({ error: "Handler failed" }, { status: 500 });
    }

    return NextResponse.json({ received: true });
}
