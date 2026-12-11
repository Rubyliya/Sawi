import { pickLocalizedText } from '../i18n';
import { getLocalizedEmirateName } from './emirates';
export const QUICK_CONFIRM_LOCATIONS = [
  {
    id: 'business-bay',
    name: 'Business Bay',
    nameAr: 'الخليج التجاري',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.1852,
    lng: 55.2636,
  },
  {
    id: 'downtown-dubai',
    name: 'Downtown Dubai',
    nameAr: 'وسط مدينة دبي',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.1972,
    lng: 55.2744,
  },
  {
    id: 'dubai-marina',
    name: 'Dubai Marina',
    nameAr: 'دبي مارينا',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.0805,
    lng: 55.1403,
  },
];
export const POPULAR_AREAS = [
  {
    id: 'jlt',
    name: 'Jumeirah Lakes Towers (JLT)',
    nameAr: 'أبراج بحيرات جميرا (JLT)',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.0694,
    lng: 55.1413,
  },
  {
    id: 'deira',
    name: 'Deira',
    nameAr: 'ديرة',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.2712,
    lng: 55.3274,
  },
  {
    id: 'al-barsha',
    name: 'Al Barsha',
    nameAr: 'البرشاء',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.1124,
    lng: 55.2003,
  },
  ...QUICK_CONFIRM_LOCATIONS,
  {
    id: 'palm-jumeirah',
    name: 'Palm Jumeirah',
    nameAr: 'نخلة جميرا',
    city: 'Dubai',
    cityAr: 'دبي',
    emirate: 'Dubai',
    emirateAr: 'دبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.1124,
    lng: 55.139,
  },
  {
    id: 'al-reem-island',
    name: 'Al Reem Island',
    nameAr: 'جزيرة الريم',
    city: 'Abu Dhabi',
    cityAr: 'أبوظبي',
    emirate: 'Abu Dhabi',
    emirateAr: 'أبوظبي',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 24.4969,
    lng: 54.4071,
  },
  {
    id: 'al-majaz',
    name: 'Al Majaz',
    nameAr: 'المجاز',
    city: 'Sharjah',
    cityAr: 'الشارقة',
    emirate: 'Sharjah',
    emirateAr: 'الشارقة',
    country: 'UAE',
    countryAr: 'الإمارات',
    lat: 25.3274,
    lng: 55.3886,
  },
];
const KNOWN_LOCATIONS = [...POPULAR_AREAS, ...QUICK_CONFIRM_LOCATIONS];
export function getLocalizedLocationName(location, lang) {
  if (!location) {
    return '';
  }
  const matched = KNOWN_LOCATIONS.find(
    item =>
      item.id === location.id ||
      item.name.toLowerCase() === location.name.toLowerCase(),
  );
  return pickLocalizedText(
    location.name,
    location.nameAr ?? matched?.nameAr,
    lang,
    location.name,
  );
}
export function getLocalizedLocationCity(location, lang) {
  if (!location) {
    return '';
  }
  const matched = KNOWN_LOCATIONS.find(
    item =>
      item.id === location.id ||
      item.city.toLowerCase() === location.city.toLowerCase(),
  );
  return (
    pickLocalizedText(
      location.city,
      location.cityAr ?? matched?.cityAr,
      lang,
      location.city,
    ) || getLocalizedEmirateName(location.city, lang)
  );
}
export function getLocalizedLocationCountry(location, lang) {
  if (!location) {
    return '';
  }
  return pickLocalizedText(
    location.country,
    location.countryAr ?? (location.country === 'UAE' ? 'الإمارات' : undefined),
    lang,
    location.country,
  );
}
export function getLocalizedPlaceLabel(raw, lang) {
  if (!raw) {
    return '';
  }
  const normalized = raw.trim().toLowerCase();
  const matchedLoc = KNOWN_LOCATIONS.find(
    item => item.name.toLowerCase() === normalized,
  );
  if (matchedLoc) {
    return pickLocalizedText(matchedLoc.name, matchedLoc.nameAr, lang, raw);
  }
  const matchedCity = KNOWN_LOCATIONS.find(
    item => item.city.toLowerCase() === normalized,
  );
  if (matchedCity) {
    return pickLocalizedText(matchedCity.city, matchedCity.cityAr, lang, raw);
  }
  return getLocalizedEmirateName(raw, lang) || raw;
}
