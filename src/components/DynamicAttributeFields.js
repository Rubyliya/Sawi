import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle, normalizeAppLanguage } from '../i18n';
import { fonts, palette } from '../theme';
import { Checkbox } from './AuthControls';
import { ChevronDownIcon, CloseIcon } from './HomeIcons';
import { CheckMarkIcon } from './PostIcons';

export function getAttributeLabel(attr, lang = 'en') {
  if (!attr) {
    return '';
  }
  const activeLang = normalizeAppLanguage(lang);
  if (typeof attr.label === 'string' && attr.label.trim()) {
    return attr.label.trim();
  }
  const localized =
    activeLang === 'ar'
      ? attr.label_ar || attr.label_en
      : attr.label_en || attr.label_ar;
  if (typeof localized === 'string' && localized.trim()) {
    return localized.trim();
  }
  return String(attr.field_name || '');
}

export function getOptionDisplayLabel(option, lang = 'en') {
  if (!option) {
    return '';
  }
  const activeLang = normalizeAppLanguage(lang);
  if (typeof option.value === 'string' && option.value.trim()) {
    return option.value.trim();
  }
  const localized =
    activeLang === 'ar'
      ? option.value_ar || option.value_en
      : option.value_en || option.value_ar;
  return typeof localized === 'string' ? localized.trim() : '';
}

export function getOptionApiValue(option) {
  if (!option) {
    return '';
  }
  if (typeof option.value_en === 'string' && option.value_en.trim() !== '') {
    return option.value_en;
  }
  if (typeof option.value === 'string') {
    return option.value;
  }
  return '';
}

export function initializeAttributeValues(attributes, prevValues = {}) {
  const next = {};
  if (!Array.isArray(attributes)) {
    return next;
  }
  for (const attr of attributes) {
    const key = attr?.field_name;
    if (!key) {
      continue;
    }
    const existing = prevValues[key];
    if (attr.field_type === 'boolean') {
      next[key] = typeof existing === 'boolean' ? existing : false;
    } else if (attr.field_type === 'multiselect') {
      next[key] = Array.isArray(existing) ? existing : [];
    } else {
      next[key] =
        existing !== undefined && existing !== null ? String(existing) : '';
    }
  }
  return next;
}

export function validateDynamicAttributes(attributes, values, t, lang = 'en') {
  if (!Array.isArray(attributes)) {
    return { valid: true };
  }
  for (const attr of attributes) {
    const key = attr?.field_name;
    if (!key) {
      continue;
    }
    const label = getAttributeLabel(attr, lang);
    const val = values?.[key];
    const isRequired = Boolean(attr.is_required);

    if (attr.field_type === 'boolean') {
      if (isRequired && typeof val !== 'boolean') {
        return {
          valid: false,
          fieldName: key,
          message: t('post.requiredAttributeError', { field: label }),
        };
      }
      continue;
    }

    if (attr.field_type === 'multiselect') {
      if (isRequired && (!Array.isArray(val) || val.length === 0)) {
        return {
          valid: false,
          fieldName: key,
          message: t('post.requiredAttributeError', { field: label }),
        };
      }
      continue;
    }

    const strVal = val !== undefined && val !== null ? String(val).trim() : '';
    if (isRequired && !strVal) {
      return {
        valid: false,
        fieldName: key,
        message: t('post.requiredAttributeError', { field: label }),
      };
    }

    if (attr.field_type === 'number' && strVal) {
      const parsed = Number(strVal);
      if (!Number.isFinite(parsed)) {
        return {
          valid: false,
          fieldName: key,
          message: t('post.invalidNumberAttributeError', { field: label }),
        };
      }
    }
  }
  return { valid: true };
}

