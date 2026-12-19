import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, spacing, borderRadius, typography } from '../../config/theme';
import { useSettingsStore } from '../../stores/AppStore';
import {
  FUEL_TYPE_LABELS,
  describeEfficiency,
  resolveEfficiencyKmPerLiter,
  searchVehicles,
  toBackendFuelType,
  type FuelType,
} from '../../services/vehicles';
import {
  COST_REFERENCE_AS_OF,
  TRANSPORT_MODE_LABELS,
  estimateAllModes,
  providersFromEnv,
  referenceProvenance,
  type TransportMode,
  type TripEstimate,
} from '../../services/transportCosts';

const DEFAULT_DISTANCE_KM = 5;
const FUEL_CHOICES: FuelType[] = ['Magna', 'Premium', 'Diesel'];

/**
 * Cost and time of one trip, by mode. Deliberately a standalone screen: the
 * numbers come from `services/transportCosts.ts` and are not wired into
 * `POST /api/v1/optimize`, which stays unavailable until a store provider exists.
 *
 * Every row states whether its price is live or a reference from a given date.
 */
export default function TransportCostsScreen() {
  const vehicle = useSettingsStore((state) => state.vehicle);
  const profile = useSettingsStore((state) => state.profile);

  const [distanceText, setDistanceText] = useState(String(DEFAULT_DISTANCE_KM));
  const [fuelType, setFuelType] = useState<FuelType>('Magna');
  const [estimates, setEstimates] = useState<TripEstimate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const catalogEntry = useMemo(() => {
    if (!vehicle) return null;
    return searchVehicles(`${vehicle.make} ${vehicle.model}`)[0] ?? null;
  }, [vehicle]);

  const efficiency = catalogEntry
    ? resolveEfficiencyKmPerLiter(catalogEntry, vehicle?.customEfficiency)
    : null;

  const cityCode = profile?.homeCity?.split('|')[0] ?? null;

  useEffect(() => {
    if (!catalogEntry) return;
    // The stored fuelType cannot distinguish Magna from Premium (the API enum
    // only says GASOLINE), so the default comes from the catalog and the user
    // can change the grade being quoted.
    setFuelType(toBackendFuelType(catalogEntry.fuelType) === 'DIESEL' ? 'Diesel' : 'Magna');
  }, [catalogEntry]);

  const run = async () => {
    const distanceKm = Number(distanceText.replace(',', '.'));
    if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
      setError('Escribe una distancia en kilómetros mayor que cero.');
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const result = await estimateAllModes({
        distanceKm,
        cityCode: cityCode ?? '',
        vehicle: efficiency
          ? {
              fuelType,
              efficiencyKmPerLiter: efficiency.value,
              efficiencyBasis: efficiency.basis,
            }
          : undefined,
        providers: providersFromEnv(),
      });
      setEstimates(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo calcular la estimación.');
      setEstimates(null);
    } finally {
      setRunning(false);
    }
  };

  const provenance = referenceProvenance();

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} accessibilityLabel="Volver">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Coste del trayecto</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.help}>
          Calcula coste y tiempo estimado de un trayecto. Los precios son de referencia y están
          fechados: no son precios en vivo.
        </Text>

        <Text style={styles.label}>Distancia (km)</Text>
        <TextInput
          style={styles.input}
          value={distanceText}
          onChangeText={setDistanceText}
          keyboardType="decimal-pad"
          placeholder="5"
          placeholderTextColor={colors.textTertiary}
        />
        {profile?.homeLatitude != null && profile.homeLongitude != null ? (
          <Text style={styles.help}>
            Tus coordenadas habituales están guardadas; esta pantalla usa la distancia que escribas.
          </Text>
        ) : null}

        <Text style={styles.label}>Combustible para el coste</Text>
        <View style={styles.chipRow}>
          {FUEL_CHOICES.map((choice) => (
            <TouchableOpacity
              key={choice}
              style={[styles.chip, fuelType === choice && styles.chipSelected]}
              onPress={() => setFuelType(choice)}
              activeOpacity={0.8}
            >
              <Text style={[styles.chipText, fuelType === choice && styles.chipTextSelected]}>
                {FUEL_TYPE_LABELS[choice]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {vehicle && catalogEntry ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {catalogEntry.make} {catalogEntry.model}
            </Text>
            <Text style={styles.cardLine}>
              Consumo usado: {describeEfficiency(catalogEntry, vehicle.customEfficiency)}
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.cardLine}>
              Sin vehículo configurado: el coste en gasolina, transporte público y taxi no se puede
              calcular. Configura tu vehículo para verlos.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.primary, running && styles.primaryBusy]}
          onPress={() => void run()}
          disabled={running}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryText}>{running ? 'Calculando…' : 'Calcular'}</Text>
        </TouchableOpacity>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {estimates?.map((estimate) => (
          <EstimateCard key={estimate.mode} estimate={estimate} />
        ))}

        {provenance ? (
          <View style={styles.sourceBox}>
            <Ionicons name="information-circle" size={16} color={colors.textTertiary} />
            <Text style={styles.sourceText}>
              Precios de referencia del {COST_REFERENCE_AS_OF}. Fuente: {provenance.source}.{' '}
              {provenance.note}
            </Text>
          </View>
        ) : null}
        <TouchableOpacity
          onPress={() => router.push('/(settings)/vehicle-picker')}
          activeOpacity={0.85}
        >
          <Text style={styles.link}>Cambiar vehículo</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

function EstimateCard({ estimate }: { estimate: TripEstimate }) {
  const [showAssumptions, setShowAssumptions] = useState(false);
  const label = TRANSPORT_MODE_LABELS[estimate.mode as TransportMode] ?? estimate.mode;
  const live = estimate.costOrigin === 'LIVE';

  return (
    <View style={styles.card}>
      <View style={styles.cardRow}>
        <Text style={styles.cardTitle}>{label}</Text>
        <Text style={styles.cardValue}>
          {estimate.cost ? `${estimate.cost.formatAmount()} ${estimate.cost.currency}` : 'Sin dato'}
        </Text>
      </View>
      <Text style={styles.cardLine}>
        {formatMinutes(estimate.minutes)} · {estimate.distanceKm.toFixed(2)} km · estimado
      </Text>
      {estimate.costLabel ? (
        <Text style={[styles.cardLine, live ? styles.liveNote : styles.referenceNote]}>
          {live ? '● ' : '○ '}
          {estimate.costLabel}
        </Text>
      ) : null}
      {estimate.unavailableReason ? (
        <Text style={styles.error}>{estimate.unavailableReason}</Text>
      ) : null}

      {estimate.assumptions.length > 0 ? (
        <TouchableOpacity onPress={() => setShowAssumptions((open) => !open)} activeOpacity={0.8}>
          <Text style={styles.linkSmall}>
            {showAssumptions ? 'Ocultar' : 'Ver'} supuestos del cálculo
          </Text>
        </TouchableOpacity>
      ) : null}
      {showAssumptions
        ? estimate.assumptions.map((assumption) => (
            <Text key={assumption} style={styles.assumption}>
              • {assumption}
            </Text>
          ))
        : null}
    </View>
  );
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: typography.fontSize.xl,
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
  },
  headerSpacer: { width: 24 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxxxl },
  help: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    lineHeight: 18,
    fontFamily: typography.fontFamily.regular,
  },
  label: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.regular,
  },
  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { color: colors.textSecondary, fontFamily: typography.fontFamily.medium },
  chipTextSelected: { color: colors.primary },
  card: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.medium,
  },
  cardValue: {
    color: colors.primary,
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.bold,
  },
  cardLine: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  liveNote: { color: colors.success, fontSize: typography.fontSize.sm },
  referenceNote: { color: colors.warning, fontSize: typography.fontSize.sm },
  assumption: {
    color: colors.textTertiary,
    fontSize: typography.fontSize.xs,
    lineHeight: 16,
    fontFamily: typography.fontFamily.regular,
  },
  linkSmall: {
    color: colors.textLink,
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.medium,
    paddingVertical: spacing.xs,
  },
  sourceBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.md,
  },
  sourceText: {
    flex: 1,
    color: colors.textTertiary,
    fontSize: typography.fontSize.xs,
    lineHeight: 16,
    fontFamily: typography.fontFamily.regular,
  },
  error: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  link: {
    color: colors.textLink,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.medium,
    paddingVertical: spacing.sm,
  },
  primary: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  primaryBusy: { opacity: 0.8 },
  primaryText: {
    color: colors.textInverse,
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.medium,
  },
});
