import React, { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import {
  Checkbox,
  FooterPrompt,
  InputField,
  PrimaryButton,
  SocialLogin,
} from '../components/AuthControls';
import { authColors, fonts } from '../theme';
import { login } from '../services/api/AuthApi';
import { checkNeedsProfileSetup } from '../services/api/ProfileApi';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { useScreenError } from '../hooks/useScreenError';
import {
  setAuthSession,
  setNeedsProfileSetup,
  setUserProfile,
} from '../store/authSlice';
import { useAppDispatch } from '../store';
import { validateEmailAddress } from '../utils/validation';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
import AppleLight from '../assets/auth/apple-light.svg';
import AppleDark from '../assets/auth/apple-dark.svg';
import MailIcon from '../assets/auth/mail.svg';
import LockIcon from '../assets/auth/lock.svg';
/** @param {{ onLogin?: (c?: any) => void, onProfileRequired?: () => void, onForgotPassword?: () => void, onSignUp?: () => void, onGoogle?: () => void, onGoogleProfileRequired?: () => void, onApple?: () => void }} props */
export default function LoginScreen({
  onLogin,
  onProfileRequired,
  onForgotPassword,
  onSignUp,
  onGoogle,
  onGoogleProfileRequired,
  onApple,
}) {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('auth.loginErrorTitle'));
  const { googleLoading, handleGoogleSignIn } = useGoogleAuth({
    rememberMe: remember,
    onSuccess: onGoogle,
    onProfileRequired: onGoogleProfileRequired,
    clearError,
    showError,
    showApiResponseError,
    showApiError,
  });
  const isBusy = loading || googleLoading;
  const handleLogin = async () => {
    if (isBusy) {
      return;
    }
    const emailError = validateEmailAddress(email);
    if (emailError) {
      showError(emailError);
      return;
    }
    if (!password) {
      showError(t('auth.enterPassword'));
      return;
    }
    const trimmedEmail = email.trim();
    clearError();
    setLoading(true);
    try {
      const response = await login({
        email: trimmedEmail,
        password,
        rememberMe: remember,
      });
      if (response?.success === false) {
        showApiResponseError(response, t('auth.invalidCredentials'));
        return;
      }
      const sessionData = response?.data ?? response;
      if (sessionData?.accessToken && sessionData?.user) {
        dispatch(
          setAuthSession({
            user: sessionData.user,
            accessToken: sessionData.accessToken,
            refreshToken: sessionData.refreshToken,
            tokenType: sessionData.tokenType,
            expiresIn: sessionData.expiresIn,
          }),
        );
      }
      let needsProfile = false;
      if (typeof sessionData?.user?.profile_completed === 'boolean') {
        needsProfile = !sessionData.user.profile_completed;
        dispatch(setNeedsProfileSetup(needsProfile));
      } else if (sessionData?.accessToken) {
        const profileStatus = await checkNeedsProfileSetup(
          sessionData.accessToken,
        );
        needsProfile = profileStatus.needsProfile;
        dispatch(setNeedsProfileSetup(needsProfile));
        if (!needsProfile && profileStatus.profile) {
          dispatch(setUserProfile(profileStatus.profile));
        }
      }
      if (needsProfile && onProfileRequired) {
        onProfileRequired();
        return;
      }
      onLogin?.({ email: trimmedEmail, password, remember });
    } catch (err) {
      showApiError(err, t('auth.invalidCredentials'));
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title={t('auth.loginTitle')}
      subtitle={t('auth.loginSubtitle')}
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
          editable={!isBusy}
          returnKeyType="next"
        />
        <View>
          <InputField
            label={t('auth.passwordLabel')}
            icon={{ Icon: LockIcon, width: 18, height: 18 }}
            colors={colors}
            password
            value={password}
            onChangeText={text => {
              setPassword(text);
              clearError();
            }}
            placeholder={t('auth.passwordPlaceholder')}
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            editable={!isBusy}
            returnKeyType="done"
            onSubmitEditing={handleLogin}
          />
          <View style={styles.optionsRow}>
            <Checkbox
              checked={remember}
              onChange={setRemember}
              mode={mode}
              colors={colors}
              gap={4}
              accessibilityLabel={t('auth.rememberMe')}
            >
              <Text style={[styles.small, { color: colors.text }]}>
                {t('auth.rememberMe')}
              </Text>
            </Checkbox>
            <Text
              onPress={onForgotPassword}
              accessibilityRole="link"
              style={[styles.forgot, { color: colors.link }]}
            >
              {t('auth.forgotPassword')}
            </Text>
          </View>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={t('auth.loginButton')}
          colors={colors}
          loading={loading}
          disabled={isBusy}
          onPress={handleLogin}
        />
        <SocialLogin
          mode={mode}
          colors={colors}
          AppleIcon={mode === 'dark' ? AppleDark : AppleLight}
          onGoogle={handleGoogleSignIn}
          onApple={onApple}
          googleLoading={googleLoading}
          disabled={isBusy}
        />
        <FooterPrompt
          prompt={t('auth.dontHaveAccount')}
          action={t('auth.signUpAction')}
          onPress={onSignUp}
          colors={colors}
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
  optionsRow: {
    height: 36,
    paddingTop: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  forgot: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  error: {
    marginTop: -12,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#E57373',
  },
  actions: {
    marginTop: 30,
    gap: 14,
  },
});
