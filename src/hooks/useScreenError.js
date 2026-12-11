import { useCallback, useState } from 'react';
import i18n from '../i18n';
import {
  parseApiError,
  parseApiResponseError,
} from '../services/api/errorUtils';
import { showErrorAlert } from '../store/alertSlice';
import { useAppDispatch } from '../store';
export function useScreenError(defaultTitle) {
  const dispatch = useAppDispatch();
  const [error, setError] = useState('');
  const clearError = useCallback(() => {
    setError(prev => (prev ? '' : prev));
  }, []);
  const showError = useCallback(
    (message, options) => {
      setError(message);
      dispatch(
        showErrorAlert({
          title: options?.title ?? defaultTitle ?? i18n.t('common.error'),
          message,
          code: options?.code ?? null,
        }),
      );
    },
    [defaultTitle, dispatch],
  );
  const showApiResponseError = useCallback(
    (body, fallback) => {
      console.log('API Error Response>>>', body);
      const parsed = parseApiResponseError(body, fallback);
      showError(parsed.message, { code: parsed.code });
    },
    [showError],
  );
  const showApiError = useCallback(
    (err, fallback) => {
      const parsed = parseApiError(err, fallback);
      showError(parsed.message, { code: parsed.code });
    },
    [showError],
  );
  return {
    error,
    clearError,
    showError,
    showApiResponseError,
    showApiError,
  };
}
