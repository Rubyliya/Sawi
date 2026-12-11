import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import AuthLayout from '../components/AuthLayout';
import { PrimaryButton } from '../components/AuthControls';
import { authColors, fonts } from '../theme';
import {
  forgotPassword,
  registerEmailValidation,
  verifyOtp,
  verifyResetOtp,
} from '../services/api/AuthApi';
import { useScreenError } from '../hooks/useScreenError';
import { setRegistrationToken, setResetToken } from '../store/authSlice';
import { useAppDispatch, useAppSelector } from '../store';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
const OTP_LENGTH = 5;
const RESEND_SECONDS = 60;
const FLOW_HANDLERS = {
  signup: {
    verify: (email, otp) => verifyOtp({ email, otp }),
    resend: email => registerEmailValidation({ email }),
  },
  forgot: {
    verify: (email, otp) => verifyResetOtp({ email, otp }),
    resend: email => forgotPassword({ email }),
  },
};
function maskEmail(email) {
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) {
    return 'k******@gmail.com';
  }
  const firstChar = trimmed[0];
  const domain = trimmed.slice(atIndex);
  return `${firstChar}******${domain}`;
}
function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
/** @param {{ email?: string, flow?: 'forgot' | 'signup', onConfirm?: (code?: string, res?: any) => void, onResend?: () => void }} props */
export default function OtpVerificationScreen({
  email,
  flow = 'forgot',
  onConfirm,
  onResend,
}) {
  const { t } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const dispatch = useAppDispatch();
  const storedEmail = useAppSelector(state =>
    flow === 'signup' ? state.auth.signUpEmail : state.auth.resetEmail,
  );
  const resolvedEmail = email || storedEmail;
  const [digits, setDigits] = useState(() => Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef([]);
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('auth.otpErrorTitle'));
  useEffect(() => {
    if (secondsLeft <= 0) {
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);
  const handleChangeDigit = (index, value) => {
    const cleaned = value.replace(/\D/g, '');
    clearError();
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }
    // Distribute pasted or autofilled digits starting at the current box.
    const next = [...digits];
    let targetIndex = index;
    for (let i = 0; i < cleaned.length && targetIndex < OTP_LENGTH; i += 1) {
      next[targetIndex] = cleaned[i];
      targetIndex += 1;
    }
    setDigits(next);
    if (targetIndex < OTP_LENGTH) {
      inputRefs.current[targetIndex]?.focus();
    } else {
      inputRefs.current[OTP_LENGTH - 1]?.focus();
    }
  };
  const handleKeyPress = (index, e) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };
  const handleResend = async () => {
    if (loading) {
      return;
    }
    clearError();
    setLoading(true);
    try {
      const response = await FLOW_HANDLERS[flow].resend(resolvedEmail);
      if (response?.success === false) {
        showApiResponseError(response, t('auth.unableResendCode'));
        return;
      }
      setSecondsLeft(RESEND_SECONDS);
      onResend?.();
    } catch (err) {
      showApiError(err, t('auth.unableResendCode'));
    } finally {
      setLoading(false);
    }
  };
  const handleConfirm = async () => {
    if (loading) {
      return;
    }
    const code = digits.join('');
    if (code.length < OTP_LENGTH) {
      showError(t('auth.enter5DigitCode'));
      return;
    }
    clearError();
    setLoading(true);
    try {
      const response = await FLOW_HANDLERS[flow].verify(resolvedEmail, code);
      if (response?.success === false) {
        showApiResponseError(response, t('auth.invalidVerificationCode'));
        return;
      }
      if (flow === 'signup') {
        const registrationToken =
          response?.data?.registrationToken ?? response?.registrationToken;
        if (registrationToken) {
          dispatch(
            setRegistrationToken({
              registrationToken,
              expiresIn:
                response?.data?.expiresIn ?? response?.expiresIn ?? null,
            }),
          );
        }
      } else {
        const resetToken =
          response?.data?.resetToken ??
          response?.resetToken ??
          response?.data?.token ??
          response?.token;
        if (resetToken) {
          dispatch(
            setResetToken({
              resetToken,
              expiresIn:
                response?.data?.expiresIn ?? response?.expiresIn ?? null,
            }),
          );
        }
      }
      onConfirm?.(code, response);
    } catch (err) {
      showApiError(err, t('auth.invalidVerificationCode'));
    } finally {
      setLoading(false);
    }
  };
  const idleBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.65)' : 'rgba(12,13,13,0.35)';
  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title={t('auth.otpTitle')}
      subtitle={t('auth.otpSubtitle', { email: maskEmail(resolvedEmail) })}
    >
      <View style={styles.otpRow}>
        {digits.map((digit, index) => (
          <TextInput
            key={index}
            ref={el => {
              inputRefs.current[index] = el;
            }}
            value={digit}
            onChangeText={val => handleChangeDigit(index, val)}
            onKeyPress={e => handleKeyPress(index, e)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() =>
              setFocusedIndex(prev => (prev === index ? null : prev))
            }
            keyboardType="number-pad"
            maxLength={OTP_LENGTH}
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            selectTextOnFocus
            editable={!loading}
            accessibilityLabel={t('auth.otpDigitLabel', { index: index + 1 })}
            style={[
              styles.otpBox,
              {
                color: colors.text,
                borderColor: focusedIndex === index ? colors.link : idleBorder,
              },
            ]}
          />
        ))}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Text style={[styles.resendPrompt, { color: colors.text }]}>
        {`${t('auth.didntReceiveCode')} `}
        {secondsLeft > 0 ? (
          <Text style={[styles.timerText, { color: colors.link }]}>
            {formatTimer(secondsLeft)}
          </Text>
        ) : (
          <Text
            onPress={handleResend}
            accessibilityRole="link"
            style={[styles.resendLink, { color: colors.link }]}
          >
            {t('auth.resend')}
          </Text>
        )}
      </Text>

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
  otpRow: {
    marginTop: 28,
    flexDirection: 'row',
    gap: 12,
  },
  otpBox: {
    flex: 1,
    height: 66,
    borderWidth: 1,
    borderRadius: 12,
    textAlign: 'center',
    fontFamily: fonts.heading,
    fontSize: 22,
    paddingVertical: 0,
  },
  error: {
    marginTop: 10,
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#E57373',
    textAlign: 'center',
  },
  resendPrompt: {
    marginTop: 24,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  timerText: {
    fontFamily: fonts.bodyMedium,
  },
  resendLink: {
    fontFamily: fonts.bodyMedium,
    textDecorationLine: 'underline',
  },
  actions: {
    marginTop: 20,
  },
});