export function buildAttributesPayload(attributes, values) {
  const payload = {};
  if (!Array.isArray(attributes)) {
    return payload;
  }
  for (const attr of attributes) {
    const key = attr?.field_name;
    if (!key) {
      continue;
    }
    const raw = values?.[key];

    if (attr.field_type === 'boolean') {
      payload[key] = Boolean(raw);
      continue;
    }

    if (attr.field_type === 'multiselect') {
      if (Array.isArray(raw) && raw.length > 0) {
        payload[key] = raw;
      }
      continue;
    }

    const strVal = raw !== undefined && raw !== null ? String(raw).trim() : '';
    if (!strVal) {
      continue;
    }

    if (attr.field_type === 'number') {
      const parsed = Number(strVal);
      if (Number.isFinite(parsed)) {
        payload[key] = parsed;
      }
      continue;
    }

    payload[key] = strVal;
  }
  return payload;
}

export function formatAttributeSummaryValue(attr, value, t, lang = 'en') {
  if (!attr) {
    return '';
  }
  if (attr.field_type === 'boolean') {
    return value ? t('post.yes') : t('post.no');
  }
  if (attr.field_type === 'multiselect') {
    if (!Array.isArray(value) || value.length === 0) {
      return '';
    }
    const options = Array.isArray(attr.options) ? attr.options : [];
    return value
      .map(v => {
        const matched = options.find(opt => getOptionApiValue(opt) === v);
        return matched ? getOptionDisplayLabel(matched, lang) : v;
      })
      .join(', ');
  }
  const strVal =
    value !== undefined && value !== null ? String(value).trim() : '';
  if (!strVal) {
    return '';
  }
  if (attr.field_type === 'select' || attr.field_type === 'radio') {
    const options = Array.isArray(attr.options) ? attr.options : [];
    const matched = options.find(opt => getOptionApiValue(opt) === strVal);
    return matched ? getOptionDisplayLabel(matched, lang) : strVal;
  }
  if (attr.field_type === 'number') {
    const unit = typeof attr.unit === 'string' ? attr.unit.trim() : '';
    return unit ? `${strVal} ${unit}` : strVal;
  }
  return strVal;
}

function sanitizeNumberInput(text) {
  const cleaned = text.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) {
    return cleaned;
  }
  return (
    cleaned.slice(0, firstDot + 1) +
    cleaned.slice(firstDot + 1).replace(/\./g, '')
  );
}

