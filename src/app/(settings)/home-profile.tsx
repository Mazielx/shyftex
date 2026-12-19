import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, borderRadius, typography } from '../../config/theme';
import { useSettingsStore } from '../../stores/AppStore';
import { LocalizedText as Text } from '../../components/LocalizedText';
import { canCompleteHomeProfile } from '../../domain/entities/PurchaseOrigin';
import {
  captureLocation,
  LOCATION_TIMEOUT_MS,
} from '../../infrastructure/services/locationService';
import { LocationCascade, encodeSelection } from '../../components/LocationCascade';
import { resolveStoredLocation, type LocationSelection } from '../../services/locations';

const TRANSPORT_MODES = ['UNSET', 'CAR', 'PUBLIC', 'TAXI', 'WALK', 'BIKE', 'OTHER'] as const;
type TransportMode = (typeof TRANSPORT_MODES)[number];

const MODE_LABELS: Record<TransportMode, string> = {
  UNSET: 'Sin definir',
  CAR: 'Automóvil',
  PUBLIC: 'Transporte público',
  TAXI: 'Taxi',
  WALK: 'Caminata',
  BIKE: 'Bicicleta',
  OTHER: 'Otro',
};

interface Coords {
  latitude: number;
  longitude: number;
}

/** Fields the user has already chosen. A late profile response must not reset them. */
interface TouchedFields {
  location: boolean;
  mode: boolean;
  coords: boolean;
}

const NOTHING_TOUCHED: TouchedFields = { location: false, mode: false, coords: false };

