import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle, normalizeAppLanguage } from '../i18n';
import { fonts, palette } from '../theme';
import { CloseIcon } from './HomeIcons';

export const DEFAULT_FILTERS = {
  minPrice: '',
  maxPrice: '',
  condition: null,
  sortBy: 'newest',
};

export default function FilterModal({
  visible,
  initialFilters = DEFAULT_FILTERS,
  resultsCount,
  mode,
  colors,
  onReset,
  onApply,
  onDismiss,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();

  const [minPrice, setMinPrice] = useState(initialFilters.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || '');
  const [condition, setCondition] = useState(initialFilters.condition ?? null);
  const [sortBy, setSortBy] = useState(initialFilters.sortBy || 'newest');

  useEffect(() => {
    if (visible) {
      setMinPrice(initialFilters.minPrice || '');
      setMaxPrice(initialFilters.maxPrice || '');
      setCondition(initialFilters.condition ?? null);
      setSortBy(initialFilters.sortBy || 'newest');
    }
  }, [initialFilters, visible]);

  const sheetBg = mode === 'dark' ? '#121111' : colors.background;
  const handleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(12,13,13,0.25)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(12,13,13,0.14)';
  const closeBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const outlineBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(12,13,13,0.35)';
  const accentGold = mode === 'dark' ? palette.goldLight : palette.gold;

  const sortOptions = [
    { key: 'newest', label: t('filter.newestFirst') },
    { key: 'nearest', label: t('filter.nearestToMe') },
    { key: 'price_asc', label: t('filter.priceLowToHigh') },
    { key: 'price_desc', label: t('filter.priceHighToLow') },
  ];

  const handleReset = () => {
    setMinPrice('');
    setMaxPrice('');
    setCondition(null);
    setSortBy('newest');
    onReset?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={[styles.backdrop, getDirectionStyle(isRtl)]}>
        <Pressable
          style={styles.dismissArea}
          onPress={onDismiss}
          accessibilityLabel={t('common.close')}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              paddingBottom: Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: handleColor }]} />
          </View>

          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('filter.title')}
            </Text>
            <Pressable
              onPress={onDismiss}
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={[
                styles.closeCircle,
                { backgroundColor: closeBg, borderColor: cardBorder },
              ]}
            >
              <CloseIcon color={colors.text} size={16} />
            </Pressable>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: subtleColor }]}>
              {t('filter.priceRangeAed')}
            </Text>
            <View style={styles.priceRow}>
              <View
                style={[
                  styles.priceBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  value={minPrice}
                  onChangeText={val => setMinPrice(val.replace(/[^0-9]/g, ''))}
                  placeholder={t('filter.min')}
                  placeholderTextColor={colors.placeholder}
                  keyboardType="numeric"
                  accessibilityLabel={t('filter.min')}
                  style={[styles.priceInput, { color: colors.inputText }]}
                />
              </View>
              <Text style={[styles.priceDash, { color: subtleColor }]}>–</Text>
              <View
                style={[
                  styles.priceBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  value={maxPrice}
                  onChangeText={val => setMaxPrice(val.replace(/[^0-9]/g, ''))}
                  placeholder={t('filter.max')}
                  placeholderTextColor={colors.placeholder}
                  keyboardType="numeric"
                  accessibilityLabel={t('filter.max')}
                  style={[styles.priceInput, { color: colors.inputText }]}
                />
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: subtleColor }]}>
              {t('filter.condition')}
            </Text>
            <View style={styles.conditionRow}>
              {[
                { key: 'used', label: t('post.conditionUsed') },
                { key: 'new', label: t('post.conditionNew') },
              ].map(opt => {
                const active = condition === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() =>
                      setCondition(prev => (prev === opt.key ? null : opt.key))
                    }
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={opt.label}
                    style={[
                      styles.conditionPill,
                      active
                        ? {
                            backgroundColor: accentGold,
                            borderColor: accentGold,
                          }
                        : [
                            styles.conditionPillIdle,
                            { borderColor: outlineBorder },
                          ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.conditionText,
                        { color: active ? palette.ink : colors.text },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: subtleColor }]}>
              {t('filter.sortBy')}
            </Text>
            <View style={styles.sortList}>
              {sortOptions.map(opt => {
                const active = sortBy === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setSortBy(opt.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={opt.label}
                    style={styles.sortRow}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        { borderColor: active ? accentGold : subtleColor },
                      ]}
                    >
                      {active && (
                        <View
                          style={[
                            styles.radioInner,
                            { backgroundColor: accentGold },
                          ]}
                        />
                      )}
                    </View>
                    <Text style={[styles.sortText, { color: colors.text }]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.footerRow}>
            <Pressable
              onPress={handleReset}
              accessibilityRole="button"
              accessibilityLabel={t('filter.reset')}
              style={({ pressed }) => [
                styles.resetBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.resetText, { color: colors.text }]}>
                {t('filter.reset')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                onApply?.({
                  minPrice: minPrice.trim(),
                  maxPrice: maxPrice.trim(),
                  condition,
                  sortBy,
                })
              }
              accessibilityRole="button"
              accessibilityLabel={
                typeof resultsCount === 'number'
                  ? t('filter.showResults', { count: resultsCount })
                  : t('filter.showResultsGeneric')
              }
              style={({ pressed }) => [
                styles.applyBtn,
                {
                  backgroundColor: colors.primaryBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[styles.applyText, { color: colors.primaryText }]}
              >
                {typeof resultsCount === 'number'
                  ? t('filter.showResults', { count: resultsCount })
                  : t('filter.showResultsGeneric')}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 10,
    gap: 18,
  },
  handleWrap: {
    alignItems: 'center',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    gap: 10,
  },
  sectionLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  priceBox: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  priceInput: {
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  priceDash: {
    fontFamily: fonts.body,
    fontSize: 16,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  conditionPill: {
    minWidth: 74,
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionPillIdle: {
    backgroundColor: 'transparent',
  },
  conditionText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  sortList: {
    gap: 14,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sortText: {
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  resetBtn: {
    flex: 1,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetText: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
  },
  applyBtn: {
    flex: 1.6,
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
  },
});
