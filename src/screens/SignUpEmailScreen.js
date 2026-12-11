import React, { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import {
  FooterPrompt,
  InputField,
  PrimaryButton,
} from '../components/AuthControls';
import { authColors, fonts } from '../theme';
import { registerEmailValidation } from '../services/api/AuthApi';
import { useScreenError } from '../hooks/useScreenError';
import { setSignUpEmail } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store';
import { validateEmailAddress } from '../utils/validation';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
import MailIcon from '../assets/auth/mail.svg';
/** @param {{ initialEmail?: string, onSendCode?: (email?: string) => void, onLogin?: () => void }} props */
export default function SignUpEmailScreen({
  initialEmail,
  onSendCode,
  onLogin,
}) {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const storedSignUpEmail = useAppSelector(state => state.auth.signUpEmail);
  const [email, setEmail] = useState(initialEmail ?? storedSignUpEmail);
  const [loading, setLoading] = useState(false);
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('auth.emailVerificationErrorTitle'));
  const handleSubmit = async () => {
    if (loading) {
      return;
    }
    const emailError = validateEmailAddress(email);
    if (emailError) {
      showError(emailError);
      return;
    }
    const trimmed = email.trim();
    clearError();
    setLoading(true);
    try {
      const response = await registerEmailValidation({ email: trimmed });
      if (response?.success === false) {
        showApiResponseError(response, t('auth.unableVerifyEmail'));
        return;
      }
      dispatch(setSignUpEmail(trimmed));
      onSendCode?.(trimmed);
    } catch (err) {
      showApiError(err, t('auth.unableVerifyEmail'));
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title={t('auth.verifyEmailTitle')}
      subtitle={t('auth.verifyEmailSubtitle')}
    >
      <View style={styles.form}>
        <InputField
          label={t('auth.emailLabel')}
          icon={{ Icon: MailIcon, width: 16.125, height: 13.875 }}
          colors={colors}
          value={email}
          onChangeText={text => {
            setEmail(text);
            clearError();
          }}
          placeholder={t('auth.emailPlaceholder')}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          editable={!loading}
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={t('auth.sendCode')}
          colors={colors}
          loading={loading}
          onPress={handleSubmit}
        />
        <FooterPrompt
          prompt={t('auth.alreadyHaveAccount')}
          action={t('auth.loginAction')}
          onPress={onLogin}
          colors={colors}
        />
      </View>
    </AuthLayout>
  );
}
const styles = StyleSheet.create({
  form: {
    marginTop: 28,
    gap: 8,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#E57373',
  },
  actions: {
    marginTop: 24,
    gap: 16,
  },
});
