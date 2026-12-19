/**
 * Server registration schema.
 *
 * The client is no longer the only barrier: these tests drive the real
 * `preHandler` of `POST /api/v1/auth/register` with a sample body and check the
 * 400 status and the Spanish text the user would see.
 */

import {
  validateBody,
  schemas,
  registerMessages,
  PASSWORD_MAX_LENGTH,
} from '../../../server/src/middleware/validation';

interface FieldError {
  field: string;
  message: string;
}

interface CapturedResponse {
  status: number;
  body: { error?: { message?: string; details?: FieldError[] } };
}

/**
 * `fastify` only resolves its types from inside `server/`, and this file lives
 * in `src/`. Rather than fighting tsconfig `paths`, the two structural shapes
 * the middleware actually needs are replicated here.
 */
type ValidatorHandler = (
  request: { body: unknown },
  reply: { status: (code: number) => { send: (payload: unknown) => Promise<void> } }
) => Promise<void>;

/** Correo válido + nombre válido; lo que cambia en cada test es la matría. */
const VALID_BODY = {
  email: 'persona@ejemplo.com',
  password: 'Clave1!x',
  name: 'Persona Prueba',
};

/** Correo válido y nombre válido, con la matría indicada. */
function bodyWithPassword(password: unknown) {
  return { ...VALID_BODY, password };
}

async function runRegisterValidation(
  body: unknown
): Promise<CapturedResponse | null> {
  let captured: CapturedResponse | null = null;

  const handler = validateBody(schemas.register, registerMessages) as unknown as ValidatorHandler;

  await handler({ body }, {
    status(code: number) {
      return {
        async send(payload: unknown) {
          captured = { status: code, body: payload as CapturedResponse['body'] };
        },
      };
    },
  });
  return captured;
}

describe('POST /api/v1/auth/register — valid body', () => {
  it('lets a policy-compliant registration through', async () => {
    expect(await runRegisterValidation({ ...VALID_BODY })).toBeNull();
  });

  it.each(['Clave1!x', 'Futbol2026$', 'aB3$aB3$', 'Lalo$Lala1'])(
    'lets the password %p through',
    async (password) => {
      expect(await runRegisterValidation(bodyWithPassword(password))).toBeNull();
    }
  );

  it('does not require a password confirmation on the server', async () => {
    // The confirmation field is UI-only: it is not part of the HTTP contract.
    expect(await runRegisterValidation({ ...VALID_BODY, confirmPassword: 'Otra1!x' })).toBeNull();
  });
});

describe('POST /api/v1/auth/register — contraseña débil rechazada', () => {
  async function expectRejected(password: unknown, expectedFragment: string) {
    const captured = await runRegisterValidation(bodyWithPassword(password));
    expect(captured).not.toBeNull();
    expect(captured?.status).toBe(400);
    const details = captured?.body.error?.details ?? [];
    expect(
      details.some(
        (detail) => detail.field === 'body.password' && detail.message.includes(expectedFragment)
      )
    ).toBe(true);
    return details;
  }

  it('rejects fewer than 8 characters', async () => {
    await expectRejected('Aa1!aaa', 'al menos 8 caracteres');
  });

  it('rejects a password with no digit', async () => {
    await expectRejected('Clave-Holanda', 'un número');
  });

  it('rejects a password with no special character', async () => {
    // The backend used to accept this: it only demanded 8 characters.
    await expectRejected('Futbol2026', 'carácter especial');
  });

  it('rejects a password containing spaces', async () => {
    await expectRejected('Clave 1!', 'espacios');
  });

  it('rejects an empty password', async () => {
    await expectRejected('', 'obligatoria');
  });

  it('rejects a missing password', async () => {
    const captured = await runRegisterValidation({ email: VALID_BODY.email, name: VALID_BODY.name });
    expect(captured?.status).toBe(400);
    expect(captured?.body.error?.details?.[0].message).toContain('obligatoria');
  });

  it('reports every unmet rule at once, not only the first', async () => {
    const details = await expectRejected('abc', 'al menos 8 caracteres');
    const passwordMessages = details
      .filter((detail) => detail.field === 'body.password')
      .map((detail) => detail.message);
    expect(passwordMessages).toHaveLength(3);
  });

  it('does not duplicate the minimum-length message', async () => {
    // `password` no longer declares `minLength`: `passwordPolicy` reports it once.
    const details = await expectRejected('Aa1!aaa', 'al menos 8 caracteres');
    const lengthMessages = details.filter(
      (detail) => detail.field === 'body.password' && detail.message.includes('al menos 8')
    );
    expect(lengthMessages).toHaveLength(1);
  });

  it('rejects a password over the length cap', async () => {
    await expectRejected(`${'x'.repeat(PASSWORD_MAX_LENGTH - 1)}9!a`, 'no puede superar');
  });
});

describe('POST /api/v1/auth/register — Spanish messages', () => {
  it('answers in Spanish for an empty body', async () => {
    const captured = await runRegisterValidation({});
    expect(captured?.status).toBe(400);
    for (const detail of captured?.body.error?.details ?? []) {
      expect(detail.message).not.toMatch(
        /\b(is required|must be|format is invalid|characters)\b/iu
      );
    }
  });

  it('distinguishes "email missing" from "email malformed"', async () => {
    const missing = await runRegisterValidation({ ...bodyWithPassword('Clave1!x'), email: '' });
    expect(missing?.body.error?.details?.[0].message).toBe('El correo es obligatorio.');

    const malformed = await runRegisterValidation({
      ...bodyWithPassword('Clave1!x'),
      email: 'no-es-un-correo',
    });
    expect(malformed?.body.error?.details?.[0].message).toBe(
      'El correo no tiene un formato válido.'
    );
  });

  it('names the error field and leaks no internal details', async () => {
    const captured = await runRegisterValidation(bodyWithPassword('abc'));
    for (const detail of captured?.body.error?.details ?? []) {
      expect(detail.field).toMatch(/^body\.[a-z]+$/);
      expect(detail.message).not.toMatch(/Error|Exception|undefined|null/);
    }
  });
});