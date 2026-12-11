import axios from 'axios';
import i18n from '../../i18n';
import { baseURL } from './EndPoint';

let authToken = null;
let loaderCallbacks = null;

export const setAuthToken = token => {
  authToken = token || null;
};

export const getAuthToken = () => authToken;

export const setLoaderCallbacks = callbacks => {
  loaderCallbacks = callbacks || null;
};

async function withLoader(config = {}, requestFn) {
  const shouldTrack = config?.showLoader !== false && Boolean(loaderCallbacks);
  if (shouldTrack) {
    loaderCallbacks.start?.();
  }
  try {
    return await requestFn(config || {});
  } finally {
    if (shouldTrack) {
      loaderCallbacks.stop?.();
    }
  }
}

const defaultHeaders = {
  'Content-Type': 'application/json',
};

if (typeof baseURL === 'string' && baseURL.includes('ngrok')) {
  defaultHeaders['ngrok-skip-browser-warning'] = 'true';
}

const apiClient = axios.create({
  baseURL,
  timeout: 20000,
  headers: defaultHeaders,
});

apiClient.interceptors.request.use(config => {
  if (!config.headers) {
    config.headers = {};
  }
  if (authToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  if (!config.headers['Accept-Language']) {
    config.headers['Accept-Language'] = i18n.language === 'ar' ? 'ar' : 'en';
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    config.headers['Content-Type'] = 'multipart/form-data';
  }
  return config;
});

apiClient.interceptors.response.use(
  response => response,
  error => {
    console.log(
      'Api Error----->',
      error?.config?.url,
      error?.response?.status,
      error?.response?.data ?? error?.message,
    );
    return Promise.reject(error);
  },
);

export const getApi = async (url, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.get(url, axiosConfig);
    console.log('Api----->', url, axiosConfig, res.data);
    return res.data;
  });
};

export const postApi = async (url, data = {}, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.post(url, data, axiosConfig);
    console.log('Api----->', url, data, axiosConfig, res.data);
    return res.data;
  });
};

export const putApi = async (url, data = {}, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.put(url, data, axiosConfig);
    console.log('Api----->', url, data, axiosConfig, res.data);
    return res.data;
  });
};

export const patchApi = async (url, data = {}, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.patch(url, data, axiosConfig);
    console.log('Api----->', url, data, axiosConfig, res.data);
    return res.data;
  });
};

export const deleteApi = async (url, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.delete(url, axiosConfig);
    console.log('Api----->', url, axiosConfig, res.data);
    return res.data;
  });
};

export const postFormApi = async (url, formData, config = {}) => {
  return withLoader(config, async axiosConfig => {
    const res = await apiClient.post(url, formData, {
      ...axiosConfig,
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(axiosConfig.headers || {}),
      },
    });
    console.log('Api----->', url, '[FormData]', axiosConfig, res.data);
    return res.data;
  });
};
