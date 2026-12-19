/**
 * Theme configuration — SHYFTEX Design System
 *
 * Mobile adaptation of the SHYFTEX web identity: deep black surfaces,
 * acid-neon accents, Space Grotesk UI, Bungee display, and marker accents.
 */

// ─── Colors ───

export const colors = {
  // Primary — vibrant emerald green
  primary: '#D4FF00',
  primaryLight: '#252B0A',
  primaryDark: '#A8C900',
  primaryMuted: '#59651F',

  // Secondary — warm slate blue
  secondary: '#39FF14',
  secondaryLight: '#10250D',

  // Neutrals — warm-toned
  white: '#F5F5F5',
  background: '#0A0A0A',
  surface: '#111111',
  surfaceHover: '#1C1C1C',
  surfaceVariant: '#161616',
  border: '#303030',
  borderLight: '#242424',
  divider: '#252525',

  // Text — layered for hierarchy
  textPrimary: '#F5F5F5',
  textSecondary: '#B0B0B0',
  textTertiary: '#9A9A9A',
  textInverse: '#0A0A0A',
  textLink: '#D4FF00',

  // Semantic — softer, more refined
  success: '#39FF14',
  successLight: '#10250D',
  successDark: '#39FF14',
  warning: '#F59E0B',
  warningLight: '#33280A',
  warningDark: '#B45309',
  error: '#EF4444',
  errorLight: '#321616',
  errorDark: '#B91C1C',
  info: '#5B6ABF',
  infoLight: '#171B30',

  // Savings — distinct from general success
  savings: '#39FF14',
  savingsLight: '#10250D',
  savingsText: '#39FF14',

  // Status — inventory
  inStock: '#39FF14',
  lowStock: '#F59E0B',
  outOfStock: '#EF4444',
  unknown: '#9CA3AF',

  // Confidence
  confirmed: '#39FF14',
  recent: '#D4FF00',
  estimated: '#F59E0B',
  stale: '#EF4444',
  unverified: '#9CA3AF',

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.4)',
} as const;

// ─── Typography ───

export const typography = {
  fontFamily: {
    regular: 'SpaceGrotesk',
    medium: 'SpaceGroteskMedium',
    bold: 'SpaceGroteskBold',
    display: 'Bungee',
    tag: 'PermanentMarker',
  },
  fontSize: {
    xs: 12,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 36,
  },
  lineHeight: {
    tight: 1.2,
    snug: 1.35,
    normal: 1.5,
    relaxed: 1.65,
  },
  fontWeight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
} as const;

// ─── Spacing ───

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 48,
  sectionGap: 28,
} as const;

// ─── Border Radius ───

export const borderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
} as const;

// ─── Shadows ───

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#1A1D23',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#1A1D23',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#1A1D23',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#1A1D23',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
} as const;

// ─── Common Style Presets ───

export const commonStyles = {
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.sm,
  },
  cardFlat: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  sectionSubtitle: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.medium,
    color: colors.textSecondary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  primaryButtonText: {
    color: colors.textInverse,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  ghostButton: {
    backgroundColor: 'transparent',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  ghostButtonText: {
    color: colors.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  bottomCTA: {
    position: 'absolute' as const,
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    ...shadows.sm,
  },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
  },
  badgeText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
} as const;

// ─── Utility: format currency ───

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatCurrencyCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export function formatCompact(amount: number): string {
  if (amount >= 1000) {
    return `$${(amount / 1000).toFixed(1)}k`;
  }
  return `$${amount.toFixed(0)}`;
}
