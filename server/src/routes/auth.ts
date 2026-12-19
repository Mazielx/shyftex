import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { db } from '../services/database.js';
import { formatResponse, formatError, ConflictError, UnauthorizedError, NotFoundError, ValidationError } from '../utils/errors.js';
import type { JwtPayload } from '../middleware/auth.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody, schemas, registerMessages } from '../middleware/validation.js';
import { findPasswordPolicyViolations } from '../utils/passwordPolicy.js';

/**
 * A real bcrypt cost-12 hash of a value nobody can supply, used purely to burn
 * the same CPU on unknown accounts.
 *
 * Without it, `login` returned in ~310ms for an unregistered email and ~730ms
 * for a registered one — the bcrypt cost factor alone leaked which addresses
 * exist. `bcrypt.compare` against this hash always fails and always takes the
 * same ~400ms, so both branches now look identical from the outside.
 *
 * Not a secret: it is the hash of a fixed public string, and it can never grant
 * access because the result is discarded.
 */
const DUMMY_HASH = '$2b$12$QYd3S5Agx.C1z7wYcGWyX.qmQabyRGgKduQK9FkNfHyO0zlbNdEk2';

export default async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/v1/auth/register', {
    preHandler: [validateBody(schemas.register, registerMessages)],
  }, async (request, reply) => {
    try {
      const { email, password, name } = request.body as {
        email: string;
        password: string;
        name: string;
      };

      // The `preHandler` already rejects this with a 400. Repeated here on
      // purpose: this is the security boundary and should not depend on the
      // schema still declaring `passwordPolicy` three months from now.
      const policyViolations = findPasswordPolicyViolations(password);
      if (policyViolations.length > 0) {
        throw new ValidationError('Contraseña débil', policyViolations.map((violation) => ({
          field: 'body.password',
          message: violation.message,
        })));
      }

      const existing = await db.users.findByEmail(email);
      if (existing) {
        throw new ConflictError('Ya existe una cuenta con este correo.');
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await db.users.create({
        id: uuid(),
        email,
        passwordHash,
        name,
      });

      const tokenPayload: JwtPayload = { id: user.id, email: user.email, name: user.name };
      const token = app.jwt.sign(tokenPayload, { expiresIn: '24h' });
      const refreshToken = app.jwt.sign(tokenPayload, { expiresIn: '7d' });

      return reply.status(201).send(formatResponse({
        user: { id: user.id, email: user.email, name: user.name },
        token,
        refreshToken,
      }));
    } catch (error) {
      if (error instanceof ConflictError) {
        return reply.status(409).send(formatError(error));
      }
      if (error instanceof ValidationError) {
        return reply.status(400).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });

  app.post('/api/v1/auth/login', {
    preHandler: [validateBody(schemas.login)],
  }, async (request, reply) => {
    try {
      const { email, password } = request.body as { email: string; password: string };

      const user = await db.users.findByEmail(email);

      // Always run bcrypt, even when the account does not exist, so response
      // time cannot be used to enumerate registered emails.
      const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !valid) {
        throw new UnauthorizedError('Correo o contraseña incorrectos.');
      }

      const tokenPayload: JwtPayload = { id: user.id, email: user.email, name: user.name };
      const token = app.jwt.sign(tokenPayload, { expiresIn: '24h' });
      const refreshToken = app.jwt.sign(tokenPayload, { expiresIn: '7d' });

      return reply.send(formatResponse({
        user: { id: user.id, email: user.email, name: user.name },
        token,
        refreshToken,
      }));
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return reply.status(401).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });

  app.post('/api/v1/auth/refresh', {
    preHandler: [authenticate],
  }, async (request, reply) => {
    try {
      const user = await db.users.findById(request.userId);
      if (!user) {
        throw new NotFoundError('User', request.userId);
      }

      const tokenPayload: JwtPayload = { id: user.id, email: user.email, name: user.name };
      const token = app.jwt.sign(tokenPayload, { expiresIn: '24h' });
      const refreshToken = app.jwt.sign(tokenPayload, { expiresIn: '7d' });

      return reply.send(formatResponse({ token, refreshToken }));
    } catch (error) {
      if (error instanceof NotFoundError) {
        return reply.status(404).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });

  app.get('/api/v1/auth/me', {
    preHandler: [authenticate],
  }, async (request, reply) => {
    try {
      const user = await db.users.findById(request.userId);
      if (!user) {
        throw new NotFoundError('User', request.userId);
      }

      return reply.send(formatResponse({
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      }));
    } catch (error) {
      if (error instanceof NotFoundError) {
        return reply.status(404).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });
}
