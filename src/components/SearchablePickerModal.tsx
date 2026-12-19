import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography, shadows } from '../config/theme';

export interface PickerItem {
  readonly key: string;
  readonly label: string;
  /** Optional second line, e.g. the number of cities or a vehicle's details. */
  readonly subtitle?: string;
}

export interface SearchablePickerModalProps {
  readonly visible: boolean;
  readonly title: string;
  readonly searchPlaceholder: string;
  readonly items: readonly PickerItem[];
  readonly onSelect: (item: PickerItem) => void;
  readonly onClose: () => void;
  /** Accent line under the title: coverage, provenance, count. */
  readonly helper?: string | null;
  readonly error?: string | null;
  readonly loading?: boolean;
  readonly emptyLabel?: string;
  readonly selectedKey?: string | null;
  /** When true the list starts filtered (small lists) instead of showing all. */
  readonly searchEnabled?: boolean;
}

/**
 * Modal with a search box over a list, built for a 720x1612 screen: the sheet
 * stops below the status bar, the list scrolls inside a bounded height, and the
 * search field stays pinned above it so nothing is ever hidden behind the
 * keyboard or the footer of the screen underneath.
 */
export function SearchablePickerModal({
  visible,
  title,
  searchPlaceholder,
  items,
  onSelect,
  onClose,
  helper,
  error,
  loading = false,
  emptyLabel = 'Sin resultados',
  selectedKey,
  searchEnabled = true,
}: SearchablePickerModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const needle = query
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!searchEnabled || needle.length === 0) return items;
    return items.filter((item) =>
      `${item.label} ${item.subtitle ?? ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes(needle),
    );
  }, [items, query, searchEnabled]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={close}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            <Pressable onPress={close} hitSlop={12} accessibilityLabel="Cerrar">
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </Pressable>
          </View>

          {helper ? <Text style={styles.helper}>{helper}</Text> : null}

          {searchEnabled ? (
            <View style={styles.searchRow}>
              <Ionicons name="search" size={18} color={colors.textTertiary} />
              <TextInput
                style={styles.searchInput}
                placeholder={searchPlaceholder}
                placeholderTextColor={colors.textTertiary}
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Pressable onPress={() => setQuery('')} hitSlop={12}>
                  <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          {loading ? (
            <View style={styles.centered}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.key}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              contentContainerStyle={styles.listContent}
              ListEmptyComponent={
                <Text style={styles.empty}>
                  {items.length === 0 ? 'Esta lista está vacía en el dataset actual.' : emptyLabel}
                </Text>
              }
              renderItem={({ item }) => {
                const selected = selectedKey === item.key;
                return (
                  <TouchableOpacity
                    style={[styles.row, selected && styles.rowSelected]}
                    onPress={() => {
                      setQuery('');
                      onSelect(item);
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.rowText}>
                      <Text style={styles.rowLabel} numberOfLines={2}>
                        {item.label}
                      </Text>
                      {item.subtitle ? (
                        <Text style={styles.rowSubtitle} numberOfLines={1}>
                          {item.subtitle}
                        </Text>
                      ) : null}
                    </View>
                    {selected ? (
                      <Ionicons name="checkmark" size={20} color={colors.primary} />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    // Leaves room for the bottom inset so the last row is never under the gesture bar.
    paddingBottom: spacing.xxl,
    maxHeight: '88%',
    borderTopWidth: 1,
    borderColor: colors.border,
    ...shadows.lg,
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  title: {
    flex: 1,
    fontFamily: typography.fontFamily.bold,
    fontSize: typography.fontSize.xl,
    color: colors.textPrimary,
  },
  helper: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceHover,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    color: colors.textPrimary,
    fontSize: typography.fontSize.md,
    paddingVertical: spacing.md,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.errorLight,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  errorText: {
    flex: 1,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.sm,
    color: colors.error,
    lineHeight: 18,
  },
  list: { flexGrow: 0 },
  listContent: { paddingBottom: spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.xs,
    backgroundColor: colors.surfaceVariant,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  rowSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  rowText: { flex: 1 },
  rowLabel: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
  },
  rowSubtitle: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.xs,
    color: colors.textTertiary,
    marginTop: 2,
  },
  centered: { paddingVertical: spacing.xxl, alignItems: 'center' },
  empty: {
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.fontSize.md,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingVertical: spacing.xl,
  },
});
