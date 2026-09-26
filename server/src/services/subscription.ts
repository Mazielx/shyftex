/**
 * Subscription service — handles Stripe integration and usage limits.
 * Free tier: 5 optimizations/month, 1 vehicle max
 * Pro tier: unlimited
 */
import Stripe from 'stripe';
import { db } from './database.js';
import { ForbiddenError, WebhookVerificationError } from '../utils/errors.js';

const APP_URL = process.env['APP_URL'] ?? 'http://localhost:4000';

const FREE_TIER_LIMITS = {
  optimizationsPerMonth: 5,
  maxVehicles: 1,
} as const;

let stripeClient: Stripe | null = null;

function getStripe(): Stripe {
  if (!stripeClient) {
    // Read live so the webhook guard and the client can never disagree about
    // whether Stripe is configured.
    const secretKey = process.env['STRIPE_SECRET_KEY'];
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY is required for subscription features');
    }
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

/**
 * The webhook signing secret, or null when Stripe has not been wired up yet.
 *
 * Read on every call (not at module load) so the deployment environment is the
 * single source of truth, and so tests can flip it without re-importing.
 */
export function getStripeWebhookSecret(): string | null {
  const secret = process.env['STRIPE_WEBHOOK_SECRET']?.trim();
  return secret ? secret : null;
}

/**
 * Verify a Stripe webhook delivery and return the event it carries.
 *
 * `rawBody` MUST be the untouched request bytes: the signature covers the exact
 * payload, so re-serialising the parsed JSON would invalidate it.
 *
 * Every failure path throws {@link WebhookVerificationError} — there is no
 * "unverified but proceed" branch, because `handleWebhook` grants the PRO plan
 * and an unlimited quota. Until STRIPE_WEBHOOK_SECRET exists in the
 * environment this endpoint therefore rejects every delivery, which is the
 * correct fail-closed behaviour.
 */
export function constructVerifiedWebhookEvent(
  rawBody: Buffer | undefined,
  signature: string | undefined,
): Stripe.Event {
  const secret = getStripeWebhookSecret();
  if (!secret || !process.env['STRIPE_SECRET_KEY']) {
    // Either half missing means webhooks are not wired up. Reported as a
    // configuration gap, never as a signature failure.
    throw new WebhookVerificationError(
      'WEBHOOK_NOT_CONFIGURED',
      'Stripe webhooks are not configured on this server',
    );
  }

  if (!signature) {
    throw new WebhookVerificationError(
      'MISSING_SIGNATURE',
      'Missing stripe-signature header',
    );
  }

  if (!rawBody || rawBody.length === 0) {
    throw new WebhookVerificationError('EMPTY_PAYLOAD', 'Webhook payload is empty');
  }

  const stripe = getStripe();

  try {
    return stripe.webhooks.constructEvent(rawBody, signature, secret);
  } catch {
    // Deliberately opaque: the underlying Stripe error can describe the
    // expected signature, which must never reach an unverified caller.
    throw new WebhookVerificationError('INVALID_SIGNATURE', 'Webhook signature verification failed');
  }
}

export interface SubscriptionInfo {
  plan: string;
  status: string;
  optimizationsUsed: number;
  optimizationsLimit: number;
  currentPeriodEnd: Date | null;
}

export async function getSubscriptionInfo(userId: string): Promise<SubscriptionInfo> {
  let sub = await db.subscriptions.findByUser(userId);
  if (!sub) {
    sub = await db.subscriptions.upsert(userId, {
      plan: 'FREE',
      status: 'ACTIVE',
      optimizationsUsed: 0,
      optimizationsLimit: FREE_TIER_LIMITS.optimizationsPerMonth,
    });
  }
  return {
    plan: sub.plan,
    status: sub.status,
    optimizationsUsed: sub.optimizationsUsed,
    optimizationsLimit: sub.optimizationsLimit,
    currentPeriodEnd: sub.currentPeriodEnd,
  };
}

export async function checkOptimizationQuota(userId: string): Promise<void> {
  const sub = await getSubscriptionInfo(userId);
  if (sub.plan === 'PRO' && sub.status === 'ACTIVE') return;
  if (sub.optimizationsUsed >= sub.optimizationsLimit) {
    throw new ForbiddenError(
      `You've used ${sub.optimizationsUsed}/${sub.optimizationsLimit} free optimizations this month. Upgrade to Pro for unlimited.`
    );
  }
}

export async function recordOptimizationUsage(userId: string): Promise<void> {
  const sub = await db.subscriptions.findByUser(userId);
  if (!sub) {
    await db.subscriptions.upsert(userId, {
      plan: 'FREE',
      status: 'ACTIVE',
      optimizationsUsed: 1,
      optimizationsLimit: FREE_TIER_LIMITS.optimizationsPerMonth,
    });
  } else if (sub.plan === 'FREE') {
    await db.subscriptions.incrementOptimizations(userId);
  }
}

export async function checkVehicleQuota(userId: string, currentCount: number): Promise<void> {
  const sub = await getSubscriptionInfo(userId);
  if (sub.plan === 'PRO' && sub.status === 'ACTIVE') return;
  if (currentCount >= FREE_TIER_LIMITS.maxVehicles) {
    throw new ForbiddenError(
      `Free tier allows ${FREE_TIER_LIMITS.maxVehicles} vehicle(s). Upgrade to Pro for unlimited.`
    );
  }
}

// ─── Stripe Checkout ───

export async function createCheckoutSession(userId: string, userEmail: string): Promise<{ url: string }> {
  const stripe = getStripe();

  // Find or create Stripe customer
  let sub = await db.subscriptions.findByUser(userId);
  let customerId = sub?.stripeCustomerId ?? undefined;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: userEmail,
      metadata: { userId },
    });
    customerId = customer.id;
    await db.subscriptions.upsert(userId, { stripeCustomerId: customerId });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: 'mxn',
          product_data: {
            name: 'ShyftEx Pro',
            description: 'Unlimited optimizations, vehicles, and priority support',
          },
          recurring: { interval: 'month' },
          unit_amount: 14900, // $149.00 MXN
        },
        quantity: 1,
      },
    ],
    success_url: `${APP_URL}/settings?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${APP_URL}/settings`,
    metadata: { userId },
  });

  if (!session.url) {
    throw new Error('Failed to create checkout session');
  }

  return { url: session.url };
}

