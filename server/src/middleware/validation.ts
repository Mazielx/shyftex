import type { FastifyRequest, FastifyReply } from 'fastify';
import { ValidationError, formatError } from '../utils/errors.js';
import { findPasswordPolicyViolations } from '../utils/passwordPolicy.js';

/**
 * The reasons a field can be rejected.
 *
 * Registration answers in Spanish because its errors are shown verbatim on the
 * sign-up screen; every other schema keeps the generic English message.
 */
type ValidationReason =
  | 'required'
  | 'string'
  | 'number'
  | 'boolean'
  | 'array'
  | 'minLength'
  | 'maxLength'
  | 'min'
  | 'max'
  | 'enum'
  | 'pattern';

/** Validation messages keyed by field and by reason. */
type MessageOverrides = Record<string, Partial<Record<ValidationReason, string>>>;

type ValidationSchema = Record<string, unknown>;

export function validateBody(schema: ValidationSchema, messages?: MessageOverrides) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const errors = validateObject(request.body, schema, 'body', messages);
    if (errors.length > 0) {
      const response = formatError(new ValidationError('Invalid request body', errors));
      await reply.status(400).send(response);
    }
  };
}

export function validateQuery(schema: ValidationSchema) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const errors = validateObject(request.query, schema, 'query');
    if (errors.length > 0) {
      const response = formatError(new ValidationError('Invalid query parameters', errors));
      await reply.status(400).send(response);
    }
  };
}

interface FieldError {
  field: string;
  message: string;
}

/** RFC 5321 §4.5.3.1.3 — the longest an email address can ever be. */
const MAX_EMAIL_LENGTH = 254;

/**
 * bcrypt only ever compares the first 72 bytes of a password and silently drops
 * the rest, so a higher cap would only create the illusion that more characters
 * mean more security. Capped at 72 characters.
 */
const MAX_PASSWORD_LENGTH = 72;

function validateObject(
  data: unknown,
  schema: ValidationSchema,
  prefix: string,
  overrides?: MessageOverrides
): FieldError[] {
  const errors: FieldError[] = [];

  // A missing, null, or non-object payload used to reach `data[key]` and throw
  // a TypeError, which the global handler turned into a 500. Report it as the
  // validation failure it is.
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return [{ field: prefix, message: `${prefix} must be a JSON object` }];
  }

  const record = data as Record<string, unknown>;

  for (const [key, rules] of Object.entries(schema)) {
    const value = record[key];
    const fieldPath = `${prefix}.${key}`;
    const fieldRules = rules as FieldRules;
    // The reason selects which override applies, so that "email is missing" and
    // "email is malformed" can say different things in Spanish.
    const message = (reason: ValidationReason, generic: string): string =>
      overrides?.[key]?.[reason] ?? generic;

    if (fieldRules.required && (value === undefined || value === null || value === '')) {
      errors.push({ field: fieldPath, message: message('required', `${key} is required`) });
      continue;
    }

    if (value === undefined || value === null) continue;

    if (fieldRules.type === 'string' && typeof value !== 'string') {
      errors.push({ field: fieldPath, message: message('string', `${key} must be a string`) });
      continue;
    }

    if (fieldRules.type === 'number' && typeof value !== 'number') {
      errors.push({ field: fieldPath, message: message('number', `${key} must be a number`) });
      continue;
    }

    if (fieldRules.type === 'boolean' && typeof value !== 'boolean') {
      errors.push({ field: fieldPath, message: message('boolean', `${key} must be a boolean`) });
      continue;
    }

    if (fieldRules.type === 'array' && !Array.isArray(value)) {
      errors.push({ field: fieldPath, message: message('array', `${key} must be an array`) });
      continue;
    }

    if (fieldRules.minLength !== undefined && typeof value === 'string' && value.length < fieldRules.minLength) {
      errors.push({ field: fieldPath, message: message('minLength', `${key} must be at least ${fieldRules.minLength} characters`) });
    }

    if (fieldRules.maxLength !== undefined && typeof value === 'string' && value.length > fieldRules.maxLength) {
      errors.push({ field: fieldPath, message: message('maxLength', `${key} must be at most ${fieldRules.maxLength} characters`) });
    }

    if (fieldRules.min !== undefined && typeof value === 'number' && value < fieldRules.min) {
      errors.push({ field: fieldPath, message: message('min', `${key} must be at least ${fieldRules.min}`) });
    }

    if (fieldRules.max !== undefined && typeof value === 'number' && value > fieldRules.max) {
      errors.push({ field: fieldPath, message: message('max', `${key} must be at most ${fieldRules.max}`) });
    }

    if (fieldRules.enum !== undefined && typeof value === 'string' && !fieldRules.enum.includes(value)) {
      errors.push({ field: fieldPath, message: message('enum', `${key} must be one of: ${fieldRules.enum.join(', ')}`) });
    }

    if (fieldRules.pattern !== undefined && typeof value === 'string' && !fieldRules.pattern.test(value)) {
      errors.push({ field: fieldPath, message: message('pattern', `${key} format is invalid`) });
    }

    // Checked last for the field: the password policy reports every unmet rule
    // at once, in Spanish, and it owns the minimum length (which is why
    // `register` no longer declares `minLength` on `password`).
    if (fieldRules.passwordPolicy && typeof value === 'string') {
      for (const violation of findPasswordPolicyViolations(value)) {
        errors.push({ field: fieldPath, message: violation.message });
      }
    }
  }

  return errors;
}

