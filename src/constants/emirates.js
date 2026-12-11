import { pickLocalizedText } from '../i18n';
export const UAE_EMIRATES = [
  { name: 'Dubai', nameAr: 'دبي', defaultCity: 'Dubai', defaultCityAr: 'دبي' },
  {
    name: 'Abu Dhabi',
    nameAr: 'أبوظبي',
    defaultCity: 'Abu Dhabi',
    defaultCityAr: 'أبوظبي',
  },
  {
    name: 'Sharjah',
    nameAr: 'الشارقة',
    defaultCity: 'Sharjah',
    defaultCityAr: 'الشارقة',
  },
  {
    name: 'Ajman',
    nameAr: 'عجمان',
    defaultCity: 'Ajman',
    defaultCityAr: 'عجمان',
  },
  {
    name: 'Umm Al Quwain',
    nameAr: 'أم القيوين',
    defaultCity: 'Umm Al Quwain',
    defaultCityAr: 'أم القيوين',
  },
  {
    name: 'Ras Al Khaimah',
    nameAr: 'رأس الخيمة',
    defaultCity: 'Ras Al Khaimah',
    defaultCityAr: 'رأس الخيمة',
  },
  {
    name: 'Fujairah',
    nameAr: 'الفجيرة',
    defaultCity: 'Fujairah',
    defaultCityAr: 'الفجيرة',
  },
];
export function matchEmirate(raw) {
  if (!raw) {
    return undefined;
  }
  const normalized = raw.trim().toLowerCase();
  return UAE_EMIRATES.find(
    item =>
      normalized === item.name.toLowerCase() ||
      normalized.includes(item.name.toLowerCase()) ||
      normalized === item.nameAr,
  );
}
export function getLocalizedEmirateName(raw, lang) {
  if (!raw) {
    return '';
  }
  const matched = matchEmirate(raw);
  if (matched) {
    return pickLocalizedText(matched.name, matched.nameAr, lang, raw);
  }
  return raw;
}
