import { translate } from '../../i18n/LanguageContext';

// `LanguageContext` imports `Platform` to declare `lang="es"` on the web
// build. The whole module loads when importing `translate`, so it must be
// substituted first.
jest.mock('react-native', () => ({ Platform: { OS: 'native' } }));

describe('translate', () => {
  it('returns the Spanish copy untouched', () => {
    expect(translate('Nueva lista')).toBe('Nueva lista');
    expect(translate('No hay planes')).toBe('No hay planes');
    expect(translate('Cerrar sesión')).toBe('Cerrar sesión');
  });

  it('never translates to English, because the app is Spanish-only', () => {
    // These strings did have an English translation in the dictionary that was
    // removed. They are now returned untouched.
    expect(translate('Nueva lista')).not.toBe('New list');
    expect(translate('Listas')).not.toBe('Lists');
    expect(translate('Crear lista')).not.toBe('Create list');
  });

  it('leaves user-entered and provider-generated data untouched', () => {
    expect(translate('Leche Lala 1L')).toBe('Leche Lala 1L');
    expect(translate('Walmart')).toBe('Walmart');
    expect(translate('Carnes')).toBe('Carnes');
  });

  it('interpolates interface copy without changing dynamic values', () => {
    expect(translate('Hoy cierra a las {closeTime}', { closeTime: '21:30' })).toBe(
      'Hoy cierra a las 21:30',
    );
    expect(translate('Hoy cierra a las {closeTime}', { closeTime: 'Leche Lala' })).toBe(
      'Hoy cierra a las Leche Lala',
    );
    expect(translate('{count} productos', { count: 3 })).toBe('3 productos');
  });

  it('keeps the placeholder literal when the interpolation value is missing', () => {
    expect(translate('Hoy cierra a las {closeTime}')).toBe('Hoy cierra a las {closeTime}');
    expect(translate('Hoy cierra a las {closeTime}', {})).toBe('Hoy cierra a las {closeTime}');
  });

  it('ignores an interpolation map on copy that has no placeholders', () => {
    expect(translate('Continuar', { unused: 'x' })).toBe('Continuar');
  });
});
