import { NativeModules, Platform } from 'react-native';
import {
  deleteApi,
  getApi,
  postApi,
  postFormApi,
  putApi,
} from './Client';
import {
  baseURL,
  CATEGORY_CHIP,
  CREATE_POST,
  DELETE_LISTING,
  FILTER_AND_SORT,
  GET_LISTING,
  GET_LISTING_DETAILS,
  SEARCH,
  UPDATE_LISTING,
  UPDATE_LISTING_IMAGE,
} from './EndPoint';

const diningPhoto = require('../../assets/onboarding/dining.png');

function authConfig(accessToken, extra = {}) {
  const config = extra && typeof extra === 'object' ? { ...extra } : {};
  if (extra && extra.showLoader === false) {
    Object.defineProperty(config, 'showLoader', {
      value: false,
      enumerable: false,
      configurable: true,
    });
  }
  if (accessToken) {
    config.headers = {
      ...(config.headers || {}),
      Authorization: `Bearer ${accessToken}`,
    };
  }
  return config;
}

export function resolveListingImageUri(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return null;
  }
  const trimmed = imageUrl.trim();
  if (!trimmed) {
    return null;
  }
  if (/^(https?:|file:|content:|data:)/i.test(trimmed)) {
    return trimmed;
  }
  const origin = (baseURL || '').replace(/^(https?:\/\/[^/]+).*$/, '$1');
  if (!origin) {
    return trimmed;
  }
  return `${origin}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export function buildListingImageSource(rawImage, fallback = diningPhoto) {
  const candidate =
    typeof rawImage === 'string'
      ? rawImage
      : rawImage?.image_url || rawImage?.url || rawImage?.path || null;
  const resolved = resolveListingImageUri(candidate);
  if (!resolved) {
    return fallback;
  }
  if (resolved.includes('ngrok')) {
    return {
      uri: resolved,
      headers: { 'ngrok-skip-browser-warning': 'true' },
    };
  }
  return { uri: resolved };
}

export function hasListingsPayload(res) {
  if (!res) {
    return false;
  }
  return (
    Array.isArray(res) ||
    Array.isArray(res.listings) ||
    Array.isArray(res.data) ||
    Array.isArray(res.data?.listings) ||
    Array.isArray(res.data?.items) ||
    Array.isArray(res.data?.rows)
  );
}

export function extractListingsArray(res) {
  if (!res) {
    return [];
  }
  if (Array.isArray(res)) {
    return res;
  }
  if (Array.isArray(res.data)) {
    return res.data;
  }
  if (Array.isArray(res.data?.listings)) {
    return res.data.listings;
  }
  if (Array.isArray(res.data?.items)) {
    return res.data.items;
  }
  if (Array.isArray(res.data?.rows)) {
    return res.data.rows;
  }
  if (Array.isArray(res.listings)) {
    return res.listings;
  }
  return [];
}

function isVideoMediaUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }
  return /\.(mp4|mov|m4v|webm|avi|mkv|3gp)(\?.*)?$/i.test(url.trim());
}

function isVideoCandidate(candidate, resolvedUrl) {
  if (candidate && typeof candidate === 'object') {
    if (
      candidate.type === 'video' ||
      candidate.media_type === 'video' ||
      (typeof candidate.mime_type === 'string' &&
        candidate.mime_type.toLowerCase().startsWith('video/'))
    ) {
      return true;
    }
  }
  return isVideoMediaUrl(resolvedUrl);
}

function sortMediaEntries(items) {
  return [...items].sort((a, b) => {
    const orderA =
      a && typeof a === 'object' && a.display_order != null
        ? Number(a.display_order)
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      b && typeof b === 'object' && b.display_order != null
        ? Number(b.display_order)
        : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    const priA = a && typeof a === 'object' && a.is_primary ? 0 : 1;
    const priB = b && typeof b === 'object' && b.is_primary ? 0 : 1;
    return priA - priB;
  });
}

function normalizeMediaItems(raw) {
  const seen = new Set();
  const list = [];

  const pushEntry = (candidate, forcedType = null) => {
    const rawUri =
      typeof candidate === 'string'
        ? candidate
        : candidate?.image_url ||
          candidate?.video_url ||
          candidate?.url ||
          candidate?.path ||
          null;
    const resolved = resolveListingImageUri(rawUri);
    if (!resolved || seen.has(resolved)) {
      return;
    }
    seen.add(resolved);
    const detectedType =
      forcedType || (isVideoCandidate(candidate, resolved) ? 'video' : 'image');
    list.push({
      id: `${detectedType}-${list.length}-${resolved}`,
      type: detectedType,
      uri: resolved,
      source: buildListingImageSource(rawUri, diningPhoto),
      fallback: diningPhoto,
    });
  };

  if (raw.primary_image) {
    pushEntry(raw.primary_image);
  }
  if (Array.isArray(raw.images)) {
    sortMediaEntries(raw.images).forEach(item => pushEntry(item));
  }
  if (Array.isArray(raw.media)) {
    sortMediaEntries(raw.media).forEach(item => pushEntry(item));
  }
  if (raw.image_url) {
    pushEntry(raw.image_url, 'image');
  }
  if (raw.cover_image) {
    pushEntry(raw.cover_image, 'image');
  }
  if (Array.isArray(raw.videos)) {
    raw.videos.forEach(item => pushEntry(item, 'video'));
  }
  if (raw.video_url) {
    pushEntry(raw.video_url, 'video');
  }
  if (raw.video) {
    pushEntry(raw.video, 'video');
  }

  return list;
}

export function mapApiListing(raw) {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const mediaItems = normalizeMediaItems(raw);
  const images =
    Array.isArray(raw.images) && raw.images.length > 0
      ? raw.images
      : mediaItems
          .filter(m => m.type === 'image')
          .map(m => m.uri);
  const firstRawImg =
    raw.primary_image ||
    images[0] ||
    raw.image_url ||
    raw.cover_image ||
    raw.image;
  const imageSource =
    mediaItems[0]?.source || buildListingImageSource(firstRawImg, diningPhoto);
  const hasFullMedia =
    (Array.isArray(raw.images) && raw.images.length > 0) ||
    (Array.isArray(raw.media) && raw.media.length > 0);

  const numericPrice =
    typeof raw.price === 'number'
      ? raw.price
      : Number(String(raw.price ?? raw.price_amount ?? 0).replace(/,/g, ''));
  const priceAmount = Number.isFinite(numericPrice) && numericPrice > 0
    ? numericPrice.toLocaleString('en-US')
    : String(raw.price_amount || raw.price || '0');

  const sellerName =
    raw.seller_display_name ||
    raw.seller?.display_name ||
    raw.seller?.name ||
    raw.user?.display_name ||
    raw.user?.name ||
    raw.seller_name ||
    (typeof raw.seller === 'string' ? raw.seller : null) ||
    'Seller';
  const sellerNameAr =
    raw.seller?.name_ar ||
    raw.seller_name_ar ||
    raw.sellerAr ||
    sellerName;
  const sellerId =
    raw.seller?.id || raw.user?.id || raw.seller_id || raw.user_id || null;
  const rawSellerAvatar =
    raw.seller?.avatar_url || raw.user?.avatar_url || raw.seller_avatar || null;
  const sellerAvatarUrl = resolveListingImageUri(rawSellerAvatar);
  const sellerAvatarSource = sellerAvatarUrl
    ? buildListingImageSource(rawSellerAvatar, null)
    : null;

  const categoryEn =
    raw.category?.name_en ||
    raw.category?.name ||
    raw.category_name_en ||
    raw.category_name ||
    raw.categoryName ||
    '';
  const categoryAr =
    raw.category?.name_ar ||
    raw.category_name_ar ||
    raw.categoryNameAr ||
    categoryEn;
  const subEn =
    raw.subcategory?.name_en ||
    raw.subcategory?.name ||
    raw.subcategory_name_en ||
    raw.subcategory_name ||
    raw.subcategoryName ||
    '';
  const subAr =
    raw.subcategory?.name_ar ||
    raw.subcategory_name_ar ||
    raw.subcategoryNameAr ||
    subEn;

  const categoryLabel = [categoryEn, subEn].filter(Boolean).join(' · ');
  const categoryLabelAr = [categoryAr, subAr].filter(Boolean).join(' · ');

  const photosCount =
    mediaItems.length > 0 ? mediaItems.length : raw.photosCount || 1;
  const title = raw.title_en || raw.title || 'Listing';
  const titleAr = raw.title_ar || raw.titleAr || title;
  const location =
    raw.area_name ||
    raw.location ||
    raw.city ||
    raw.emirate ||
    'Downtown Dubai';

  return {
    id: String(raw.id),
    rawId: raw.id,
    categoryId: raw.category_id ?? raw.category?.id ?? null,
    subcategoryId: raw.subcategory_id ?? raw.subcategory?.id ?? null,
    sellerId: sellerId ? String(sellerId) : undefined,
    seller: sellerName,
    sellerAr: sellerNameAr,
    sellerRating: raw.seller?.rating ?? raw.seller_rating ?? '4.8',
    sellerReviewsCount:
      raw.seller?.reviews_count ?? raw.seller_reviews_count ?? 32,
    sellerAvatarUrl,
    sellerAvatarSource,
    title,
    titleAr,
    description: raw.description || '',
    descriptionAr: raw.description_ar || raw.descriptionAr || raw.description || '',
    price: Number.isFinite(numericPrice) ? numericPrice : 0,
    priceAmount,
    currency: raw.currency || 'AED',
    condition: raw.item_condition || raw.condition || 'used',
    location,
    locationAr: raw.location_ar || raw.locationAr || location,
    emirate: raw.emirate || raw.city || 'Dubai',
    city: raw.city || raw.emirate || 'Dubai',
    areaName: raw.area_name || location,
    address: raw.address || '',
    lat: raw.lat ?? null,
    lng: raw.lng ?? null,
    timeAgo: raw.time_ago || 'Just now',
    timeAgoAr: raw.time_ago_ar || raw.timeAgoAr || 'الآن',
    likes: typeof raw.likes_count === 'number' ? raw.likes_count : raw.likes ?? 0,
    mediaLabel: `1/${photosCount}`,
    photosCount,
    images,
    mediaItems,
    hasFullMedia,
    category: categoryEn || 'For You',
    categoryLabel,
    categoryLabelAr,
    attributes: raw.attributes || {},
    status: raw.status || 'active',
    removalReason: raw.removal_reason || raw.removalReason || null,
    removalReasonAr: raw.removal_reason_ar || raw.removalReasonAr || null,
    image: imageSource,
    fallbackImage: diningPhoto,
  };
}

function cleanParams(params = {}) {
  const out = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      out[k] = v;
    }
  }
  return out;
}

export const getListings = async (params = {}, accessToken) => {
  const cleaned = cleanParams(params);
  const config = authConfig(
    accessToken,
    Object.keys(cleaned).length > 0 ? { params: cleaned } : {},
  );
  console.log('getListings>>>', GET_LISTING, cleaned);
  return getApi(GET_LISTING, config);
};

export const getListingDetails = async (
  listingId,
  accessToken,
  extraConfig = {},
) => {
  const url = `${GET_LISTING_DETAILS}/${encodeURIComponent(String(listingId))}`;
  console.log('getListingDetails>>>', url);
  return getApi(url, authConfig(accessToken, extraConfig));
};

export const createListing = async (payload, accessToken) => {
  console.log('createListing payload>>>', payload);
  return postApi(CREATE_POST, payload, authConfig(accessToken));
};

async function normalizeUploadAsset(asset, idx) {
  let uri = asset?.uri;
  let type = asset?.type || 'image/jpeg';
  const isVideo =
    String(type).toLowerCase().startsWith('video/') || isVideoMediaUrl(uri);
  let name =
    asset?.fileName || (isVideo ? `listing-${idx}.mp4` : `listing-${idx}.jpg`);

  if (
    !isVideo &&
    Platform.OS === 'android' &&
    uri &&
    typeof NativeModules?.SawiImageOrientation?.normalizeOrientation ===
      'function'
  ) {
    try {
      const normalizedUri =
        await NativeModules.SawiImageOrientation.normalizeOrientation(uri);
      if (normalizedUri && normalizedUri !== uri) {
        uri = normalizedUri;
        type = 'image/jpeg';
        name = name.replace(/\.[a-z0-9]+$/i, '') + '.jpg';
      }
    } catch {
      // Keep original asset URI if native normalization is unavailable.
    }
  }

  return { uri, name, type };
}

export const uploadListingImages = async (assets = [], accessToken) => {
  const preparedAssets = await Promise.all(
    assets.map((asset, idx) => normalizeUploadAsset(asset, idx)),
  );
  const formData = new FormData();
  preparedAssets.forEach(item => {
    formData.append('images', item);
  });
  console.log('uploadListingImages count>>>', assets.length);
  const res = await postFormApi(
    UPDATE_LISTING_IMAGE,
    formData,
    authConfig(accessToken),
  );
  const rawList =
    res?.data?.images ??
    res?.data?.urls ??
    (Array.isArray(res?.data) ? res.data : null) ??
    res?.images ??
    res?.urls ??
    (res?.data?.image_url ? [res.data.image_url] : null) ??
    (res?.data?.video_url ? [res.data.video_url] : null) ??
    (res?.data?.url ? [res.data.url] : null) ??
    [];
  const urls = Array.isArray(rawList)
    ? rawList
        .map(item =>
          typeof item === 'string'
            ? item
            : item?.url || item?.image_url || item?.video_url || item?.path || null,
        )
        .filter(Boolean)
    : [];
  return { urls, raw: res };
};

export const updateListing = async (listingId, payload, accessToken) => {
  const url = `${UPDATE_LISTING}/${encodeURIComponent(String(listingId))}`;
  console.log('updateListing>>>', url, payload);
  return putApi(url, payload, authConfig(accessToken));
};

export const deleteListing = async (listingId, accessToken) => {
  const url = `${DELETE_LISTING}/${encodeURIComponent(String(listingId))}`;
  console.log('deleteListing>>>', url);
  return deleteApi(url, authConfig(accessToken));
};

export const searchListings = async (searchText, params = {}, accessToken) => {
  const cleaned = cleanParams({ search: searchText, ...params });
  console.log('searchListings>>>', SEARCH, cleaned);
  return getApi(SEARCH, authConfig(accessToken, { params: cleaned }));
};

export const getListingsByCategory = async (
  categoryId,
  subcategoryId,
  extraParams = {},
  accessToken,
) => {
  const cleaned = cleanParams({
    category_id: categoryId,
    subcategory_id: subcategoryId,
    ...extraParams,
  });
  console.log('getListingsByCategory>>>', CATEGORY_CHIP, cleaned);
  return getApi(
    CATEGORY_CHIP,
    authConfig(
      accessToken,
      Object.keys(cleaned).length > 0 ? { params: cleaned } : {},
    ),
  );
};

export const filterAndSortListings = async (filters = {}, accessToken) => {
  const cleaned = cleanParams(filters);
  console.log('filterAndSortListings>>>', FILTER_AND_SORT, cleaned);
  return getApi(
    FILTER_AND_SORT,
    authConfig(
      accessToken,
      Object.keys(cleaned).length > 0 ? { params: cleaned } : {},
    ),
  );
};
