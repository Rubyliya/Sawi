import { getApi } from './Client';
import { baseURL, GET_ATTRIBUTES, GET_CATEGORIES } from './EndPoint';

export const resolveCategoryImageUri = imageUrl => {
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
};

export const getCategories = async (params = {}, accessToken) => {
  const config = {};
  if (params && Object.keys(params).length > 0) {
    config.params = params;
  }
  if (accessToken) {
    config.headers = { Authorization: `Bearer ${accessToken}` };
  }
  console.log('getCategories params>>>', params);
  return getApi(GET_CATEGORIES, config);
};

export const getCategoryAttributes = async (
  categoryId,
  subcategoryId,
  accessToken,
) => {
  if (categoryId === undefined || categoryId === null || String(categoryId).trim() === '') {
    throw new Error('categoryId is required to fetch category attributes');
  }
  const config = {};
  if (
    subcategoryId !== undefined &&
    subcategoryId !== null &&
    String(subcategoryId).trim() !== ''
  ) {
    config.params = { subcategory_id: subcategoryId };
  }
  if (accessToken) {
    config.headers = { Authorization: `Bearer ${accessToken}` };
  }
  const url = `${GET_ATTRIBUTES}/${encodeURIComponent(String(categoryId).trim())}`;
  console.log('getCategoryAttributes>>>', url, config.params);
  return getApi(url, config);
};