export default function HomeProfileScreen() {
  const profile = useSettingsStore((state) => state.profile);
  const saveProfile = useSettingsStore((state) => state.saveProfile);
  const loadFromBackend = useSettingsStore((state) => state.loadFromBackend);
  const vehicles = useSettingsStore((state) => state.vehicles);

  const [location, setLocation] = useState<LocationSelection | null>(null);
  const [locationWarning, setLocationWarning] = useState<string | null>(null);
  const [mode, setMode] = useState<TransportMode>(
    (profile?.transportMode as TransportMode | undefined) ?? 'UNSET',
  );
  const [coords, setCoords] = useState<Coords | null>(
    profile?.homeLatitude != null && profile.homeLongitude != null
      ? { latitude: profile.homeLatitude, longitude: profile.homeLongitude }
      : null,
  );
  const [isLocating, setIsLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  // Refs mirror the "already chosen by the user" flags. A ref is required (not
  // state) because the profile response can arrive while the user is mid-tap:
  // the previous bug was that a late profile wiped the coordinates the user had
  // just captured, because both wrote to the same state.
  const touched = useRef<TouchedFields>(NOTHING_TOUCHED);
  const coordsRef = useRef<Coords | null>(null);
  // Raw values as they came from the backend. Kept so that a location the
  // dataset cannot resolve (free text written by an older build) is preserved
  // instead of being silently overwritten with null.
  const rawLocation = useRef<{ homeCountry: string | null; homeCity: string | null }>({
    homeCountry: null,
    homeCity: null,
  });

  useEffect(() => {
    if (!profile) void loadFromBackend();
  }, [profile, loadFromBackend]);

  // Applies the profile only for fields the user has not touched.
  useEffect(() => {
    if (!profile) return;
    void (async () => {
      if (!touched.current.mode && profile.transportMode !== 'UNSET') {
        setMode(profile.transportMode as TransportMode);
      }
      if (!touched.current.coords) {
        const hasCoords = profile.homeLatitude != null && profile.homeLongitude != null;
        const restored = hasCoords
          ? { latitude: profile.homeLatitude as number, longitude: profile.homeLongitude as number }
          : null;
        coordsRef.current = restored;
        setCoords(restored);
      }
      if (!touched.current.location) {
        rawLocation.current = { homeCountry: profile.homeCountry, homeCity: profile.homeCity };
        const stored = await resolveStoredLocation(profile.homeCountry, profile.homeCity);
        if (stored.resolved) {
          setLocation(stored.selection);
          setLocationWarning(null);
        } else if (stored.rawCountry || stored.rawCity) {
          // Free text written by an older build of the app: say so instead of
          // pretending it resolves to a real place. The raw value is kept until
          // the user picks a real one.
          setLocationWarning(
            'La ubicación guardada no se pudo resolver con el catálogo actual. Vuelve a elegirla con el selector para actualizarla.',
          );
        }
      }
    })();
  }, [profile]);

  const onLocationChange = useCallback((next: LocationSelection | null) => {
    touched.current = { ...touched.current, location: true };
    setLocation(next);
    setLocationWarning(null);
  }, []);

  const capture = async () => {
    if (isLocating) return;
    setIsLocating(true);
    setGpsStatus('Solicitando permiso y obteniendo tu ubicación…');
    try {
      const outcome = await captureLocation();
      if (outcome.status === 'GRANTED') {
        // Own the value in a ref first, so a profile response arriving during the
        // next render cannot overwrite it.
        coordsRef.current = outcome.coords;
        touched.current = { ...touched.current, coords: true };
        setCoords(outcome.coords);
        setGpsStatus(
          `Coordenadas guardadas: ${outcome.coords.latitude.toFixed(4)}, ${outcome.coords.longitude.toFixed(4)}`,
        );
      } else {
        // Explicitly state the reason and leave any previous coordinates alone.
        if (outcome.reason === 'PERMISSION_DENIED') {
          setGpsStatus('Permiso de ubicación denegado: no se guardaron coordenadas.');
          Alert.alert(
            'Permiso denegado',
            'Sin permiso de ubicación no se pueden guardar coordenadas. Puedes seleccionarlas con País › Estado › Ciudad.',
          );
        } else if (outcome.reason === 'TIMEOUT') {
          setGpsStatus('El GPS no respondió a tiempo: no se guardaron coordenadas.');
          Alert.alert(
            'El GPS no respondió',
            `No se obtuvo ubicación en ${Math.round(LOCATION_TIMEOUT_MS / 1000)} segundos. Esto pasa cuando el GPS está apagado o sin señal. No se guardaron coordenadas.`,
          );
        } else {
          setGpsStatus('Ubicación no disponible: no se guardaron coordenadas.');
          Alert.alert(
            'Ubicación no disponible',
            'El dispositivo no entregó una posición válida. No se guardaron coordenadas.',
          );
        }
      }
    } catch {
      setGpsStatus('No se pudo leer la ubicación: no se guardaron coordenadas.');
      Alert.alert('Ubicación no disponible', 'No se guardaron coordenadas. Inténtalo de nuevo.');
    } finally {
      setIsLocating(false);
    }
  };

  const pickMode = (value: TransportMode) => {
    touched.current = { ...touched.current, mode: true };
    setMode(value);
  };

  const save = async (complete: boolean) => {
    const encoded = encodeSelection(location);
    const resolvedCountry = encoded?.homeCountry ?? '';
    const resolvedCity = encoded ? locationCityName(location) : '';
    if (
      complete &&
      !canCompleteHomeProfile({
        homeCountry: resolvedCountry,
        homeCity: resolvedCity,
        transportMode: mode,
      })
    ) {
      Alert.alert(
        'Completa tu perfil habitual',
        'Elige país, estado y ciudad, y un modo de transporte antes de continuar.',
      );
      return;
    }
    setSaving(true);
    try {
      // An unresolvable stored value is carried over verbatim rather than
      // dropped, so the user does not lose it by saving an unrelated change.
      const keepRawLocation = !touched.current.location && !encoded;
      await saveProfile({
        homeCountry: encoded
          ? encoded.homeCountry
          : keepRawLocation
            ? rawLocation.current.homeCountry
            : null,
        homeCity: encoded
          ? encoded.homeCity
          : keepRawLocation
            ? rawLocation.current.homeCity
            : null,
        homeLatitude: coordsRef.current?.latitude ?? null,
        homeLongitude: coordsRef.current?.longitude ?? null,
        transportMode: mode,
        ...(complete ? { onboardingCompleted: true } : {}),
      });
      if (complete) router.replace('/(tabs)');
      else Alert.alert('Guardado', 'Tu perfil habitual se actualizó.');
    } catch (error) {
      Alert.alert(
        'No se pudo guardar',
        error instanceof Error ? error.message : 'Inténtalo nuevamente.',
      );
    } finally {
      setSaving(false);
    }
  };

  const defaultVehicle = vehicles.find((vehicle) => vehicle.isDefault) ?? vehicles[0] ?? null;

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Perfil de compra</Text>
        <Text style={styles.help}>
          Configura tu ubicación habitual. El origen temporal de una compra se elige por separado y
          nunca modifica estos datos.
        </Text>

        <Text style={styles.subtitle}>Ubicación habitual</Text>
        <LocationCascade value={location} onChange={onLocationChange} />
        {locationWarning ? <Text style={styles.warning}>{locationWarning}</Text> : null}

        <View style={styles.gpsBlock}>
          <TouchableOpacity
            style={[styles.secondary, isLocating && styles.secondaryBusy]}
            onPress={() => void capture()}
            disabled={isLocating}
            activeOpacity={0.8}
            accessibilityLabel="Usar GPS para ubicación habitual"
            accessibilityState={{ disabled: isLocating, busy: isLocating }}
          >
            {isLocating ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="locate" size={18} color={colors.textPrimary} />
            )}
            <Text style={styles.buttonText}>
              {isLocating ? 'Obteniendo ubicación…' : 'Usar GPS para ubicación habitual (opcional)'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.help}>
            {gpsStatus ??
              (coords
                ? `Coordenadas guardadas: ${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}`
                : 'Sin coordenadas. Puedes guardarlas con el botón o seguir solo con País › Estado › Ciudad.')}
          </Text>
        </View>

        <Text style={styles.subtitle}>Transporte habitual</Text>
        <View style={styles.choiceGrid}>
          {TRANSPORT_MODES.filter((value) => value !== 'UNSET').map((value) => (
            <TouchableOpacity
              key={value}
              style={[styles.choice, mode === value && styles.selected]}
              onPress={() => pickMode(value)}
              activeOpacity={0.8}
            >
              <Text style={styles.choiceText}>{MODE_LABELS[value]}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {mode === 'CAR' ? (
          <View style={styles.vehicleCard}>
            <Text style={styles.help}>
              {defaultVehicle
                ? `Vehículo: ${defaultVehicle.name} (${defaultVehicle.fuelType})`
                : 'Aún no configuras un vehículo.'}
            </Text>
            <TouchableOpacity
              style={styles.secondary}
              onPress={() => router.push('/(settings)/vehicle-picker')}
              activeOpacity={0.8}
            >
              <Ionicons name="car" size={18} color={colors.textPrimary} />
              <Text style={styles.buttonText}>
                {defaultVehicle ? 'Cambiar vehículo' : 'Elegir vehículo del catálogo'}
              </Text>
            </TouchableOpacity>
            {defaultVehicle ? (
              <TouchableOpacity
                onPress={() => router.push('/(settings)/transport-costs')}
                activeOpacity={0.8}
              >
                <Text style={styles.link}>Ver coste y tiempo por trayecto</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.primary, saving && styles.primaryBusy]}
          onPress={() => void save(true)}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving ? <ActivityIndicator color={colors.textInverse} /> : null}
          <Text style={styles.primaryText}>{saving ? 'Guardando…' : 'Guardar y continuar'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => void save(false)} disabled={saving} activeOpacity={0.85}>
          <Text style={styles.cancel}>Guardar sin completar onboarding</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

/** City name used only for the completion check; the codes are what get saved. */
function locationCityName(selection: LocationSelection | null): string {
  return selection?.city.name ?? '';
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxxl },
  title: {
    fontSize: 26,
    color: colors.textPrimary,
    fontWeight: '700',
    fontFamily: typography.fontFamily.bold,
  },
  subtitle: {
    fontSize: 18,
    color: colors.textPrimary,
    marginTop: spacing.md,
    fontFamily: typography.fontFamily.medium,
  },
  help: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    fontFamily: typography.fontFamily.regular,
  },
  warning: {
    color: colors.warning,
    fontSize: typography.fontSize.sm,
    lineHeight: 18,
    fontFamily: typography.fontFamily.regular,
  },
  gpsBlock: { gap: spacing.sm },
  secondary: {
    backgroundColor: colors.surfaceHover,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBusy: { opacity: 0.75 },
  buttonText: {
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    fontFamily: typography.fontFamily.medium,
    textAlign: 'center',
  },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  choice: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  selected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  choiceText: {
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
  },
  vehicleCard: { gap: spacing.sm },
  link: {
    color: colors.textLink,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.medium,
    paddingVertical: spacing.sm,
  },
  primary: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    alignItems: 'center',
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primaryBusy: { opacity: 0.8 },
  primaryText: {
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.lg,
  },
  cancel: {
    textAlign: 'center',
    color: colors.textSecondary,
    padding: spacing.md,
    fontFamily: typography.fontFamily.medium,
  },
});
