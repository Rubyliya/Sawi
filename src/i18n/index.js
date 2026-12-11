import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager, StyleSheet } from 'react-native';
import en from './en';
import ar from './ar';
export const resources = {
  en: { translation: en },
  ar: { translation: ar },
};
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    initAsync: false,
    interpolation: {
      escapeValue: false,
    },
  });
} else {
  i18n.addResourceBundle('en', 'translation', en, true, true);
  i18n.addResourceBundle('ar', 'translation', ar, true, true);
}
const directionStyles = StyleSheet.create({
  ltr: { direction: 'ltr' },
  rtl: { direction: 'rtl' },
});
export function getDirectionStyle(isRtl) {
  return isRtl ? directionStyles.rtl : directionStyles.ltr;
}
export function normalizeAppLanguage(lang) {
  return lang === 'ar' ? 'ar' : 'en';
}
export function isArabicLanguage(lang) {
  return normalizeAppLanguage(lang ?? i18n.language) === 'ar';
}
export async function setAppLanguage(lang) {
  const next = normalizeAppLanguage(lang);
  if (i18n.language !== next) {
    await i18n.changeLanguage(next);
  }
  const shouldBeRtl = next === 'ar';
  try {
    I18nManager.allowRTL(true);
    if (I18nManager.isRTL !== shouldBeRtl) {
      I18nManager.forceRTL(shouldBeRtl);
    }
  } catch {
    // Ignore in non-native test environments if unavailable.
  }
  return next;
}
export function pickLocalizedText(enValue, arValue, lang, fallback = '') {
  const activeLang = normalizeAppLanguage(lang ?? i18n.language);
  const preferred =
    activeLang === 'ar'
      ? arValue || enValue || fallback
      : enValue || arValue || fallback;
  return typeof preferred === 'string' ? preferred.trim() : fallback;
}
export default i18n;
