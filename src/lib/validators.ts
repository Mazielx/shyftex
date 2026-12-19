/**
 * Input validators.
 * Validation and sanitization utilities for user input.
 */

import { isPasswordCompliant } from './passwordPolicy';

/**
 * Validate email format.
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * Validate password strength.
 *
 * Delegates to the shared policy in `passwordPolicy.ts` so the client cannot
 * drift from `server/src/utils/passwordPolicy.ts`. This function used to apply a
 * different rule (uppercase + lowercase + digit, no special character), which
 * let the app accept passwords the server would have to reject.
 */
export function isValidPassword(password: string): boolean {
  return isPasswordCompliant(password);
}

/**
 * Sanitize user input to prevent basic XSS.
 * Strips HTML tags and encodes special characters.
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/**
 * Validate GPS coordinates.
 * Latitude: -90 to 90, Longitude: -180 to 180.
 */
export function isValidLocation(lat: number, lng: number): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90) return false;
  if (lng < -180 || lng > 180) return false;
  return true;
}