export default function DynamicAttributeFields({
  attributes,
  values,
  onChangeValue,
  mode,
  colors,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const [openSelectAttr, setOpenSelectAttr] = useState(null);

  const selectedGold = mode === 'dark' ? palette.goldLight : palette.gold;
  const chipIdleBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.28)' : 'rgba(12,13,13,0.22)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const booleanCardBg =
    mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,13,13,0.03)';
  const booleanCardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const unitBg =
    mode === 'dark' ? 'rgba(12,13,13,0.07)' : 'rgba(12,13,13,0.06)';
  const sheetBg = mode === 'dark' ? '#161414' : colors.background;
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.08)';

  const openSelectOptions = useMemo(
    () =>
      Array.isArray(openSelectAttr?.options) ? openSelectAttr.options : [],
    [openSelectAttr],
  );

  if (!Array.isArray(attributes) || attributes.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {attributes.map(attr => {
        const key = attr.field_name;
        const label = getAttributeLabel(attr, activeLang);
        const isRequired = Boolean(attr.is_required);
        const placeholder =
          typeof attr.placeholder === 'string' && attr.placeholder.trim()
            ? attr.placeholder.trim()
            : '';
        const unit =
          typeof attr.unit === 'string' && attr.unit.trim()
            ? attr.unit.trim()
            : '';
        const options = Array.isArray(attr.options) ? attr.options : [];
        const currentValue = values?.[key];

        if (attr.field_type === 'boolean') {
          const boolVal = Boolean(currentValue);
          return (
            <View
              key={String(attr.id ?? key)}
              style={[
                styles.booleanRow,
                {
                  backgroundColor: booleanCardBg,
                  borderColor: booleanCardBorder,
                },
              ]}
            >
              <Text style={[styles.booleanLabel, { color: colors.text }]}>
                {label}
                {isRequired && <Text style={styles.requiredMark}> *</Text>}
              </Text>
              <View style={styles.booleanControl}>
                <Text style={[styles.booleanStateText, { color: subtleColor }]}>
                  {boolVal ? t('post.yes') : t('post.no')}
                </Text>
                <Switch
                  value={boolVal}
                  onValueChange={nextVal => onChangeValue(key, nextVal)}
                  accessibilityLabel={label}
                  trackColor={{
                    false:
                      mode === 'dark'
                        ? 'rgba(255,255,255,0.22)'
                        : 'rgba(12,13,13,0.2)',
                    true: selectedGold,
                  }}
                  thumbColor={palette.white}
                />
              </View>
            </View>
          );
        }

        if (attr.field_type === 'radio') {
          return (
            <View key={String(attr.id ?? key)} style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>
                {label}
                {isRequired && <Text style={styles.requiredMark}> *</Text>}
              </Text>
              <View style={styles.pillsWrap}>
                {options.map(opt => {
                  const apiVal = getOptionApiValue(opt);
                  const displayVal = getOptionDisplayLabel(opt, activeLang);
                  const isSelected = currentValue === apiVal;
                  return (
                    <Pressable
                      key={String(opt.id ?? apiVal)}
                      onPress={() => onChangeValue(key, apiVal)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                      accessibilityLabel={`${label} ${displayVal}`}
                      style={[
                        styles.radioPill,
                        isSelected
                          ? {
                              backgroundColor: selectedGold,
                              borderColor: selectedGold,
                            }
                          : [
                              styles.radioPillIdle,
                              {
                                borderColor: chipIdleBorder,
                              },
                            ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.radioPillText,
                          { color: isSelected ? palette.ink : colors.text },
                        ]}
                      >
                        {displayVal}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }

        if (attr.field_type === 'select') {
          const matchedOption = options.find(
            opt => getOptionApiValue(opt) === currentValue,
          );
          const displaySelected = matchedOption
            ? getOptionDisplayLabel(matchedOption, activeLang)
            : '';
          const selectPlaceholder =
            placeholder || t('post.selectOptionPlaceholder', { label });

          return (
            <View key={String(attr.id ?? key)} style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>
                {label}
                {isRequired && <Text style={styles.requiredMark}> *</Text>}
              </Text>
              <Pressable
                onPress={() => setOpenSelectAttr(attr)}
                accessibilityRole="button"
                accessibilityLabel={label}
                style={({ pressed }) => [
                  styles.inputBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.selectText,
                    {
                      color: displaySelected
                        ? colors.inputText
                        : colors.placeholder,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {displaySelected || selectPlaceholder}
                </Text>
                <ChevronDownIcon color={colors.placeholder} size={18} />
              </Pressable>
            </View>
          );
        }

        if (attr.field_type === 'multiselect') {
          const selectedArr = Array.isArray(currentValue) ? currentValue : [];
          return (
            <View key={String(attr.id ?? key)} style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>
                {label}
                {isRequired && <Text style={styles.requiredMark}> *</Text>}
              </Text>
              <View style={styles.multiselectList}>
                {options.map(opt => {
                  const apiVal = getOptionApiValue(opt);
                  const displayVal = getOptionDisplayLabel(opt, activeLang);
                  const checked = selectedArr.includes(apiVal);
                  const toggleMultiselectOption = nextChecked => {
                    onChangeValue(key, prevVal => {
                      const prevArr = Array.isArray(prevVal) ? prevVal : [];
                      if (nextChecked) {
                        return prevArr.includes(apiVal)
                          ? prevArr
                          : [...prevArr, apiVal];
                      }
                      return prevArr.filter(item => item !== apiVal);
                    });
                  };
                  return (
                    <Checkbox
                      key={String(opt.id ?? apiVal)}
                      checked={checked}
                      onChange={toggleMultiselectOption}
                      mode={mode}
                      colors={colors}
                      gap={10}
                      accessibilityLabel={`${label} ${displayVal}`}
                    >
                      <Pressable onPress={() => toggleMultiselectOption(!checked)}>
                        <Text
                          style={[
                            styles.checkboxLabel,
                            { color: colors.text },
                          ]}
                        >
                          {displayVal}
                        </Text>
                      </Pressable>
                    </Checkbox>
                  );
                })}
              </View>
            </View>
          );
        }

        if (attr.field_type === 'number') {
          return (
            <View key={String(attr.id ?? key)} style={styles.field}>
              <Text style={[styles.label, { color: colors.text }]}>
                {label}
                {isRequired && <Text style={styles.requiredMark}> *</Text>}
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  value={currentValue !== undefined ? String(currentValue) : ''}
                  onChangeText={text =>
                    onChangeValue(key, sanitizeNumberInput(text))
                  }
                  placeholder={placeholder}
                  placeholderTextColor={colors.placeholder}
                  keyboardType="numeric"
                  accessibilityLabel={label}
                  style={[styles.input, { color: colors.inputText }]}
                />
                {!!unit && (
                  <View style={[styles.unitBadge, { backgroundColor: unitBg }]}>
                    <Text style={[styles.unitText, { color: colors.inputText }]}>
                      {unit}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        }

        return (
          <View key={String(attr.id ?? key)} style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              {label}
              {isRequired && <Text style={styles.requiredMark}> *</Text>}
            </Text>
            <View
              style={[
                styles.inputBox,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.inputBorder,
                },
              ]}
            >
              <TextInput
                value={currentValue !== undefined ? String(currentValue) : ''}
                onChangeText={text => onChangeValue(key, text)}
                placeholder={placeholder}
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={label}
                style={[styles.input, { color: colors.inputText }]}
              />
            </View>
          </View>
        );
      })}

      <Modal
        visible={!!openSelectAttr}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOpenSelectAttr(null)}
      >
        <View style={[styles.modalBackdrop, getDirectionStyle(isRtl)]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpenSelectAttr(null)}
            accessibilityLabel={t('common.close')}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: sheetBg,
                borderColor: booleanCardBorder,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: dividerColor }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {openSelectAttr ? getAttributeLabel(openSelectAttr, activeLang) : ''}
              </Text>
              <Pressable
                onPress={() => setOpenSelectAttr(null)}
                accessibilityRole="button"
                accessibilityLabel={t('common.close')}
                hitSlop={8}
              >
                <CloseIcon color={colors.text} size={20} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.modalScroll}
              showsVerticalScrollIndicator={false}
            >
              {openSelectOptions.map(opt => {
                const apiVal = getOptionApiValue(opt);
                const displayVal = getOptionDisplayLabel(opt, activeLang);
                const isSelected =
                  openSelectAttr &&
                  values?.[openSelectAttr.field_name] === apiVal;
                return (
                  <Pressable
                    key={String(opt.id ?? apiVal)}
                    onPress={() => {
                      if (openSelectAttr) {
                        onChangeValue(openSelectAttr.field_name, apiVal);
                      }
                      setOpenSelectAttr(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${displayVal}`}
                    style={({ pressed }) => [
                      styles.optionRow,
                      {
                        borderBottomColor: dividerColor,
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        {
                          color: isSelected ? colors.link : colors.text,
                        },
                      ]}
                    >
                      {displayVal}
                    </Text>
                    {isSelected && (
                      <CheckMarkIcon color={colors.link} size={18} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  requiredMark: {
    color: '#E55353',
  },
  inputBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  selectText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  unitBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  unitText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
  },
  pillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  radioPill: {
    minWidth: 74,
    paddingHorizontal: 18,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioPillIdle: {
    backgroundColor: 'transparent',
  },
  radioPillText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
  },
  booleanRow: {
    minHeight: 50,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  booleanLabel: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  booleanControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  booleanStateText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  multiselectList: {
    gap: 10,
    paddingTop: 2,
  },
  checkboxLabel: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '65%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingTop: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontFamily: fonts.heading,
    fontSize: 17,
  },
  modalScroll: {
    paddingHorizontal: 18,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  optionText: {
    fontFamily: fonts.regular,
    fontSize: 15.5,
  },
});
