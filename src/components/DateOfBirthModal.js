import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle } from '../i18n';
import { PrimaryButton } from './AuthControls';
import { fonts } from '../theme';
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}
function parseInitialDob(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Math.min(12, Math.max(1, Number(match[2])));
    const day = Math.min(
      daysInMonth(year, month),
      Math.max(1, Number(match[3])),
    );
    return { year, month, day };
  }
  return { year: 2000, month: 1, day: 1 };
}
export default function DateOfBirthModal({
  visible,
  value,
  colors,
  onSelect,
  onClose,
}) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const months = t('profile.months', { returnObjects: true });
  const resolvedMonths =
    Array.isArray(months) && months.length === 12 ? months : MONTHS;
  const initial = useMemo(() => parseInitialDob(value), [value]);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [day, setDay] = useState(initial.day);
  useEffect(() => {
    if (visible) {
      const parsed = parseInitialDob(value);
      setYear(parsed.year);
      setMonth(parsed.month);
      setDay(parsed.day);
    }
  }, [visible, value]);
  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const list = [];
    for (let y = currentYear - 13; y >= 1930; y -= 1) {
      list.push(y);
    }
    return list;
  }, [currentYear]);
  const days = useMemo(() => {
    const maxDay = daysInMonth(year, month);
    return Array.from({ length: maxDay }, (_, i) => i + 1);
  }, [year, month]);
  const safeDay = Math.min(day, days.length);
  const handleConfirm = () => {
    const formatted = `${year}-${String(month).padStart(2, '0')}-${String(
      safeDay,
    ).padStart(2, '0')}`;
    onSelect(formatted);
    onClose();
  };
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, getDirectionStyle(isRtl)]}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              paddingBottom: Math.max(20, insets.bottom + 12),
            },
          ]}
        >
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t('profile.dobModalTitle')}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('profile.closeDatePicker')}
            >
              <Text style={[styles.closeText, { color: colors.link }]}>
                {t('common.close')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.columns}>
            <View style={styles.column}>
              <Text style={[styles.colHeader, { color: colors.link }]}>
                {t('profile.day')}
              </Text>
              <FlatList
                data={days}
                keyExtractor={item => String(item)}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const selected = item === safeDay;
                  return (
                    <Pressable
                      onPress={() => setDay(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('profile.day')} ${item}`}
                      style={[
                        styles.optionRow,
                        selected && { backgroundColor: colors.primaryBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: selected ? colors.primaryText : colors.text,
                          },
                        ]}
                      >
                        {String(item).padStart(2, '0')}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>

            <View style={styles.column}>
              <Text style={[styles.colHeader, { color: colors.link }]}>
                {t('profile.month')}
              </Text>
              <FlatList
                data={resolvedMonths.map((label, idx) => ({
                  label,
                  value: idx + 1,
                }))}
                keyExtractor={item => String(item.value)}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const selected = item.value === month;
                  return (
                    <Pressable
                      onPress={() => setMonth(item.value)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('profile.month')} ${item.label}`}
                      style={[
                        styles.optionRow,
                        selected && { backgroundColor: colors.primaryBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: selected ? colors.primaryText : colors.text,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>

            <View style={styles.column}>
              <Text style={[styles.colHeader, { color: colors.link }]}>
                {t('profile.year')}
              </Text>
              <FlatList
                data={years}
                keyExtractor={item => String(item)}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const selected = item === year;
                  return (
                    <Pressable
                      onPress={() => setYear(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('profile.year')} ${item}`}
                      style={[
                        styles.optionRow,
                        selected && { backgroundColor: colors.primaryBg },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          {
                            color: selected ? colors.primaryText : colors.text,
                          },
                        ]}
                      >
                        {item}
                      </Text>
                    </Pressable>
                  );
                }}
              />
            </View>
          </View>

          <PrimaryButton
            label={t('profile.confirmDate')}
            colors={colors}
            onPress={handleConfirm}
          />
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  closeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  columns: {
    flexDirection: 'row',
    gap: 10,
    height: 220,
  },
  column: {
    flex: 1,
    gap: 6,
  },
  colHeader: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    textAlign: 'center',
  },
  optionRow: {
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionText: {
    fontFamily: fonts.regular,
    fontSize: 15,
  },
});
