/**
 * Registration password policy.
 *
 * Both copies of the policy are exercised at once:
 *   - `src/lib/passwordPolicy.ts`            (what the user sees while typing)
 *   - `server/src/utils/passwordPolicy.ts`   (the real boundary)
 *
 * If they drift apart, the user types a password the app accepts and the backend
 * rejects with a 400. These tests are what stops that from happening again.
 */

import {
  checkPasswordRequirements,
  doPasswordsMatch,
  isPasswordCompliant,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_CHARACTERS,
} from '../../lib/passwordPolicy';
import { isValidEmail } from '../../lib/validators';
import {
  findPasswordPolicyViolations,
  isPasswordPolicyCompliant,
  PASSWORD_MIN_LENGTH as SERVER_MIN_LENGTH,
  PASSWORD_SPECIAL_CHARACTERS as SERVER_SPECIAL_CHARACTERS,
} from '../../../server/src/utils/passwordPolicy';

/** Marcadores válidos: 8+ chars, un número, un especial, sin espacios. */
const VALID_PASSWORDS = [
  'Clave1!x',
  'Futbol2026$',
  'aB3$aB3$',
  'Lalo$Lala1',
  `${'x'.repeat(40)}9!`,
];

describe('valid password', () => {
  it.each(VALID_PASSWORDS)('accepts %p', (password) => {
    expect(isPasswordCompliant(password)).toBe(true);
    expect(isPasswordPolicyCompliant(password)).toBe(true);
    expect(findPasswordPolicyViolations(password)).toEqual([]);
  });

  it('accepts exactly the minimum length when every other rule is met', () => {
    const eightChars = 'Aa1!aaaa';
    expect(eightChars).toHaveLength(PASSWORD_MIN_LENGTH);
    expect(isPasswordCompliant(eightChars)).toBe(true);
  });
});

describe('invalid password — rule by rule', () => {
  function unmetRules(password: string): string[] {
    return findPasswordPolicyViolations(password)
      .map((violation) => violation.rule)
      .sort();
  }

  function unmetRequirements(password: string): string[] {
    return checkPasswordRequirements(password)
      .filter((requirement) => !requirement.satisfied)
      .map((requirement) => requirement.id)
      .sort();
  }

  it('rejects fewer than 8 characters', () => {
    const tooShort = 'Aa1!aaa'; // 7 caracteres
    expect(tooShort.length).toBeLessThan(PASSWORD_MIN_LENGTH);
    expect(unmetRules(tooShort)).toEqual(['minLength']);
    expect(unmetRequirements(tooShort)).toEqual(['minLength']);
  });

  it('rejects a password with no digit', () => {
    const noNumber = 'Clave-Holanda';
    expect(unmetRules(noNumber)).toEqual(['hasNumber']);
    expect(unmetRequirements(noNumber)).toEqual(['hasNumber']);
  });

  it('rejects a password with no special character', () => {
    // Meets the 8 characters and has a digit: only the special character fails.
    const noSpecial = 'Futbol2026';
    expect(noSpecial).toHaveLength(10);
    expect(unmetRules(noSpecial)).toEqual(['hasSpecialCharacter']);
    expect(unmetRequirements(noSpecial)).toEqual(['hasSpecialCharacter']);
  });

  it('rejects an empty password on every rule at once', () => {
    expect(unmetRules('')).toEqual(['hasNumber', 'hasSpecialCharacter', 'minLength']);
  });

  it('reports every unmet rule, not only the first', () => {
    const allBad = 'abc'; // corta, sin número, sin especial
    expect(unmetRules(allBad)).toEqual(['hasNumber', 'hasSpecialCharacter', 'minLength']);
  });

  it('accepts every special character from the published list', () => {
    for (const character of PASSWORD_SPECIAL_CHARACTERS) {
      const password = `ClaveLarga1${character}`;
      expect(isPasswordCompliant(password)).toBe(true);
      expect(isPasswordPolicyCompliant(password)).toBe(true);
    }
  });

  it('does not count a character outside the list as special', () => {
    // The percent sign and the at sign are in the list; the tilde and the pipe are not.
    expect(isPasswordCompliant('Clave1~')).toBe(false);
    expect(isPasswordPolicyCompliant('Clave1~')).toBe(false);
    expect(isPasswordCompliant('Clave1|')).toBe(false);
  });

  it('does not count non-Latin digits as a digit', () => {
    expect(isPasswordPolicyCompliant('Clave١!')).toBe(false);
  });
});