interface FieldRules {
  required?: boolean;
  type?: 'string' | 'number' | 'boolean' | 'array' | 'object';
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  enum?: string[];
  pattern?: RegExp;
  /** Aplica `findPasswordPolicyViolations` (mínimo 8, un número, un especial, sin espacios). */
  passwordPolicy?: boolean;
}

export const schemas = {
  register: {
    email: {
      required: true,
      type: 'string' as const,
      maxLength: MAX_EMAIL_LENGTH,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    // No `minLength` here: `passwordPolicy` owns the minimum length, so a short
    // password reports its reason exactly once, and in Spanish.
    password: { required: true, type: 'string' as const, passwordPolicy: true, maxLength: MAX_PASSWORD_LENGTH },
    name: { required: true, type: 'string' as const, minLength: 1, maxLength: 100 },
  },
  login: {
    email: { required: true, type: 'string' as const, maxLength: MAX_EMAIL_LENGTH },
    password: { required: true, type: 'string' as const },
  },
  createList: {
    title: { required: true, type: 'string' as const, minLength: 1, maxLength: 200 },
    rawInput: { required: true, type: 'string' as const, minLength: 1, maxLength: 10000 },
  },
  updateList: {
    title: { type: 'string' as const, minLength: 1, maxLength: 200 },
    status: { type: 'string' as const, enum: ['DRAFT', 'PARSED', 'REVIEWED', 'OPTIMIZED', 'IN_PROGRESS', 'COMPLETED'] },
  },
  createListItem: {
    rawInput: { required: true, type: 'string' as const, minLength: 1, maxLength: 500 },
    normalizedName: { type: 'string' as const, maxLength: 200 },
    quantity: { type: 'number' as const, min: 0.001, max: 100000 },
    unit: { type: 'string' as const, minLength: 1, maxLength: 40 },
    brand: { type: 'string' as const, maxLength: 100 },
    notes: { type: 'string' as const, maxLength: 500 },
    priority: { type: 'string' as const, enum: ['REQUIRED', 'PREFERRED', 'OPTIONAL'] },
    isRequired: { type: 'boolean' as const },
  },
  updateListItem: {
    rawInput: { type: 'string' as const, minLength: 1, maxLength: 500 },
    normalizedName: { type: 'string' as const, maxLength: 200 },
    quantity: { type: 'number' as const, min: 0.001, max: 100000 },
    unit: { type: 'string' as const, minLength: 1, maxLength: 40 },
    brand: { type: 'string' as const, maxLength: 100 },
    notes: { type: 'string' as const, maxLength: 500 },
    allowsSubstitution: { type: 'boolean' as const },
    priority: { type: 'string' as const, enum: ['REQUIRED', 'PREFERRED', 'OPTIONAL'] },
    isRequired: { type: 'boolean' as const },
  },
  optimize: {
    listId: { required: true, type: 'string' as const },
    mode: { required: true, type: 'string' as const, enum: ['MAXIMUM_SAVINGS', 'BALANCED', 'MAXIMUM_CONVENIENCE'] },
  },
  createMission: {
    planId: { required: true, type: 'string' as const },
    listId: { required: true, type: 'string' as const },
  },
  updateMissionItem: {
    status: { type: 'string' as const, enum: ['PENDING', 'FOUND', 'NOT_FOUND', 'SUBSTITUTED', 'SKIPPED'] },
    actualPriceCents: { type: 'number' as const, min: 0 },
    substitutionProductId: { type: 'string' as const },
    notes: { type: 'string' as const, maxLength: 500 },
  },
  createVehicle: {
    name: { required: true, type: 'string' as const, minLength: 1, maxLength: 100 },
    make: { type: 'string' as const, maxLength: 100 },
    model: { type: 'string' as const, maxLength: 100 },
    year: { type: 'number' as const, min: 1900, max: 2100 },
    fuelType: { required: true, type: 'string' as const, enum: ['GASOLINE', 'DIESEL', 'ELECTRIC', 'HYBRID', 'LPG'] },
    customEfficiencyKmPerLiter: { type: 'number' as const, min: 0, max: 100 },
  },
  updateVehicle: {
    name: { type: 'string' as const, minLength: 1, maxLength: 100 },
    make: { type: 'string' as const, maxLength: 100 },
    model: { type: 'string' as const, maxLength: 100 },
    year: { type: 'number' as const, min: 1900, max: 2100 },
    fuelType: { type: 'string' as const, enum: ['GASOLINE', 'DIESEL', 'ELECTRIC', 'HYBRID', 'LPG'] },
    customEfficiencyKmPerLiter: { type: 'number' as const, min: 0, max: 100 },
    isDefault: { type: 'boolean' as const },
  },
  updatePreferences: {
    defaultOptimizationMode: { type: 'string' as const, enum: ['MAXIMUM_SAVINGS', 'BALANCED', 'MAXIMUM_CONVENIENCE'] },
    maxBudgetCents: { type: 'number' as const, min: 0 },
    maxTravelDistanceKm: { type: 'number' as const, min: 0 },
    maxTravelTimeMinutes: { type: 'number' as const, min: 0 },
    preferredStoreIds: { type: 'array' as const },
    excludedStoreIds: { type: 'array' as const },
    preferredBrands: { type: 'array' as const },
    dietaryRestrictions: { type: 'array' as const },
    currency: { type: 'string' as const, enum: ['MXN', 'USD', 'EUR'] },
    language: { type: 'string' as const, enum: ['es', 'en'] },
    homeCountry: { type: 'string' as const, maxLength: 100 },
    homeCity: { type: 'string' as const, maxLength: 150 },
    homeLatitude: { type: 'number' as const, min: -90, max: 90 },
    homeLongitude: { type: 'number' as const, min: -180, max: 180 },
    transportMode: { type: 'string' as const, enum: ['UNSET', 'CAR', 'PUBLIC', 'TAXI', 'WALK', 'BIKE', 'OTHER'] },
    onboardingCompleted: { type: 'boolean' as const },
  },
} as const;

/**
 * Spanish messages for the registration schema.
 *
 * Passed to `validateBody(schemas.register, registerMessages)`. The app shows
 * these strings to the user verbatim, so they must not be left in English.
 */
export const registerMessages: MessageOverrides = {
  email: {
    required: 'El correo es obligatorio.',
    maxLength: `El correo no puede superar ${MAX_EMAIL_LENGTH} caracteres.`,
    pattern: 'El correo no tiene un formato válido.',
  },
  password: {
    required: 'La contraseña es obligatoria.',
    maxLength: `La contraseña no puede superar ${MAX_PASSWORD_LENGTH} caracteres.`,
  },
  name: {
    required: 'El nombre es obligatorio.',
    maxLength: 'El nombre no puede superar 100 caracteres.',
  },
};

/** Longest accepted password length, in characters. */
export const PASSWORD_MAX_LENGTH = MAX_PASSWORD_LENGTH;
