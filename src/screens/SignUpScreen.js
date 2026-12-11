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
import PhoneInputField from '../components/PhoneInputField';
import PasswordRequirements from '../components/PasswordRequirements';
import {
  DEFAULT_COUNTRY,
  formatPhoneWithCountryCode,
} from '../constants/countries';
import { authColors, fonts } from '../theme';
import { signupComplete } from '../services/api/AuthApi';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { useScreenError } from '../hooks/useScreenError';
import { clearRegistrationState, setAuthSession } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store';
import {
  validateName,
  validatePassword,
  validatePhone,
} from '../utils/validation';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
import AppleLight from '../assets/auth/apple-light.svg';
import AppleDark from '../assets/auth/apple-dark.svg';
import UserIcon from '../assets/auth/user.svg';
import MailIcon from '../assets/auth/mail.svg';
import LockIcon from '../assets/auth/lock.svg';
/** @param {{ initialEmail?: string, registrationToken?: string | null, onSignUp?: (d?: any) => void, onLogin?: () => void, onTerms?: () => void, onPrivacy?: () => void, onGoogle?: () => void, onGoogleProfileRequired?: () => void, onApple?: () => void }} props */
export default function SignUpScreen({
  initialEmail,
  registrationToken,
  onSignUp,
  onLogin,
  onTerms,
  onPrivacy,
  onGoogle,
  onGoogleProfileRequired,
  onApple,
}) {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const storedSignUpEmail = useAppSelector(state => state.auth.signUpEmail);
  const storedRegistrationToken = useAppSelector(
    state => state.auth.registrationToken,
  );
  const resolvedEmail = initialEmail ?? storedSignUpEmail;
  const resolvedRegistrationToken =
    registrationToken ?? storedRegistrationToken;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState(resolvedEmail);
  const [country, setCountry] = useState(DEFAULT_COUNTRY);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswordRules, setShowPasswordRules] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const passwordMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('auth.signUpErrorTitle'));
  const { googleLoading, handleGoogleSignIn } = useGoogleAuth({
    rememberMe: false,
    onSuccess: onGoogle,
    onProfileRequired: onGoogleProfileRequired,
    clearError,
    showError,
    showApiResponseError,
    showApiError,
  });
  const isBusy = loading || googleLoading;
  const handleSignUp = async () => {
    if (isBusy) {
      return;
    }
    if (!resolvedRegistrationToken) {
      showError(t('auth.registrationExpired'));
      return;
    }
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const fullPhone = formatPhoneWithCountryCode(country.dialCode, phone);
    const nameError = validateName(trimmedName);
    if (nameError) {
      showError(nameError);
      return;
    }
    const phoneError = validatePhone(fullPhone, country);
    if (phoneError) {
      showError(phoneError);
      return;
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      showError(passwordError);
      return;
    }
    if (password !== confirmPassword) {
      showError(t('auth.passwordsDoNotMatch'));
      return;
    }
    if (!agreed) {
      showError(t('auth.acceptTermsError'));
      return;
    }
    clearError();
    setLoading(true);
    try {
      const payload = {
        registrationToken: resolvedRegistrationToken,
        phone: fullPhone,
        password,
        termsAccepted: true,
      };
      if (trimmedName) {
        payload.name = trimmedName;
      }
      const response = await signupComplete(payload);
      if (response?.success === false) {
        showApiResponseError(response, t('auth.unableCreateAccount'));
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
      dispatch(clearRegistrationState());
      onSignUp?.({
        name: trimmedName || undefined,
        email: trimmedEmail,
        phone: fullPhone,
        password,
        termsAccepted: true,
      });
    } catch (err) {
      showApiError(err, t('auth.unableCreateAccount'));
    } finally {
      setLoading(false);
    }
  };
  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title={t('auth.createAccountTitle')}
      subtitle={t('auth.createAccountSubtitle')}
    >
      <View style={styles.form}>
        <InputField
          label={t('auth.fullNameLabel')}
          icon={{ Icon: UserIcon, width: 18, height: 18 }}
          colors={colors}
          value={fullName}
          onChangeText={text => {
            setFullName(text);
            clearError();
          }}
          placeholder={t('auth.fullNamePlaceholder')}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          editable={!isBusy}
        />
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
          editable={!resolvedEmail && !isBusy}
        />
        <PhoneInputField
          label={t('auth.phoneLabel')}
          colors={colors}
          country={country}
          localNumber={phone}
          onChangeCountry={next => {
            setCountry(next);
            clearError();
          }}
          onChangeLocalNumber={next => {
            setPhone(next);
            clearError();
          }}
          editable={!isBusy}
        />
        <View>
          <InputField
            label={t('auth.passwordLabel')}
            icon={{ Icon: LockIcon, width: 18, height: 18 }}
            colors={colors}
            password
            value={password}
            onFocus={() => setShowPasswordRules(true)}
            onChangeText={text => {
              setPassword(text);
              if (!showPasswordRules) {
                setShowPasswordRules(true);
              }
              clearError();
            }}
            placeholder={t('auth.passwordPlaceholder')}
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            editable={!isBusy}
            returnKeyType="next"
          />
          {(showPasswordRules || password.length > 0) && (
            <PasswordRequirements
              password={password}
              mode={mode}
              colors={colors}
            />
          )}
          <View style={styles.confirmPasswordWrap}>
            <InputField
              label={t('auth.confirmPasswordLabel')}
              icon={{ Icon: LockIcon, width: 18, height: 18 }}
              colors={colors}
              password
              hasError={passwordMismatch}
              value={confirmPassword}
              onChangeText={text => {
                setConfirmPassword(text);
                clearError();
              }}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              editable={!isBusy}
              returnKeyType="done"
              onSubmitEditing={handleSignUp}
            />
            {passwordMismatch && (
              <Text style={styles.mismatchError}>
                {t('auth.passwordsDoNotMatch')}
              </Text>
            )}
          </View>
          <View style={styles.termsRow}>
            <Checkbox
              checked={agreed}
              onChange={next => {
                setAgreed(next);
                clearError();
              }}
              mode={mode}
              colors={colors}
              gap={10}
              accessibilityLabel={t('auth.agreeTermsLabel')}
            >
              <Text style={[styles.small, { color: colors.text }]}>
                {`${t('auth.agreePrefix')} `}
                <Text
                  onPress={onTerms}
                  style={[styles.link, { color: colors.legalLink }]}
                >
                  {t('auth.termsOfService')}
                </Text>
                {` ${t('auth.and')} `}
                <Text
                  onPress={onPrivacy}
                  style={[styles.link, { color: colors.legalLink }]}
                >
                  {t('auth.privacyPolicy')}
                </Text>
              </Text>
            </Checkbox>
          </View>
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label={t('auth.signUpButton')}
          colors={colors}
          loading={loading}
          disabled={isBusy}
          onPress={handleSignUp}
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
    gap: 24,
  },
  termsRow: {
    minHeight: 36,
    paddingTop: 6,
    justifyContent: 'flex-end',
  },
  confirmPasswordWrap: {
    marginTop: 20,
    gap: 6,
  },
  mismatchError: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: '#E57373',
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 13,
    flexShrink: 1,
  },
  link: {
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
