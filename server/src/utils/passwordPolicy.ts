/**
 * Password — the single registration policy.
 *
 * The client (`src/lib/passwordPolicy.ts`) applies exactly these same rules, but
 * the server is the real boundary: a patched client, a `curl`, or an older build
 * of the app all come through here. If the two copies drift apart, the server's
 * copy wins.
 *
 * This module deliberately imports nothing, so the client-side test runner can
 * exercise it without dragging in the server's ESM graph (whose `.js`
 * import specifiers jest's CommonJS resolver cannot follow).
 */

/** Minimum length, in characters. */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * The accepted special characters. Exported as text so the app's requirement
 * list can show exactly the set the server validates, with no chance of one copy
 * drifting out of date.
 */
export const PASSWORD_SPECIAL_CHARACTERS = '!@#$%^&*()_+-=[]{};\':",./<>?';

const SPECIAL_CHARACTER_SET = new Set(PASSWORD_SPECIAL_CHARACTERS);

export type PasswordPolicyRuleId =
  | 'minLength'
  | 'hasNumber'
  | 'hasSpecialCharacter'
  | 'noWhitespace';

export interface PasswordPolicyViolation {
  rule: PasswordPolicyRuleId;
  /** Spanish message, ready to be returned to the client. */
  message: string;
}

/**
 * Returns every unmet rule, in display order.
 *
 * Returning the full list instead of a single boolean lets us answer with all
 * the problems at once, which is what the app's live checklist shows while the
 * user types.
 */
export function findPasswordPolicyViolations(password: string): PasswordPolicyViolation[] {
  const violations: PasswordPolicyViolation[] = [];

  if (password.length < PASSWORD_MIN_LENGTH) {
    violations.push({
      rule: 'minLength',
      message: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    });
  }

  // `\d` only matches ASCII 0-9; non-Latin digits do not count.
  if (!/\d/.test(password)) {
    violations.push({
      rule: 'hasNumber',
      message: 'La contraseña debe incluir al menos un número.',
    });
  }

  // Iterated by code point so surrogate pairs (emoji) are not split in half.
  if (![...password].some((character) => SPECIAL_CHARACTER_SET.has(character))) {
    violations.push({
      rule: 'hasSpecialCharacter',
      message: `La contraseña debe incluir al menos un carácter especial (${PASSWORD_SPECIAL_CHARACTERS}).`,
    });
  }

  // `\s` covers space, tab, newline and non-breaking space.
  if (/\s/.test(password)) {
    violations.push({
      rule: 'noWhitespace',
      message: 'La contraseña no puede contener espacios.',
    });
  }

  return violations;
}

export function isPasswordPolicyCompliant(password: string): boolean {
  return findPasswordPolicyViolations(password).length === 0;
}