import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors, spacing, borderRadius, typography } from '../../config/theme';
import { useSettingsStore } from '../../stores/AppStore';
import { vehiclesApi } from '../../infrastructure/api/apiClient';
import { SearchablePickerModal, type PickerItem } from '../../components/SearchablePickerModal';
import {
  BODY_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  VEHICLE_CATALOG_VERSION,
  describeEfficiency,
  fuelTypeFromBackend,
  searchVehicles,
  toBackendFuelType,
  type VehicleEntry,
} from '../../services/vehicles';

const MAX_YEARS_SHOWN = 30;

/**
 * Vehicle search over the bundled catalog of models sold in Mexico. Reached from
 * the onboarding ("Transporte personal") and from Profile.
 *
 * Saving goes through the existing vehicle CRUD: the chosen make/model/year and
 * fuel are stored, and the custom efficiency is persisted as
 * `customEfficiencyKmPerLiter`, which the cost engine prefers over the catalog
 * band. When a vehicle already exists it is updated instead of duplicated.
 */
export default function VehiclePickerScreen() {
  const vehicle = useSettingsStore((state) => state.vehicle);
  const loadVehicles = useSettingsStore((state) => state.loadVehicles);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<VehicleEntry[]>([]);
  const [selected, setSelected] = useState<VehicleEntry | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [customEfficiency, setCustomEfficiency] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setResults(searchVehicles(query));
  }, [query]);

  const openPicker = useCallback(() => {
    setModalVisible(true);
    setError(null);
  }, []);

  const select = (entry: VehicleEntry) => {
    setSelected(entry);
    setYear(entry.yearTo === entry.yearFrom ? entry.yearFrom : entry.yearTo);
    setCustomEfficiency('');
    setModalVisible(false);
    setError(null);
  };

  const years = useMemo(() => {
    if (!selected) return [];
    const first = clampYearToToday(selected.yearTo);
    const last = Math.max(first - MAX_YEARS_SHOWN + 1, selected.yearFrom);
    const list: number[] = [];
    for (let value = first; value >= last; value -= 1) list.push(value);
    return list;
  }, [selected]);

  const save = async () => {
    if (!selected) return;
    if (year === null || year < selected.yearFrom || year > selected.yearTo) {
      setError(`Elige un año entre ${selected.yearFrom} y ${selected.yearTo}.`);
      return;
    }
    const custom = customEfficiency.trim();
    if (custom.length > 0) {
      const parsed = Number(custom.replace(',', '.'));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        setError('El consumo personalizado debe ser un número mayor que cero.');
        return;
      }
    }
    setSaving(true);
    setError(null);
    // The API validates fuelType against GASOLINE|DIESEL|ELECTRIC|HYBRID|LPG, so
    // the Spanish grade is translated here instead of being sent verbatim.
    const fuelType = toBackendFuelType(selected.fuelType);
    const name = `${selected.make} ${selected.model}`;
    const payload = {
      name,
      make: selected.make,
      model: selected.model,
      year,
      fuelType,
      customEfficiencyKmPerLiter: custom.length > 0 ? Number(custom.replace(',', '.')) : null,
    };
    try {
      if (vehicle) {
        await vehiclesApi.update(vehicle.id, payload);
      } else {
        await vehiclesApi.create(payload);
      }
      await loadVehicles();
      router.back();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'No se pudo guardar el vehículo. Inténtalo de nuevo.',
      );
    } finally {
      setSaving(false);
    }
  };

  const customNumber = customEfficiency.trim() ? Number(customEfficiency.replace(',', '.')) : null;
  const currentVehicle = vehicle
    ? (searchVehicles(`${vehicle.make} ${vehicle.model}`)[0] ?? null)
    : null;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={12} accessibilityLabel="Volver">
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mi vehículo</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.help}>
          Busca por marca y modelo entre los vehículos vendidos en México. El consumo que aparece es
          una referencia del segmento, no una medición: puedes escribir el tuyo y tiene prioridad.
        </Text>

        <TouchableOpacity style={styles.searchButton} onPress={openPicker} activeOpacity={0.8}>
          <Ionicons name="search" size={18} color={colors.textPrimary} />
          <Text style={styles.searchButtonText}>
            {selected ? `${selected.make} ${selected.model}` : 'Buscar marca y modelo'}
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </TouchableOpacity>

        {selected ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {selected.make} {selected.model}
            </Text>
            <Text style={styles.cardLine}>
              {BODY_TYPE_LABELS[selected.bodyType]} · {FUEL_TYPE_LABELS[selected.fuelType]} ·
              modelos {selected.yearFrom}–{selected.yearTo}
            </Text>
            <Text style={styles.cardLine}>
              Consumo de referencia: {describeEfficiency(selected, customNumber)}
            </Text>
            <Text style={styles.cardNote}>
              Catálogo {VEHICLE_CATALOG_VERSION}. No es precio en vivo ni medición.
            </Text>
          </View>
        ) : currentVehicle ? (
          <Text style={styles.help}>
            Guardado ahora: {currentVehicle.make} {currentVehicle.model}
            {vehicle?.year ? ` (${vehicle.year})` : ''} ·{' '}
            {FUEL_TYPE_LABELS[fuelTypeFromBackend(vehicle?.fuelType)]}
          </Text>
        ) : null}

        {selected ? (
          <>
            <Text style={styles.label}>Año</Text>
            <View style={styles.chipRow}>
              {years.map((value) => (
                <TouchableOpacity
                  key={value}
                  style={[styles.chip, year === value && styles.chipSelected]}
                  onPress={() => setYear(value)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, year === value && styles.chipTextSelected]}>
                    {value}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Consumo real (km/L), opcional</Text>
            <View style={styles.efficiencyRow}>
              {['', '13', '15', '18'].map((preset) => (
                <TouchableOpacity
                  key={preset || 'none'}
                  style={[styles.chip, customEfficiency === preset && styles.chipSelected]}
                  onPress={() => setCustomEfficiency(preset)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.chipText,
                      customEfficiency === preset && styles.chipTextSelected,
                    ]}
                  >
                    {preset === '' ? 'Usar referencia' : preset}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.help}>
              Si lo conoces, este valor tiene prioridad sobre el consumo de referencia del catálogo.
            </Text>
          </>
        ) : null}

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.saveButton, saving && styles.saveButtonBusy]}
          onPress={() => void save()}
          disabled={saving || !selected}
          activeOpacity={0.85}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Guardando…' : selected ? 'Guardar vehículo' : 'Elige un vehículo'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      <SearchablePickerModal
        visible={modalVisible}
        title="Buscar vehículo"
        searchPlaceholder="Marca y modelo (ej. Versa)"
        helper={`${results.length} de ${searchVehicles('').length} modelos · catálogo ${VEHICLE_CATALOG_VERSION}`}
        items={results.map((entry) => ({
          key: entry.id,
          label: `${entry.make} ${entry.model}`,
          subtitle: `${BODY_TYPE_LABELS[entry.bodyType]} · ${entry.yearFrom}–${entry.yearTo} · ${FUEL_TYPE_LABELS[entry.fuelType]}`,
        }))}
        selectedKey={selected?.id}
        onSelect={(item) => {
          const entry = results.find((candidate) => candidate.id === item.key);
          if (entry) select(entry);
        }}
        onClose={() => setModalVisible(false)}
      />
    </SafeAreaView>
  );
}

/** Keeps the year dropdown inside what a buyer can actually select today. */
function clampYearToToday(yearTo: number): number {
  return Math.min(yearTo, new Date().getFullYear());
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
    fontWeight: typography.fontWeight.semibold,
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
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  searchButtonText: {
    flex: 1,
    color: colors.textPrimary,
    fontFamily: typography.fontFamily.medium,
  },
  card: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.lg,
    fontFamily: typography.fontFamily.medium,
  },
  cardLine: {
    color: colors.textSecondary,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  cardNote: {
    color: colors.textTertiary,
    fontSize: typography.fontSize.xs,
    fontFamily: typography.fontFamily.regular,
  },
  label: {
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    fontFamily: typography.fontFamily.medium,
    marginTop: spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  efficiencyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    minWidth: 64,
    alignItems: 'center',
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { color: colors.textSecondary, fontFamily: typography.fontFamily.medium },
  chipTextSelected: { color: colors.primary },
  error: {
    color: colors.error,
    fontSize: typography.fontSize.sm,
    fontFamily: typography.fontFamily.regular,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveButtonBusy: { opacity: 0.8 },
  saveButtonText: {
    color: colors.textInverse,
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    fontFamily: typography.fontFamily.medium,
  },
});
