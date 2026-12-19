import type { FastifyInstance } from 'fastify';
import { db } from '../services/database.js';
import { formatError, NotFoundError, ValidationError, AppError } from '../utils/errors.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody, schemas } from '../middleware/validation.js';

export default async function optimizeRoutes(app: FastifyInstance): Promise<void> {
  app.post('/api/v1/optimize', {
    preHandler: [authenticate, validateBody(schemas.optimize)],
  }, async (request, reply) => {
    try {
      const body = request.body as {
        listId: string;
        mode: string;
        userLocation?: { latitude: number; longitude: number };
        constraints?: {
          maxBudget?: number | null;
          maxTimeMinutes?: number | null;
          maxDistanceKm?: number | null;
          maxStores?: number;
          allowedStoreIds?: string[];
          excludedStoreIds?: string[];
        };
      };

      const { listId } = body;

      const list = await db.lists.findById(listId);
      if (!list) {
        throw new NotFoundError('ShoppingList', listId);
      }

      if (list.userId !== request.userId) {
        return reply.status(403).send(formatError({
          name: 'Error',
          code: 'FORBIDDEN',
          message: 'You do not have access to this list',
          statusCode: 403,
        }));
      }

      throw new AppError(
        'DATA_UNAVAILABLE',
        'No se puede generar un plan real: aún no hay integración verificada con tiendas para consultar precios, disponibilidad ni rutas. La lista no fue modificada ni se consumió uso. Integra una fuente verificada de tiendas y precios para habilitar esta función.',
        503,
      );
    } catch (error) {
      if (error instanceof NotFoundError) {
        return reply.status(404).send(formatError(error));
      }
      if (error instanceof ValidationError) {
        return reply.status(400).send(formatError(error));
      }
      if (error instanceof AppError) {
        return reply.status(error.statusCode).send(formatError(error));
      }
      return reply.status(500).send(formatError(error));
    }
  });
}
