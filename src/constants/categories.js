import { pickLocalizedText } from '../i18n';
import { resolveCategoryImageUri } from '../services/api/CategoryApi';
const diningPhoto = require('../assets/onboarding/dining.png');
const carPhoto = require('../assets/onboarding/car.png');
const shopperPhoto = require('../assets/onboarding/shopper.png');
const fallbackCarPhoto = require('../assets/car.png');
const FALLBACK_IMAGES = [diningPhoto, carPhoto, shopperPhoto, fallbackCarPhoto];
function buildImageSource(imageUrl, fallback) {
  const resolvedUri = resolveCategoryImageUri(imageUrl);
  if (!resolvedUri) {
    return fallback;
  }
  if (resolvedUri.includes('ngrok')) {
    return {
      uri: resolvedUri,
      headers: { 'ngrok-skip-browser-warning': 'true' },
    };
  }
  return { uri: resolvedUri };
}
export function mapApiCategories(apiCategories, language = 'en') {
  if (!Array.isArray(apiCategories)) {
    return [];
  }
  return apiCategories.map((cat, idx) => {
    const catFallback = FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length];
    const catNameEn = (cat.name_en || cat.name || 'Category').trim();
    const catNameAr = (cat.name_ar || cat.name || catNameEn).trim();
    const catName =
      language === 'ar'
        ? pickLocalizedText(catNameEn, catNameAr, 'ar', catNameEn)
        : pickLocalizedText(cat.name || catNameEn, catNameAr, 'en', catNameEn);
    const catSlug = (cat.slug || String(cat.id)).trim();
    const rawSubs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
    const subcategories = rawSubs.map((sub, subIdx) => {
      const subFallback =
        FALLBACK_IMAGES[(idx + subIdx) % FALLBACK_IMAGES.length];
      const subNameEn = (sub.name_en || sub.name || 'Subcategory').trim();
      const subNameAr = (sub.name_ar || sub.name || subNameEn).trim();
      const subName =
        language === 'ar'
          ? pickLocalizedText(subNameEn, subNameAr, 'ar', subNameEn)
          : pickLocalizedText(
              sub.name || subNameEn,
              subNameAr,
              'en',
              subNameEn,
            );
      return {
        id: String(sub.id),
        name: subName,
        nameEn: subNameEn,
        nameAr: subNameAr,
        slug: (sub.slug || String(sub.id)).trim(),
        count: typeof sub.listings_count === 'number' ? sub.listings_count : 0,
        image: buildImageSource(sub.image_url, subFallback),
        fallbackImage: subFallback,
      };
    });
    return {
      id: String(cat.id),
      name: catName,
      nameEn: catNameEn,
      nameAr: catNameAr,
      slug: catSlug,
      listingsCount:
        typeof cat.listings_count === 'number' ? cat.listings_count : 0,
      subcategoriesCount:
        typeof cat.subcategories_count === 'number'
          ? cat.subcategories_count
          : subcategories.length,
      image: buildImageSource(cat.image_url, catFallback),
      fallbackImage: catFallback,
      subcategories,
    };
  });
}
export const CATEGORY_LISTINGS = [
  {
    id: 'el-1',
    title: 'Wall Shelves',
    titleAr: 'رفوف حائط',
    price: 'AED 400',
    priceAmount: '400',
    categoryId: 'electronics',
    categoryName: 'Electronics',
    categoryNameAr: 'الإلكترونيات',
    categorySlug: 'electronics',
    subcategoryId: 'clocks-lamps',
    subcategoryName: 'Clocks & Lamps',
    subcategoryNameAr: 'الساعات والمصابيح',
    subcategorySlug: 'clocks-lamps',
    seller: 'Ahmed K.',
    sellerAr: 'أحمد ك.',
    timeAgo: '2h ago',
    timeAgoAr: 'منذ ساعتين',
    image: {
      uri: 'https://images.unsplash.com/photo-1513519245088-02929401503b?auto=format&fit=crop&w=600&q=80',
    },
    fallbackImage: diningPhoto,
  },
  {
    id: 'el-2',
    title: 'Desk Plants',
    titleAr: 'نباتات مكتبية',
    price: 'AED 390',
    priceAmount: '390',
    categoryId: 'electronics',
    categoryName: 'Electronics',
    categoryNameAr: 'الإلكترونيات',
    categorySlug: 'electronics',
    subcategoryId: 'clocks-lamps',
    subcategoryName: 'Clocks & Lamps',
    subcategoryNameAr: 'الساعات والمصابيح',
    subcategorySlug: 'clocks-lamps',
    seller: 'Nadia S.',
    sellerAr: 'نادية س.',
    timeAgo: '3h ago',
    timeAgoAr: 'منذ 3 ساعات',
    image: {
      uri: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=600&q=80',
    },
    fallbackImage: diningPhoto,
  },
  {
    id: 'el-3',
    title: 'Vintage Clock',
    titleAr: 'ساعة كلاسيكية',
    price: 'AED 320',
    priceAmount: '320',
    categoryId: 'electronics',
    categoryName: 'Electronics',
    categoryNameAr: 'الإلكترونيات',
    categorySlug: 'electronics',
    subcategoryId: 'clocks-lamps',
    subcategoryName: 'Clocks & Lamps',
    subcategoryNameAr: 'الساعات والمصابيح',
    subcategorySlug: 'clocks-lamps',
    seller: 'Tariq M.',
    sellerAr: 'طارق م.',
    timeAgo: '4h ago',
    timeAgoAr: 'منذ 4 ساعات',
    image: {
      uri: 'https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?auto=format&fit=crop&w=600&q=80',
    },
    fallbackImage: diningPhoto,
  },
  {
    id: 'el-4',
    title: 'Desk Lamp',
    titleAr: 'مصباح مكتب',
    price: 'AED 100',
    priceAmount: '100',
    categoryId: 'electronics',
    categoryName: 'Electronics',
    categoryNameAr: 'الإلكترونيات',
    categorySlug: 'electronics',
    subcategoryId: 'clocks-lamps',
    subcategoryName: 'Clocks & Lamps',
    subcategoryNameAr: 'الساعات والمصابيح',
    subcategorySlug: 'clocks-lamps',
    seller: 'Layla H.',
    sellerAr: 'ليلى ح.',
    timeAgo: '5h ago',
    timeAgoAr: 'منذ 5 ساعات',
    image: {
      uri: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80',
    },
    fallbackImage: diningPhoto,
  },
];
export function formatCount(value) {
  return value.toLocaleString('en-US');
}
