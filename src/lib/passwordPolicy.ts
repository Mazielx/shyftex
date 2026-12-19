/**
 * Password — the shared registration policy.
 *
 * An exact mirror of `server/src/utils/passwordPolicy.ts`. The server remains the
 * real boundary (this only stops the user from typing a password the backend is
 * about to reject), but the two copies have to stay identical: if they diverge,
 * the user types a valid password and the app eats a 400 with no explanation.
 */

/** Minimum length, in characters. */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * The accepted special characters. Exported as text so the requirement list can
 * show exactly the set the server validates, with no chance of one copy drifting
 * out of date.
 */
export const PASSWORD_SPECIAL_CHARACTERS = '!@#$%^&*()_+-=[]{};\':",./<>?';

const SPECIAL_CHARACTER_SET = new Set(PASSWORD_SPECIAL_CHARACTERS);

export type PasswordRequirementId =
  'minLength' | 'hasNumber' | 'hasSpecialCharacter' | 'noWhitespace';

export interface PasswordRequirement {
  id: PasswordRequirementId;
  /** Short label for the live checklist on the registration screen. */
  label: string;
  /** Whether the rule is met. Met rules render a green ✓, the rest a red ✗. */
  satisfied: boolean;
}

/** Display order of the requirement checklist. */
const REQUIREMENT_BUILDERS: ReadonlyArray<{
  id: PasswordRequirementId;
  label: string;
  isSatisfied: (password: string) => boolean;
}> = [
  {
    id: 'minLength',
    label: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
    isSatisfied: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
  {
    id: 'hasNumber',
    label: 'Al menos 1 número',
    isSatisfied: (password) => /\d/.test(password),
  },
  {
    id: 'hasSpecialCharacter',
    label: 'Al menos 1 carácter especial',
    isSatisfied: (password) =>
      [...password].some((character) => SPECIAL_CHARACTER_SET.has(character)),
  },
  {
    id: 'noWhitespace',
    label: 'Sin espacios',
    // `\s` covers space, tab, newline and non-breaking space.
    isSatisfied: (password) => !/\s/.test(password),
  },
];

/**
 * Evaluates the policy against a password and returns one entry per rule.
 *
 * Recomputed on every keystroke so the ✓/✗ reflect what the user has typed so
 * far, rather than a verdict emitted at the end.
 */
export function checkPasswordRequirements(password: string): PasswordRequirement[] {
  return REQUIREMENT_BUILDERS.map(({ id, label, isSatisfied }) => ({
    id,
    label,
    satisfied: isSatisfied(password),
  }));
}

export function isPasswordCompliant(password: string): boolean {
  return checkPasswordRequirements(password).every((requirement) => requirement.satisfied);
}

/** The confirmation field never reaches the backend; this is UI-only. */
export function doPasswordsMatch(password: string, confirmation: string): boolean {
  return password.length > 0 && password === confirmation;
}
