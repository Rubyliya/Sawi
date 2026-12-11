import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle } from '../i18n';
import { fonts } from '../theme';
import {
  COUNTRIES,
  normalizeLocalPhoneNumber,
  parseInternationalPhone,
} from '../constants/countries';
import CallIcon from '../assets/auth/call.svg';
export default function PhoneInputField({
  label,
  colors,
  country,
  localNumber,
  onChangeCountry,
  onChangeLocalNumber,
  editable = true,
}) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const resolvedLabel = label ?? t('auth.phoneLabel');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState('');
  const filteredCountries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return COUNTRIES;
    }
    return COUNTRIES.filter(
      item =>
        item.name.toLowerCase().includes(query) ||
        item.dialCode.includes(query) ||
        item.code.toLowerCase().includes(query),
    );
  }, [search]);
  const handleTextChange = text => {
    const trimmed = text.trim();
    if (trimmed.startsWith('+')) {
      const parsed = parseInternationalPhone(trimmed);
      if (parsed) {
        onChangeCountry(parsed.country);
        onChangeLocalNumber(parsed.localNumber);
        return;
      }
    }
    onChangeLocalNumber(normalizeLocalPhoneNumber(text, country));
  };
  const handleSelectCountry = item => {
    onChangeCountry(item);
    const clamped = normalizeLocalPhoneNumber(localNumber, item);
    if (clamped !== localNumber) {
      onChangeLocalNumber(clamped);
    }
    setPickerOpen(false);
    setSearch('');
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>
        {resolvedLabel}
      </Text>
      <View
        style={[
          styles.inputBox,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
        ]}
      >
        <View style={styles.iconSlot}>
          <CallIcon width={18} height={18} />
        </View>

        <Pressable
          onPress={() => {
            if (editable) {
              setPickerOpen(true);
            }
          }}
          disabled={!editable}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t('auth.selectCountryCodeA11y')}
          style={styles.countryTrigger}
        >
          <Text style={styles.flag}>{country.flag}</Text>
          <Text style={[styles.dialCode, { color: colors.inputText }]}>
            {country.dialCode}
          </Text>
          <Text style={[styles.chevron, { color: colors.placeholder }]}>▾</Text>
        </Pressable>

        <View style={styles.separator} />

        <TextInput
          value={localNumber}
          onChangeText={handleTextChange}
          placeholder={t('auth.phonePlaceholder')}
          placeholderTextColor={colors.placeholder}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          editable={editable}
          accessibilityLabel={resolvedLabel}
          style={[styles.input, { color: colors.inputText }]}
        />
      </View>

      <Modal
        visible={pickerOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerOpen(false)}
      >
        <View style={[styles.modalBackdrop, getDirectionStyle(isRtl)]}>
          <Pressable
            style={styles.backdropDismiss}
            onPress={() => setPickerOpen(false)}
          />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.background,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {t('auth.selectCountryCode')}
              </Text>
              <Pressable
                onPress={() => setPickerOpen(false)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={t('auth.closeCountryPicker')}
              >
                <Text style={[styles.closeText, { color: colors.link }]}>
                  {t('common.close')}
                </Text>
              </Pressable>
            </View>

            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t('auth.searchCountryPlaceholder')}
                placeholderTextColor={colors.placeholder}
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabel={t('auth.searchCountryA11y')}
                style={[styles.searchInput, { color: colors.inputText }]}
              />
            </View>

            <FlatList
              data={filteredCountries}
              keyExtractor={item => item.code}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const selected = item.code === country.code;
                return (
                  <Pressable
                    onPress={() => handleSelectCountry(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.name} ${item.dialCode}`}
                    style={({ pressed }) => [
                      styles.countryRow,
                      selected && {
                        backgroundColor: colors.primaryBg,
                      },
                      pressed && !selected && styles.countryRowPressed,
                    ]}
                  >
                    <Text style={styles.rowFlag}>{item.flag}</Text>
                    <Text
                      style={[
                        styles.rowName,
                        { color: selected ? colors.primaryText : colors.text },
                      ]}
                      numberOfLines={1}
                    >
                      {item.name}
                    </Text>
                    <Text
                      style={[
                        styles.rowDial,
                        { color: selected ? colors.primaryText : colors.text },
                      ]}
                    >
                      {item.dialCode}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  inputBox: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconSlot: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  flag: {
    fontSize: 16,
  },
  dialCode: {
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  chevron: {
    fontSize: 11,
    marginLeft: 1,
  },
  separator: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(136,142,145,0.28)',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  closeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  searchBox: {
    height: 42,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  searchInput: {
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 0,
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 10,
  },
  countryRowPressed: {
    opacity: 0.7,
  },
  rowFlag: {
    fontSize: 18,
  },
  rowName: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  rowDial: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
});
