import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { setAppLanguage } from '../i18n';
import { useAppDispatch, useAppSelector } from '../store';
import { setLanguage } from '../store/authSlice';
import { fonts, palette } from '../theme';
export default function LanguageToggle({ mode, colors, compact = true }) {
  const { i18n } = useTranslation();
  const dispatch = useAppDispatch();
  const storeLang = useAppSelector(state => state.auth.language);
  const currentLang = storeLang || (i18n.language === 'ar' ? 'ar' : 'en');
  const handleSelect = async lang => {
    if (lang === currentLang) {
      return;
    }
    await setAppLanguage(lang);
    dispatch(setLanguage(lang));
  };
  const containerBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const borderColor =
    mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(12,13,13,0.14)';
  return (
    <View
      style={[
        styles.wrap,
        compact ? styles.wrapCompact : styles.wrapFull,
        { backgroundColor: containerBg, borderColor },
      ]}
      accessibilityRole="radiogroup"
      accessibilityLabel="Language selector"
    >
      <Pressable
        onPress={() => handleSelect('en')}
        accessibilityRole="radio"
        accessibilityState={{ selected: currentLang === 'en' }}
        accessibilityLabel="Switch language to English"
        style={[
          styles.option,
          compact ? styles.optionCompact : styles.optionFull,
          currentLang === 'en' && { backgroundColor: colors.primaryBg },
        ]}
      >
        <Text
          style={[
            styles.label,
            {
              color:
                currentLang === 'en'
                  ? colors.primaryText
                  : mode === 'dark'
                  ? palette.white
                  : colors.text,
            },
          ]}
        >
          EN
        </Text>
      </Pressable>

      <Pressable
        onPress={() => handleSelect('ar')}
        accessibilityRole="radio"
        accessibilityState={{ selected: currentLang === 'ar' }}
        accessibilityLabel="Switch language to Arabic"
        style={[
          styles.option,
          compact ? styles.optionCompact : styles.optionFull,
          currentLang === 'ar' && { backgroundColor: colors.primaryBg },
        ]}
      >
        <Text
          style={[
            styles.label,
            {
              color:
                currentLang === 'ar'
                  ? colors.primaryText
                  : mode === 'dark'
                  ? palette.white
                  : colors.text,
            },
          ]}
        >
          العربية
        </Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 999,
    padding: 3,
    gap: 2,
  },
  wrapCompact: {
    alignSelf: 'flex-end',
  },
  wrapFull: {
    alignSelf: 'stretch',
  },
  option: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  optionFull: {
    flex: 1,
    paddingVertical: 9,
  },
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
  },
});
