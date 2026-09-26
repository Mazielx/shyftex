import type { FastifyInstance } from 'fastify';
import {
  getSubscriptionInfo,
  createCheckoutSession,
  createPortalSession,
  handleWebhook,
  constructVerifiedWebhookEvent,
} from '../services/subscription.js';
import {
  formatResponse,
  formatError,
  AppError,
  UnauthorizedError,
  ValidationError,
} from '../utils/errors.js';
import { authenticate } from '../middleware/auth.js';

export default async function subscriptionRoutes(app: FastifyInstance): Promise<void> {
  // Get current subscription info
  app.get('/api/v1/subscription', {
    preHandler: [authenticate],
  }, async (request, reply) => {
    try {
      const info = await getSubscriptionInfo(request.userId);
      return reply.send(formatResponse(info));
    } catch (error) {
      return reply.status(500).send(formatError(error));
    }
  });

  // Create Stripe checkout session
  app.post('/api/v1/subscription/checkout', {
    preHandler: [authenticate],
  }, async (request, reply) => {
    try {
      const result = await createCheckoutSession(request.userId, request.user.email);
      return reply.send(formatResponse(result));
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return reply.status(401).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });

  // Create Stripe billing portal session
  app.post('/api/v1/subscription/portal', {
    preHandler: [authenticate],
  }, async (request, reply) => {
    try {
      const result = await createPortalSession(request.userId);
      return reply.send(formatResponse(result));
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return reply.status(401).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });

  /**
   * Stripe webhook endpoint.
   *
   * The signature covers the exact request bytes, so the payload must stay
   * raw until it is verified. This route therefore lives in its own encapsulated
   * scope with a JSON parser that keeps the original buffer on
   * `request.rawBody`. Fastify copies the parent parsers into a child context
   * and only lets a child replace the built-in `application/json` parser, so
   * every other route keeps the default behaviour.
   *
   * There is no unauthenticated "accept anything" path: without
   * STRIPE_WEBHOOK_SECRET — or without a valid signature — the delivery is
   * rejected with 400 and never reaches `handleWebhook`, which would otherwise
   * mint a PRO subscription from a forged payload.
   */
  await app.register(async (webhookScope) => {
    webhookScope.removeContentTypeParser('application/json');
    webhookScope.addContentTypeParser(
      'application/json',
      { parseAs: 'buffer' },
      (request, body, done) => {
        const rawBody = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
        request.rawBody = rawBody;

        if (rawBody.length === 0) {
          // Stripe always sends a payload; an empty one fails verification.
          done(null, undefined);
          return;
        }

        try {
          done(null, JSON.parse(rawBody.toString('utf8')) as unknown);
        } catch {
          done(new ValidationError('Invalid JSON payload'), undefined);
        }
      },
    );

    webhookScope.post('/api/v1/subscription/webhook', async (request, reply) => {
      try {
        const signature = request.headers['stripe-signature'];
        const event = constructVerifiedWebhookEvent(
          request.rawBody,
          typeof signature === 'string' ? signature : undefined,
        );

        await handleWebhook(event);
        return reply.send({ received: true });
      } catch (error) {
        if (error instanceof AppError) {
          // Verification failures are client errors and safe to report as-is:
          // the messages never contain the expected HMAC or the raw signature.
          app.log.warn('Stripe webhook rejected: %s', error.code);
          return reply.status(error.statusCode).send(formatError(error));
        }
        app.log.error('Stripe webhook error: %s', String(error));
        return reply.status(400).send(formatError(new ValidationError('Webhook processing failed')));
      }
    });
  });
}