describe('password containing spaces', () => {
  it('rejects a password containing a space even when every other rule is met', () => {
    const withSpace = 'Clave 1!';
    expect(unmet(findPasswordPolicyViolations(withSpace))).toEqual(['noWhitespace']);
    expect(isPasswordPolicyCompliant(withSpace)).toBe(false);
    expect(isPasswordCompliant(withSpace)).toBe(false);
  });

  it('rejects tabs and newlines', () => {
    expect(isPasswordPolicyCompliant('Clave\t1!')).toBe(false);
    expect(isPasswordPolicyCompliant('Clave\n1!')).toBe(false);
  });

  it('rejects a non-breaking space, which a backspace does not visibly clear', () => {
    expect(isPasswordPolicyCompliant('Clave\u00a01!')).toBe(false);
  });

  it('rejects a spaced password on top of its other failures', () => {
    const spaced = 'a b';
    expect(unmet(findPasswordPolicyViolations(spaced))).toEqual([
      'hasNumber',
      'hasSpecialCharacter',
      'minLength',
      'noWhitespace',
    ]);
  });
});

describe('confirmación de contraseña', () => {
  it('accepts a confirmation equal to the password', () => {
    expect(doPasswordsMatch('Clave1!', 'Clave1!')).toBe(true);
  });

  it('rejects a confirmation that does not match', () => {
    expect(doPasswordsMatch('Clave1!', 'Clave2!')).toBe(false);
    expect(doPasswordsMatch('Clave1!', 'clave1!')).toBe(false);
    expect(doPasswordsMatch('Clave1!', 'Clave1! ')).toBe(false);
    expect(doPasswordsMatch('Clave1!', 'Clave1')).toBe(false);
  });

  it('rejects an empty confirmation', () => {
    expect(doPasswordsMatch('Clave1!', '')).toBe(false);
    expect(doPasswordsMatch('', '')).toBe(false);
  });

  it('does not treat an empty password as matching itself', () => {
    // Stops the button from enabling with both fields blank.
    expect(doPasswordsMatch('', '')).toBe(false);
  });
});

describe('client and server apply the same policy', () => {
  const CANDIDATES = [
    ...VALID_PASSWORDS,
    'Aa1!aaa',
    'Clave-Holanda',
    'Futbol2026',
    'Clave 1!',
    'Clave\t1!',
    '',
    '   ',
    'Clave1',
    'Clave1!',
  ];

  it.each(CANDIDATES)('accepts or rejects the same way: %p', (password) => {
    expect(isPasswordCompliant(password)).toBe(isPasswordPolicyCompliant(password));
  });

  it('shares the minimum length and the special character set', () => {
    expect(SERVER_MIN_LENGTH).toBe(PASSWORD_MIN_LENGTH);
    expect(SERVER_SPECIAL_CHARACTERS).toBe(PASSWORD_SPECIAL_CHARACTERS);
  });

  it('flags exactly the same unmet rules', () => {
    for (const password of CANDIDATES) {
      const client = checkPasswordRequirements(password)
        .filter((requirement) => !requirement.satisfied)
        .map((requirement) => requirement.id)
        .sort();
      const server = findPasswordPolicyViolations(password)
        .map((violation) => violation.rule)
        .sort();
      expect({ password, server }).toEqual({ password, server: client });
    }
  });
});

