import i18n from '../../i18n';
import { getApi, patchApi, postApi, postFormApi } from './Client';
import {
  baseURL,
  CREATE_AVATAR,
  CREATE_PROFILE,
  GET_PROFILE,
  UPDATE_PROFILE,
} from './EndPoint';
import { parseApiResponseError } from './errorUtils';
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
export function resolveAvatarUri(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') {
    return null;
  }
  const trimmed = avatarUrl.trim();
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
export function isProfileIncomplete(profile) {
  if (!profile) {
    return true;
  }
  const hasCompletedAt =
    typeof profile.profile_completed_at === 'string' &&
    profile.profile_completed_at.trim().length > 0;
  const hasDisplayName =
    typeof profile.display_name === 'string' &&
    profile.display_name.trim().length > 0;
  return !hasCompletedAt && !hasDisplayName;
}
export const getProfile = async (accessToken, extraConfig = {}) => {
  console.log('getProfile>>>', GET_PROFILE);
  return getApi(GET_PROFILE, authConfig(accessToken, extraConfig));
};
export const createProfile = async (params, accessToken) => {
  console.log('createProfile payload>>>', params);
  return postApi(CREATE_PROFILE, params, authConfig(accessToken));
};
export const updateProfile = async (params, accessToken) => {
  console.log('updateProfile payload>>>', params);
  return patchApi(UPDATE_PROFILE, params, authConfig(accessToken));
};
export const uploadAvatar = async (asset, accessToken) => {
  const formData = new FormData();
  formData.append('image', {
    uri: asset.uri,
    name: asset.fileName || 'avatar.jpg',
    type: asset.type || 'image/jpeg',
  });
  const response = await postFormApi(
    CREATE_AVATAR,
    formData,
    authConfig(accessToken),
  );
  if (response?.success === false) {
    const parsed = parseApiResponseError(
      response,
      i18n.t('apiErrors.unableUploadAvatar'),
    );
    const err = new Error(parsed.message);
    err.response = { data: response };
    throw err;
  }
  const avatarUrl =
    response?.data?.avatar_url ??
    response?.data?.avatarUrl ??
    response?.data?.url ??
    response?.data?.path ??
    response?.avatar_url ??
    response?.avatarUrl ??
    response?.url ??
    response?.path;
  if (!avatarUrl || typeof avatarUrl !== 'string') {
    throw new Error(i18n.t('apiErrors.noAvatarUrl'));
  }
  return { avatarUrl, raw: response };
};
export const checkNeedsProfileSetup = async accessToken => {
  try {
    const silentCfg = {};
    Object.defineProperty(silentCfg, 'showLoader', {
      value: false,
      enumerable: false,
      configurable: true,
    });
    const response = await getProfile(accessToken, silentCfg);
    if (response?.success === false) {
      const code =
        typeof response.error === 'object'
          ? response.error?.code
          : response.code;
      if (code === 'PROFILE_NOT_FOUND' || code === 'NOT_FOUND') {
        return { needsProfile: true, profile: null };
      }
      const parsed = parseApiResponseError(
        response,
        i18n.t('apiErrors.unableVerifyProfile'),
      );
      const err = new Error(parsed.message);
      err.response = { data: response };
      throw err;
    }
    const profile = response?.data ?? null;
    return {
      needsProfile: isProfileIncomplete(profile),
      profile,
    };
  } catch (err) {
    const maybeAxios = err;
    const status = maybeAxios?.response?.status;
    const errorObj = maybeAxios?.response?.data?.error;
    const code =
      typeof errorObj === 'object'
        ? errorObj?.code
        : maybeAxios?.response?.data?.code;
    if (
      status === 404 ||
      code === 'PROFILE_NOT_FOUND' ||
      code === 'NOT_FOUND'
    ) {
      return { needsProfile: true, profile: null };
    }
    throw err;
  }
};
