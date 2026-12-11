import React, { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { InputField, PrimaryButton } from '../components/AuthControls';
import { authColors, fonts } from '../theme';
import { resetPassword } from '../services/api/AuthApi';
import { useScreenError } from '../hooks/useScreenError';
import { clearResetState } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store';
import { validatePassword } from '../utils/validation';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
import LockIcon from '../assets/auth/lock.svg';
/** @param {{ resetToken?: string | null, onConfirm?: (pw?: string) => void }} props */
export default function ResetPasswordScreen({ resetToken, onConfirm }) {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const storedResetToken = useAppSelector(state => state.auth.resetToken);
  const resolvedResetToken = resetToken ?? storedResetToken;
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('auth.resetPasswordErrorTitle'));
  const handleConfirm = async () => {
    if (loading) {
      return;
    }
    if (!resolvedResetToken) {
      showError(t('auth.resetSessionExpired'));
      return;
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      showError(passwordError);
      return;
    }
    if (newPassword !== confirmPassword) {
      showError(t('auth.passwordsDoNotMatch'));
      return;
    }
    clearError();
    setLoading(true);
    try {
      const response = await resetPassword({
        resetToken: resolvedResetToken,
        newPassword,
        confirmPassword,
      });
      if (response?.success === false) {
        showApiResponseError(response, t('auth.unableResetPassword'));
        return;
      }
      dispatch(clearResetState());
      onConfirm?.(newPassword);
    } catch (err) {
      showApiError(err, t('auth.unableResetPassword'));
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title={t('auth.resetPasswordTitle')}
      subtitle={t('auth.resetPasswordSubtitle')}
    >
      <View style={styles.form}>
        <InputField
          label={t('auth.newPasswordLabel')}
          icon={{ Icon: LockIcon, width: 18, height: 18 }}
          colors={colors}
          password
          value={newPassword}
          onChangeText={text => {
            setNewPassword(text);
            clearError();
          }}
          placeholder={t('auth.newPasswordPlaceholder')}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!loading}
          returnKeyType="next"
        />
        <InputField
          label={t('auth.reenterPasswordLabel')}
          icon={{ Icon: LockIcon, width: 18, height: 18 }}
          colors={colors}
          password
          value={confirmPassword}
          onChangeText={text => {
            setConfirmPassword(text);
            clearError();
          }}
          placeholder={t('auth.confirmPasswordPlaceholder')}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleConfirm}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={t('common.confirm')}
          colors={colors}
          loading={loading}
          onPress={handleConfirm}
        />
      </View>
    </AuthLayout>
  );
}
const styles = StyleSheet.create({
  form: {
    marginTop: 28,
    gap: 24,
  },
  error: {
    marginTop: -12,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#E57373',
  },
  actions: {
    marginTop: 24,
  },
});