export async function createPortalSession(userId: string): Promise<{ url: string }> {
  const stripe = getStripe();
  const sub = await db.subscriptions.findByUser(userId);

  if (!sub?.stripeCustomerId) {
    throw new ForbiddenError('No subscription found');
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: `${APP_URL}/settings`,
  });

  if (!session.url) {
    throw new Error('Failed to create portal session');
  }

  return { url: session.url };
}

// ─── Stripe Webhook ───

/**
 * Apply a Stripe event to the subscription records.
 *
 * SECURITY: this grants the PRO plan and an unlimited quota, so it must only
 * ever receive an event produced by {@link constructVerifiedWebhookEvent}.
 * Never pass a request body straight from an unverified HTTP caller.
 */
export async function handleWebhook(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.['userId'];
      if (!userId) return;

      const subscriptionId = session.subscription as string;
      await db.subscriptions.upsert(userId, {
        stripeCustomerId: session.customer as string,
        stripeSubscriptionId: subscriptionId,
        plan: 'PRO',
        status: 'ACTIVE',
        optimizationsLimit: 999999,
      });
      break;
    }

    case 'invoice.payment_succeeded': {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = (invoice as unknown as Record<string, unknown>)['subscription'] as string | undefined;
      if (!subId) return;

      const sub = await findSubscriptionByStripeId(subId);
      if (!sub) return;

      await db.subscriptions.upsert(sub.userId, {
        status: 'ACTIVE',
        optimizationsUsed: 0, // Reset monthly count
      });
      break;
    }

    case 'invoice.payment_failed': {
      const invoice = event.data.object as Stripe.Invoice;
      const subId = (invoice as unknown as Record<string, unknown>)['subscription'] as string | undefined;
      if (!subId) return;

      const sub = await findSubscriptionByStripeId(subId);
      if (!sub) return;

      await db.subscriptions.upsert(sub.userId, {
        status: 'PAST_DUE',
      });
      break;
    }

    case 'customer.subscription.deleted': {
      const subscription = event.data.object as Stripe.Subscription;
      const sub = await findSubscriptionByStripeId(subscription.id);
      if (!sub) return;

      await db.subscriptions.upsert(sub.userId, {
        plan: 'FREE',
        status: 'CANCELLED',
        stripeSubscriptionId: undefined,
        optimizationsLimit: FREE_TIER_LIMITS.optimizationsPerMonth,
      });
      break;
    }
  }
}

async function findSubscriptionByStripeId(
  stripeSubscriptionId: string
): Promise<{ userId: string } | null> {
  const { prisma } = await import('../lib/prisma.js');
  const sub = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId },
    select: { userId: true },
  });
  return sub;
}
