import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Bungee_400Regular } from '@expo-google-fonts/bungee';
import { PermanentMarker_400Regular } from '@expo-google-fonts/permanent-marker';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { colors } from '../config/theme';
import { useAuthStore, useSettingsStore } from '../stores/AppStore';
import { LanguageProvider } from '../i18n/LanguageContext';

/**
 * Screens that are part of completing onboarding and therefore stay reachable
 * while `onboardingCompletedAt` is still null. The vehicle picker and the cost
 * screen are sub-screens of the home profile flow; without them in this list the
 * gate would bounce the user straight back out of them. Leaving this set does
 * still require finishing onboarding — only these routes are exempt.
 */
const ONBOARDING_ALLOWED_ROUTES: readonly string[] = [
  '(settings)/home-profile',
  '(settings)/vehicle',
  '(settings)/vehicle-picker',
  '(settings)/transport-costs',
];

function AuthRouteGate() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isRestoring = useAuthStore((s) => s.isRestoring);
  const logout = useAuthStore((s) => s.logout);
  const profile = useSettingsStore((s) => s.profile);
  const profileLoadStatus = useSettingsStore((s) => s.profileLoadStatus);
  const profileLoadError = useSettingsStore((s) => s.profileLoadError);
  const loadProfile = useSettingsStore((s) => s.loadFromBackend);
  const router = useRouter();
  const segments = useSegments();
  const inAuth = segments[0] === '(auth)';
  const currentRoute = segments.join('/');

  useEffect(() => {
    if (isRestoring) return;
    const privateRoute = !inAuth;
    if (!isAuthenticated && privateRoute) router.replace('/(auth)/login');
    if (!isAuthenticated || profileLoadStatus !== 'ready') return;
    const needsOnboarding = !profile?.onboardingCompletedAt;
    if (needsOnboarding && !ONBOARDING_ALLOWED_ROUTES.includes(currentRoute)) {
      router.replace('/(settings)/home-profile');
    } else if (!needsOnboarding && inAuth) {
      router.replace('/(tabs)');
    }
  }, [currentRoute, isAuthenticated, isRestoring, inAuth, profile, profileLoadStatus, router]);

  if (isAuthenticated && profileLoadStatus === 'error') {
    return (
      <View style={styles.gate}>
        <Text style={styles.gateTitle}>No se pudo cargar tu perfil</Text>
        <Text style={styles.gateMessage}>{profileLoadError ?? 'Comprueba tu conexión e inténtalo de nuevo.'}</Text>
        <Pressable onPress={() => void loadProfile()} style={styles.gateButton}>
          <Text style={styles.gateButtonText}>Reintentar</Text>
        </Pressable>
        <Pressable onPress={() => void logout()} style={styles.gateSecondaryButton}>
          <Text style={styles.gateSecondaryText}>Cerrar sesión</Text>
        </Pressable>
      </View>
    );
  }

  const waitingForProfile = isAuthenticated && profileLoadStatus !== 'ready';
  const needsOnboarding = isAuthenticated && profileLoadStatus === 'ready' && !profile?.onboardingCompletedAt;
  const atRequiredOnboarding = ONBOARDING_ALLOWED_ROUTES.includes(currentRoute);
  if (isRestoring || (!isAuthenticated && !inAuth) || waitingForProfile || (isAuthenticated && inAuth) || (needsOnboarding && !atRequiredOnboarding)) {
    return <View style={styles.loadingGate}><ActivityIndicator color={colors.primary} /></View>;
  }
  return null;
}

export default function RootLayout() {
  // Restore session from SecureStore on app boot
  const restoreSession = useAuthStore((s) => s.restoreSession);
  const [fontsLoaded] = useFonts({
    Bungee: Bungee_400Regular,
    PermanentMarker: PermanentMarker_400Regular,
    SpaceGrotesk: SpaceGrotesk_400Regular,
    SpaceGroteskMedium: SpaceGrotesk_500Medium,
    SpaceGroteskBold: SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    restoreSession();
  }, []);

  if (!fontsLoaded) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingGate}>
          <ActivityIndicator color={colors.primary} />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <LanguageProvider>
      <SafeAreaProvider>
      <>
        <StatusBar style="light" />
        <AuthRouteGate />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.textPrimary,
            headerTitleStyle: {
              fontWeight: '600',
              color: colors.textPrimary,
            },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(shopping)" options={{ headerShown: false }} />
          <Stack.Screen name="(mission)" options={{ headerShown: false }} />
          <Stack.Screen name="(settings)" options={{ headerShown: false }} />
        </Stack>
      </>
      </SafeAreaProvider>
    </LanguageProvider>
  );
}

const styles = {
  loadingGate: {
    position: 'absolute' as const,
    zIndex: 9999,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    justifyContent: 'center' as const,
  },
  gate: {
    position: 'absolute' as const,
    zIndex: 9999,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center' as const,
    padding: 28,
    gap: 16,
    backgroundColor: colors.background,
  },
  gateTitle: { color: colors.textPrimary, fontSize: 22, fontWeight: '700' as const },
  gateMessage: { color: colors.textSecondary, fontSize: 15, lineHeight: 22 },
  gateButton: { alignItems: 'center' as const, padding: 16, borderRadius: 12, backgroundColor: colors.primary },
  gateButtonText: { color: colors.textInverse, fontWeight: '700' as const },
  gateSecondaryButton: { alignItems: 'center' as const, padding: 14 },
  gateSecondaryText: { color: colors.textSecondary, fontWeight: '600' as const },
};