describe('policy messages', () => {
  it('are all written in Spanish', () => {
    const messages = findPasswordPolicyViolations('abc').map((violation) => violation.message);
    expect(messages).toHaveLength(3);
    for (const message of messages) {
      expect(message).toMatch(/La contraseña/u);
      expect(message).not.toMatch(/password|characters|required|must/iu);
    }
  });

  it('name the special character set when that is the failing rule', () => {
    const [violation] = findPasswordPolicyViolations('Futbol2026');
    expect(violation.rule).toBe('hasSpecialCharacter');
    expect(violation.message).toContain(PASSWORD_SPECIAL_CHARACTERS);
  });

  it('live checklist labels are written in Spanish', () => {
    expect(checkPasswordRequirements('').map((requirement) => requirement.label)).toEqual([
      'Mínimo 8 caracteres',
      'Al menos 1 número',
      'Al menos 1 carácter especial',
      'Sin espacios',
    ]);
    // Whole English phrases are searched for: "especial" also matches
    // /special/i, so a lone word would produce false positives.
    for (const requirement of checkPasswordRequirements('')) {
      expect(requirement.label).not.toMatch(
        /\b(minimum|number|special|no)\b|at least|characters|spaces/iu,
      );
    }
  });
});

describe('live requirement checklist', () => {
  it('returns all four rules, in order and labelled, even for an empty password', () => {
    const requirements = checkPasswordRequirements('');
    expect(requirements).toHaveLength(4);
    // "No spaces" is genuinely satisfied by an empty string: the checklist does
    // not lie to paint a ✓. The other three are still red.
    expect(requirements.filter((requirement) => !requirement.satisfied).map((r) => r.id)).toEqual([
      'minLength',
      'hasNumber',
      'hasSpecialCharacter',
    ]);
  });

  it('checks each rule off as the user types', () => {
    // Typing "ClaveLarga1!" one character at a time ends with all four rules green.
    const typed = 'ClaveLarga1!';
    const satisfiedAtEachStep = typed.split('').map((_, index) =>
      checkPasswordRequirements(typed.slice(0, index + 1))
        .filter((r) => r.satisfied)
        .map((r) => r.id),
    );
    expect(satisfiedAtEachStep[0]).toEqual(['noWhitespace']);
    expect(satisfiedAtEachStep[satisfiedAtEachStep.length - 1]).toEqual([
      'minLength',
      'hasNumber',
      'hasSpecialCharacter',
      'noWhitespace',
    ]);
    // Monotonic while typing: a rule that was met never goes back to failing.
    for (let step = 1; step < satisfiedAtEachStep.length; step += 1) {
      for (const rule of satisfiedAtEachStep[step - 1]) {
        expect(satisfiedAtEachStep[step]).toContain(rule);
      }
    }
  });

  it('leaves only the special character red once length, digit and no-spaces are met', () => {
    const requirements = checkPasswordRequirements('Futbol2026');
    expect(requirements.filter((requirement) => !requirement.satisfied).map((r) => r.id)).toEqual([
      'hasSpecialCharacter',
    ]);
  });

  it('leaves only "no spaces" red when the password contains a space', () => {
    const requirements = checkPasswordRequirements('Clave 1!');
    expect(requirements.filter((requirement) => !requirement.satisfied).map((r) => r.id)).toEqual([
      'noWhitespace',
    ]);
  });
});

describe('email validation', () => {
  it('accepts reasonably well-formed email addresses', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('nombre.apellido@dominio.co.mx')).toBe(true);
    expect(isValidEmail('usuario+etiqueta@empresa.org')).toBe(true);
    expect(isValidEmail('  con.espacios@ejemplo.com  ')).toBe(true);
  });

  it('rejects malformed email addresses', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('usuario')).toBe(false);
    expect(isValidEmail('@dominio.com')).toBe(false);
    expect(isValidEmail('usuario@')).toBe(false);
    expect(isValidEmail('usuario@dominio')).toBe(false);
    expect(isValidEmail('usuario con@espacio.com')).toBe(false);
    expect(isValidEmail('usuario@dominio .com')).toBe(false);
  });

  it('applies the same expression as the server schema', () => {
    // The same shape as `schemas.register.email.pattern`.
    const serverPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const email of [
      'user@example.com',
      'nombre.apellido@dominio.co.mx',
      'usuario+etiqueta@empresa.org',
      '',
      'usuario',
      '@dominio.com',
      'usuario@dominio',
      'usuario@dominio .com',
    ]) {
      expect(isValidEmail(email)).toBe(serverPattern.test(email));
    }
  });
});

function unmet(violations: Array<{ rule: string }>): string[] {
  return violations.map((violation) => violation.rule).sort();
}
