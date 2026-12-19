import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, spacing, borderRadius, shadows, typography } from '../../config/theme';
import { useAuthStore } from '../../stores/AppStore';
import { useLanguage } from '../../i18n/LanguageContext';
import { LocalizedText as Text } from '../../components/LocalizedText';
import { isValidEmail } from '../../lib/validators';
import {
  checkPasswordRequirements,
  doPasswordsMatch,
  PASSWORD_MIN_LENGTH,
  PASSWORD_SPECIAL_CHARACTERS,
} from '../../lib/passwordPolicy';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RegisterScreen() {
  const { t } = useLanguage();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmPasswordFocused, setConfirmPasswordFocused] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, isLoading, error } = useAuthStore();

  // Recomputed on every keystroke: the ✓/✗ track what has been typed so far.
  const requirements = checkPasswordRequirements(password);
  const passwordCompliant = requirements.every((requirement) => requirement.satisfied);
  const passwordsMatch = doPasswordsMatch(password, confirmPassword);
  const emailValid = isValidEmail(email);
  const namePresent = name.trim().length > 0;

  // The button stays disabled until the whole form is coherent, so the user can
  // never submit something the server is about to reject.
  const canSubmit = namePresent && emailValid && passwordCompliant && passwordsMatch && !isLoading;

  const handleRegister = async () => {
    if (!namePresent) {
      setFormError('Escribe tu nombre.');
      return;
    }
    if (!email.trim()) {
      setFormError('Escribe tu correo.');
      return;
    }
    if (!emailValid) {
      setFormError('El correo no tiene un formato válido. Revisa que tenga algo como tu@email.com');
      return;
    }
    if (!passwordCompliant) {
      setFormError('La contraseña no cumple todos los requisitos.');
      return;
    }
    if (!passwordsMatch) {
      setFormError('Las dos contraseñas no coinciden.');
      return;
    }
    setFormError(null);
    try {
      // `confirmPassword` never travels: it only lives on this screen.
      await register(email.trim().toLowerCase(), password, name.trim());
      const { isAuthenticated } = useAuthStore.getState();
      if (isAuthenticated) {
        router.replace('/(tabs)');
      }
    } catch {
      // Error handled by store
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <View style={styles.content}>
          {/* Back */}
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => router.back()}
            activeOpacity={0.6}
          >
            <Ionicons name="arrow-back" size={22} color={colors.textPrimary} />
          </TouchableOpacity>

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>{t('Crear cuenta')}</Text>
            <Text style={styles.subtitle}>{t('Empieza a ahorrar en tus compras')}</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={[styles.inputRow, nameFocused && styles.inputRowFocused]}>
              <Ionicons
                name="person-outline"
                size={18}
                color={nameFocused ? colors.primary : colors.textTertiary}
              />
              <TextInput
                style={styles.inputField}
                placeholder={t('Tu nombre')}
                placeholderTextColor={colors.textTertiary}
                value={name}
                onChangeText={setName}
                onFocus={() => setNameFocused(true)}
                onBlur={() => setNameFocused(false)}
                autoCapitalize="words"
              />
            </View>

            <View style={[styles.inputRow, emailFocused && styles.inputRowFocused]}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={emailFocused ? colors.primary : colors.textTertiary}
              />
              <TextInput
                style={styles.inputField}
                placeholder="tu@email.com"
                placeholderTextColor={colors.textTertiary}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <View style={[styles.inputRow, passwordFocused && styles.inputRowFocused]}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={passwordFocused ? colors.primary : colors.textTertiary}
              />
              <TextInput
                style={styles.inputField}
                placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
                placeholderTextColor={colors.textTertiary}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setFormError(null);
                }}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                accessibilityLabel="Contraseña"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textTertiary}
                />
              </TouchableOpacity>
            </View>

            <View style={[styles.inputRow, confirmPasswordFocused && styles.inputRowFocused]}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={confirmPasswordFocused ? colors.primary : colors.textTertiary}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Repite tu contraseña"
                placeholderTextColor={colors.textTertiary}
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  setFormError(null);
                }}
                onFocus={() => setConfirmPasswordFocused(true)}
                onBlur={() => setConfirmPasswordFocused(false)}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                accessibilityLabel="Confirmar contraseña"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={
                  showConfirmPassword
                    ? 'Ocultar confirmación de contraseña'
                    : 'Mostrar confirmación de contraseña'
                }
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={colors.textTertiary}
                />
              </TouchableOpacity>
            </View>

            {/* Live requirements: re-evaluated on every keystroke. */}
            <View style={styles.requirements} accessibilityLiveRegion="polite">
              {requirements.map((requirement) => (
                <View
                  key={requirement.id}
                  style={styles.requirementRow}
                  accessibilityState={{ checked: requirement.satisfied }}
                >
                  <Text
                    style={[
                      styles.requirementIcon,
                      requirement.satisfied ? styles.requirementMet : styles.requirementUnmet,
                    ]}
                  >
                    {requirement.satisfied ? '✓' : '✗'}
                  </Text>
                  <Text
                    style={[
                      styles.requirementText,
                      requirement.satisfied
                        ? styles.requirementTextMet
                        : styles.requirementTextUnmet,
                    ]}
                  >
                    {requirement.label}
                  </Text>
                </View>
              ))}
            </View>

            <Text style={styles.specialHint}>
              {`Caracteres especiales: ${PASSWORD_SPECIAL_CHARACTERS}`}
            </Text>

            {confirmPassword.length > 0 && !passwordsMatch ? (
              <Text style={styles.mismatchHint} accessibilityLiveRegion="polite">
                Las dos contraseñas no coinciden
              </Text>
            ) : null}

            {formError || error ? (
              <View
                style={styles.errorBox}
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
              >
                <Ionicons name="alert-circle" size={16} color={colors.error} />
                <Text style={styles.errorText}>{formError ?? error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[styles.registerBtn, !canSubmit && styles.registerBtnDisabled]}
              onPress={handleRegister}
              disabled={!canSubmit}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSubmit }}
            >
              {isLoading ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text style={styles.registerBtnText}>{t('Crear cuenta')}</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Login link */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.footerText}>
                {t('Ya tienes cuenta? ')}
                <Text style={styles.footerLink}>{t('Inicia sesión')}</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xxl + 4,
    paddingTop: spacing.lg,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  header: {
    marginBottom: spacing.xxxl,
  },
  title: {
    fontFamily: typography.fontFamily.display,
    fontSize: typography.fontSize.xxxl,
    fontWeight: typography.fontWeight.bold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    lineHeight: typography.fontSize.md * typography.lineHeight.relaxed,
  },
  form: {
    marginBottom: spacing.xxl,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md + 2,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: spacing.md,
  },
  inputRowFocused: {
    borderColor: colors.primary,
  },
  inputField: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  requirements: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    gap: 6,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  requirementIcon: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.bold,
    width: 14,
  },
  requirementMet: {
    color: colors.success,
  },
  requirementUnmet: {
    color: colors.error,
  },
  requirementText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  requirementTextMet: {
    color: colors.textSecondary,
  },
  requirementTextUnmet: {
    color: colors.textTertiary,
  },
  specialHint: {
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    marginBottom: spacing.md,
  },
  mismatchHint: {
    fontSize: typography.fontSize.sm,
    color: colors.error,
    marginBottom: spacing.sm,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorLight,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: typography.fontSize.sm,
    color: colors.error,
    flex: 1,
  },
  registerBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
    ...shadows.sm,
  },
  registerBtnDisabled: {
    opacity: 0.45,
  },
  registerBtnText: {
    color: colors.textInverse,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
  },
  footerLink: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
});
