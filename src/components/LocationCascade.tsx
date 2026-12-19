import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../config/theme';
import { SearchablePickerModal, type PickerItem } from './SearchablePickerModal';
import { LOCATION_DATASETS } from '../data/locations';
import {
  describeCoverage,
  encodeCityRef,
  formatSelectionPath,
  getCities,
  getCountries,
  getDatasetVersion,
  getStates,
  isRemoteSource,
  LocationsUnavailableError,
  type CountryOption,
  type LocationSelection,
} from '../services/locations';

export interface LocationCascadeProps {
  /** The last complete selection, restored from the profile on load. */
  readonly value: LocationSelection | null;
  /** Called with the new selection, or null when the user clears it. */
  readonly onChange: (selection: LocationSelection | null) => void;
  readonly disabled?: boolean;
}

type Step = 'country' | 'state' | 'city' | null;

/**
 * Guided country -> state -> city selection. No free text anywhere: every value
 * offered to the user comes from a real dataset and carries its official code.
 *
 * Each step stays disabled until the previous one is chosen, and the selected
 * path is always visible as "México › Jalisco › Guadalajara". The parent only
 * ever receives a complete three-level selection, so an incomplete state can
 * never reach the backend.
 */
export function LocationCascade({ value, onChange, disabled = false }: LocationCascadeProps) {
  const [selection, setSelection] = useState<LocationSelection | null>(value);
  const [step, setStep] = useState<Step>(null);
  const [countries, setCountries] = useState<PickerItem[]>([]);
  const [countryOptions, setCountryOptions] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<PickerItem[]>([]);
  const [cities, setCities] = useState<PickerItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceNote, setSourceNote] = useState<string | null>(null);

  useEffect(() => {
    setSelection(value);
  }, [value]);

  /** Coverage sentence for the country currently being edited. */
  const coverageFor = (countryCode: string): string | null => {
    const dataset = LOCATION_DATASETS.find((entry) => entry.country.code === countryCode);
    return dataset ? describeCoverage(dataset) : null;
  };

  const loadStates = useCallback(async (countryCode: string) => {
    setLoading(true);
    try {
      const list = await getStates(countryCode);
      setStates(
        list.map((state) => ({
          key: state.code,
          label: state.name,
          subtitle: state.cityCount > 0 ? `${state.cityCount} opciones` : undefined,
        })),
      );
      setSourceNote(coverageFor(countryCode));
      setError(null);
    } catch (cause) {
      setStates([]);
      setError(describeFailure(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCities = useCallback(async (stateCode: string) => {
    setLoading(true);
    try {
      const list = await getCities(stateCode);
      // The full list is passed through: the modal filters as the user types, so
      // truncating here would hide municipalities that a search could find.
      setCities(list.map((city) => ({ key: city.code, label: city.name })));
      setError(null);
    } catch (cause) {
      setCities([]);
      setError(describeFailure(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  const openCountries = useCallback(async () => {
    setStep('country');
    setError(null);
    setLoading(true);
    try {
      const list = await getCountries();
      setCountryOptions(list);
      setCountries(
        list.map((country) => ({
          key: country.code,
          label: country.name,
          subtitle:
            country.coverage === 'COMPLETE_OFFICIAL'
              ? 'Catálogo oficial completo'
              : 'Solo ciudades principales',
        })),
      );
      setSourceNote(
        isRemoteSource()
          ? 'Fuente remota configurada (EXPO_PUBLIC_LOCATIONS_API_URL).'
          : `Dataset local ${getDatasetVersion()}.`,
      );
    } catch (cause) {
      setCountries([]);
      setError(describeFailure(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  const selectCountry = async (item: PickerItem) => {
    const country = countryOptions.find((entry) => entry.code === item.key) ??
      // Only reachable if the list came from a remote source that stopped
      // answering mid-flow; keep the user's choice instead of dropping it.
      { code: item.key, name: item.label, coverage: 'PRINCIPAL_CITIES' as const };
    setStep('state');
    // Choosing a country invalidates everything below it.
    setSelection(null);
    onChange(null);
    setCities([]);
    await loadStates(country.code);
    setSelection({
      country,
      state: { code: '', name: '', cityCount: 0 },
      city: { code: '', name: '' },
    });
  };

  const selectState = async (item: PickerItem) => {
    if (!selection?.country) return;
    setStep('city');
    setCities([]);
    onChange(null);
    await loadCities(item.key);
    setSelection({
      country: selection.country,
      state: { code: item.key, name: item.label, cityCount: 0 },
      city: { code: '', name: '' },
    });
  };

  const selectCity = (item: PickerItem) => {
    if (!selection?.country || !selection.state.code) return;
    const next: LocationSelection = {
      country: selection.country,
      state: selection.state,
      city: { code: item.key, name: item.label },
    };
    setSelection(next);
    onChange(next);
    setStep(null);
    setError(null);
  };

  const close = () => {
    setStep(null);
    setError(null);
  };

  const countryPicked = Boolean(selection?.country);
  const statePicked = Boolean(selection?.state?.code);

  return (
    <View style={styles.container}>
      <StepButton
        index={1}
        label="País"
        value={selection?.country.name}
        enabled={!disabled}
        onPress={() => void openCountries()}
      />
      <StepButton
        index={2}
        label="Estado"
        value={selection?.state?.name}
        enabled={!disabled && countryPicked}
        hint={countryPicked ? undefined : 'Elige primero el país'}
        onPress={() => {
          if (!selection?.country) return;
          setStep('state');
          void loadStates(selection.country.code);
        }}
      />
      <StepButton
        index={3}
        label="Ciudad"
        value={selection?.city?.name}
        enabled={!disabled && statePicked}
        hint={statePicked ? undefined : 'Elige primero el estado'}
        onPress={() => {
          if (!selection?.state.code) return;
          setStep('city');
          void loadCities(selection.state.code);
        }}
      />

      {selection?.country && selection.state.code && selection.city.code ? (
        <View style={styles.pathBox}>
          <Ionicons name="navigate" size={14} color={colors.primary} />
          <Text style={styles.path} numberOfLines={2}>
            {formatSelectionPath(selection)}
          </Text>
        </View>
      ) : null}

      <SearchablePickerModal
        visible={step === 'country'}
        title="País"
        searchPlaceholder="Buscar país"
        helper={sourceNote}
        items={countries}
        loading={loading}
        error={error}
        selectedKey={selection?.country.code}
        onSelect={(item) => void selectCountry(item)}
        onClose={close}
      />
      <SearchablePickerModal
        visible={step === 'state'}
        title={`Estado en ${selection?.country.name ?? ''}`}
        searchPlaceholder="Buscar estado"
        helper={sourceNote}
        items={states}
        loading={loading}
        error={error}
        selectedKey={selection?.state?.code}
        onSelect={(item) => void selectState(item)}
        onClose={close}
      />
      <SearchablePickerModal
        visible={step === 'city'}
        title={`Ciudad en ${selection?.state.name ?? ''}`}
        searchPlaceholder="Buscar ciudad"
        helper={sourceNote ?? 'Elige el municipio o ciudad que usas como ubicación habitual.'}
        items={cities}
        loading={loading}
        error={error}
        emptyLabel="Sin resultados para esta búsqueda"
        selectedKey={selection?.city?.code}
        onSelect={selectCity}
        onClose={close}
      />
    </View>
  );
}

function describeFailure(cause: unknown): string {
  if (cause instanceof LocationsUnavailableError) return cause.message;
  return 'No se pudo cargar la lista de ubicaciones. Inténtalo de nuevo.';
}

interface StepButtonProps {
  readonly index: number;
  readonly label: string;
  readonly value?: string;
  readonly enabled: boolean;
  readonly hint?: string;
  readonly onPress: () => void;
}

function StepButton({ index, label, value, enabled, hint, onPress }: StepButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.step, enabled && styles.stepEnabled, value && styles.stepFilled]}
      onPress={onPress}
      disabled={!enabled}
      activeOpacity={0.8}
      accessibilityLabel={`${label}${value ? `: ${value}` : ''}`}
      accessibilityState={{ disabled: !enabled }}
    >
      <View style={[styles.badge, enabled && styles.badgeEnabled]}>
        <Text style={[styles.badgeText, enabled && styles.badgeTextEnabled]}>{index}</Text>
      </View>
      <View style={styles.stepText}>
        <Text style={styles.stepLabel}>{label}</Text>
        <Text style={value ? styles.stepValue : styles.stepPlaceholder}>
          {value ?? hint ?? 'Sin elegir'}
        </Text>
      </View>
      {enabled ? (
        <Ionicons name="chevron-down" size={18} color={colors.textTertiary} />
      ) : (
        <Ionicons name="lock-closed" size={14} color={colors.textTertiary} />
      )}
    </TouchableOpacity>
  );
}

/**
 * Encodes the selection for the backend's two text columns:
 * `homeCountry` = ISO country code, `homeCity` = "<stateCode>|<cityCode>".
 * Returns null while the selection is incomplete.
 */
export function encodeSelection(selection: LocationSelection | null): {
  homeCountry: string;
  homeCity: string;
} | null {
  if (!selection?.country.code || !selection.state.code || !selection.city.code) return null;
  return {
    homeCountry: selection.country.code,
    homeCity: encodeCityRef(selection.state.code, selection.city.code),
  };
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    opacity: 0.6,
  },
  stepEnabled: { opacity: 1 },
  stepFilled: { borderColor: colors.primaryMuted },
  badge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHover,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeEnabled: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  badgeText: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    color: colors.textTertiary,
  },
  badgeTextEnabled: { color: colors.primary },
  stepText: { flex: 1 },
  stepLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
  },
  stepValue: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.lg,
    color: colors.textPrimary,
    marginTop: 2,
  },
  stepPlaceholder: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    color: colors.textTertiary,
    marginTop: 2,
  },
  pathBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
    padding: spacing.md,
  },
  path: {
    flex: 1,
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.sm,
    color: colors.primary,
  },
});
