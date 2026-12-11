import { createSlice } from '@reduxjs/toolkit';
import i18n from '../i18n';
const initialState = {
  visible: false,
  variant: 'error',
  title: 'Error',
  message: '',
  code: null,
  confirmLabel: 'OK',
};
const alertSlice = createSlice({
  name: 'alert',
  initialState,
  reducers: {
    showAlert(state, action) {
      const variant = action.payload.variant ?? 'error';
      state.visible = true;
      state.variant = variant;
      state.title =
        action.payload.title ||
        (variant === 'success'
          ? i18n.t('common.success')
          : i18n.t('common.error'));
      state.message = action.payload.message;
      state.code = variant === 'error' ? action.payload.code ?? null : null;
      state.confirmLabel = action.payload.confirmLabel || i18n.t('common.ok');
    },
    showErrorAlert(state, action) {
      state.visible = true;
      state.variant = 'error';
      state.title = action.payload.title || i18n.t('common.error');
      state.message = action.payload.message;
      state.code = action.payload.code ?? null;
      state.confirmLabel = action.payload.confirmLabel || i18n.t('common.ok');
    },
    showSuccessAlert(state, action) {
      state.visible = true;
      state.variant = 'success';
      state.title = action.payload.title || i18n.t('common.success');
      state.message = action.payload.message;
      state.code = null;
      state.confirmLabel = action.payload.confirmLabel || i18n.t('common.ok');
    },
    hideAlert(state) {
      state.visible = false;
      state.variant = 'error';
      state.title = 'Error';
      state.message = '';
      state.code = null;
      state.confirmLabel = 'OK';
    },
  },
});
export const { showAlert, showErrorAlert, showSuccessAlert, hideAlert } =
  alertSlice.actions;
export const hideErrorAlert = hideAlert;
export default alertSlice.reducer;
