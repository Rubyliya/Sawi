import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as ReactNative from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/mail.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/lock.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/user.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/call.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/eye.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/eye-slash.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-left-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-right-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-left-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-right-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/google.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/apple-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/apple-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-dark.svg', () => 'SvgMock');

jest.mock('../src/screens/OnboardingScreen', () => {
  const ReactActual = require('react');
  const { Pressable, Text } = require('react-native');
  return function MockOnboarding({ onFinish }: { onFinish?: () => void }) {
    return ReactActual.createElement(
      Pressable,
      { accessibilityLabel: 'Finish Onboarding', onPress: onFinish },
      ReactActual.createElement(Text, null, 'Get Started'),
    );
  };
});

const mockRegisterEmailValidation = jest.fn();
const mockVerifyOtp = jest.fn();
const mockSignupComplete = jest.fn();
const mockLogin = jest.fn();
const mockForgotPassword = jest.fn();
const mockVerifyResetOtp = jest.fn();
const mockResetPassword = jest.fn();
const mockGoogleSignIn = jest.fn();
const mockCheckNeedsProfileSetup = jest.fn();

jest.mock('../src/services/api/ProfileApi', () => {
  const actual = jest.requireActual('../src/services/api/ProfileApi');
  return {
    ...actual,
    checkNeedsProfileSetup: (token: unknown) =>
      mockCheckNeedsProfileSetup(token),
  };
});

jest.mock('../src/services/api/AuthApi', () => ({
  registerEmailValidation: (params: unknown) =>
    mockRegisterEmailValidation(params),
  verifyOtp: (params: unknown) => mockVerifyOtp(params),
  signupComplete: (params: unknown) => mockSignupComplete(params),
  login: (params: unknown) => mockLogin(params),
  forgotPassword: (params: unknown) => mockForgotPassword(params),
  verifyResetOtp: (params: unknown) => mockVerifyResetOtp(params),
  resetPassword: (params: unknown) => mockResetPassword(params),
  googleSignIn: (params: unknown) => mockGoogleSignIn(params),
}));

import SignUpEmailScreen from '../src/screens/SignUpEmailScreen';
import OtpVerificationScreen from '../src/screens/OtpVerificationScreen';
import SignUpScreen from '../src/screens/SignUpScreen';
import LoginScreen from '../src/screens/LoginScreen';
import ResetPasswordScreen from '../src/screens/ResetPasswordScreen';
import SplashScreen from '../src/screens/SplashScreen';
import AppNavigator from '../src/navigation/AppNavigator';
import AppAlertModal from '../src/components/AppAlertModal';
import { createAppStore } from '../src/store';
import { showErrorAlert, showSuccessAlert } from '../src/store/alertSlice';
import {
  setRegistrationToken,
  setResetToken,
  setSignUpEmail,
} from '../src/store/authSlice';
import { authColors } from '../src/theme';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const SAMPLE_LOGIN_DATA = {
  user: {
    id: 10,
    name: 'Kishore S',
    email: 'khalid@gmail.com',
    phone: '+971501234567',
    avatar_url: null,
    auth_provider: 'local',
    status: 'active',
  },
  accessToken: 'eyJhbGciOi...',
  refreshToken: '9f2c4e...',
  tokenType: 'Bearer',
  expiresIn: '15m',
};

const REG_TOKEN =
  'e5453036bc611f1c957a455324ab107628362c5e67910339a870e89eef220705';

function renderWithProviders(
  element: React.ReactElement,
  store = createAppStore(),
) {
  return ReactTestRenderer.create(
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        {element}
      </SafeAreaProvider>
    </Provider>,
  );
}

describe('Auth flows, Redux token persistence, and API integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('light');
    mockCheckNeedsProfileSetup.mockResolvedValue({
      needsProfile: false,
      profile: {
        id: 10,
        display_name: 'Kishore S',
        profile_completed_at: '2026-12-07T04:51:42.000Z',
      },
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('SignUpEmailScreen validates email, calls registerEmailValidation, and stores signUpEmail in Redux', async () => {
    mockRegisterEmailValidation.mockResolvedValueOnce({
      success: true,
      data: {
        email: 'khalid@gmail.com',
        message: 'Verification code sent to your email.',
      },
    });
    const onSendCode = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <SignUpEmailScreen onSendCode={onSendCode} />,
        store,
      );
    });

    const sendButton = tree.root.findByProps({ label: 'Send Code' });
    await ReactTestRenderer.act(async () => {
      await sendButton.props.onPress();
    });
    expect(mockRegisterEmailValidation).not.toHaveBeenCalled();

    const emailInput = tree.root.findByProps({ accessibilityLabel: 'Email' });
    await ReactTestRenderer.act(async () => {
      emailInput.props.onChangeText('  khalid@gmail.com  ');
    });
    await ReactTestRenderer.act(async () => {
      await sendButton.props.onPress();
    });

    expect(mockRegisterEmailValidation).toHaveBeenCalledWith({
      email: 'khalid@gmail.com',
    });
    expect(store.getState().auth.signUpEmail).toBe('khalid@gmail.com');
    expect(onSendCode).toHaveBeenCalledWith('khalid@gmail.com');
  });

  test('SignUpEmailScreen displays nested API error and applies dark theme', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    mockRegisterEmailValidation.mockRejectedValueOnce({
      response: {
        data: {
          success: false,
          error: {
            code: 'EMAIL_EXISTS',
            message: 'Email already registered',
          },
        },
      },
    });
    const onSendCode = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SignUpEmailScreen onSendCode={onSendCode} />);
    });

    const title = tree.root.findByProps({ children: 'Verify Your Email' });
    expect(title.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ color: authColors.dark.text }),
      ]),
    );

    const emailInput = tree.root.findByProps({ accessibilityLabel: 'Email' });
    const sendButton = tree.root.findByProps({ label: 'Send Code' });

    await ReactTestRenderer.act(async () => {
      emailInput.props.onChangeText('khalid@gmail.com');
    });
    await ReactTestRenderer.act(async () => {
      await sendButton.props.onPress();
    });

    expect(onSendCode).not.toHaveBeenCalled();
    expect(
      tree.root.findByProps({ children: 'Email already registered' }),
    ).toBeTruthy();
  });

  test('OtpVerificationScreen in signup flow stores registrationToken in Redux', async () => {
    mockVerifyOtp.mockRejectedValueOnce({
      response: {
        data: {
          success: false,
          error: { code: 'INVALID_OTP', message: 'Invalid OTP' },
        },
      },
    });
    mockVerifyOtp.mockResolvedValueOnce({
      success: true,
      message: 'Email verified successfully',
      data: { registrationToken: REG_TOKEN, expiresIn: 600 },
    });
    const onConfirm = jest.fn();
    const store = createAppStore();
    store.dispatch(setSignUpEmail('khalid@gmail.com'));
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <OtpVerificationScreen flow="signup" onConfirm={onConfirm} />,
        store,
      );
    });

    try {
      const firstBox = tree.root.findByProps({
        accessibilityLabel: 'OTP digit 1',
      });
      const confirmButton = tree.root.findByProps({ label: 'Confirm' });

      await ReactTestRenderer.act(async () => {
        firstBox.props.onChangeText('48213');
      });

      await ReactTestRenderer.act(async () => {
        await confirmButton.props.onPress();
      });
      expect(mockVerifyOtp).toHaveBeenCalledWith({
        email: 'khalid@gmail.com',
        otp: '48213',
      });
      expect(store.getState().auth.registrationToken).toBeNull();
      expect(onConfirm).not.toHaveBeenCalled();
      expect(tree.root.findByProps({ children: 'Invalid OTP' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        await confirmButton.props.onPress();
      });
      expect(store.getState().auth.registrationToken).toBe(REG_TOKEN);
      expect(store.getState().auth.registrationTokenExpiresIn).toBe(600);
      expect(onConfirm).toHaveBeenCalledWith('48213', {
        success: true,
        message: 'Email verified successfully',
        data: { registrationToken: REG_TOKEN, expiresIn: 600 },
      });
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('OtpVerificationScreen in forgot flow waits 60s and resends via forgotPassword', async () => {
    mockForgotPassword.mockResolvedValueOnce({ success: true });
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <OtpVerificationScreen email="khalid@gmail.com" flow="forgot" />,
      );
    });

    try {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(60000);
      });

      const resendLink = tree.root.findByProps({ children: 'Resend' });
      await ReactTestRenderer.act(async () => {
        await resendLink.props.onPress();
      });

      expect(mockForgotPassword).toHaveBeenCalledWith({
        email: 'khalid@gmail.com',
      });
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('SignUpScreen reads registrationToken from Redux, sends exact payload, and stores auth session', async () => {
    mockSignupComplete.mockRejectedValueOnce({
      response: {
        data: {
          success: false,
          error: {
            code: 'EMAIL_EXISTS',
            message: 'Email already registered',
          },
        },
      },
    });
    mockSignupComplete.mockResolvedValueOnce({
      success: true,
      data: SAMPLE_LOGIN_DATA,
    });
    const onSignUp = jest.fn();
    const store = createAppStore();
    store.dispatch(setSignUpEmail('khalid@gmail.com'));
    store.dispatch(
      setRegistrationToken({ registrationToken: REG_TOKEN, expiresIn: 600 }),
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SignUpScreen onSignUp={onSignUp} />, store);
    });

    const emailInput = tree.root.findByProps({ accessibilityLabel: 'Email' });
    expect(emailInput.props.value).toBe('khalid@gmail.com');
    expect(emailInput.props.editable).toBe(false);

    const signUpBtn = tree.root.findByProps({ label: 'Sign Up' });
    await ReactTestRenderer.act(async () => {
      await signUpBtn.props.onPress();
    });
    expect(mockSignupComplete).not.toHaveBeenCalled();

    const nameInput = tree.root.findByProps({ accessibilityLabel: 'Full Name' });
    const phoneInput = tree.root.findByProps({ accessibilityLabel: 'Phone' });
    const passwordInput = tree.root.findByProps({
      accessibilityLabel: 'Password',
    });
    const confirmPasswordInput = tree.root.findByProps({
      accessibilityLabel: 'Confirm Password',
    });
    const termsCheckbox = tree.root.findByProps({
      accessibilityRole: 'checkbox',
    });

    await ReactTestRenderer.act(async () => {
      nameInput.props.onChangeText('Kishore S');
      phoneInput.props.onChangeText('+971501234567');
      passwordInput.props.onChangeText('Secret@123');
      confirmPasswordInput.props.onChangeText('Secret@123');
      termsCheckbox.props.onPress();
    });

    await ReactTestRenderer.act(async () => {
      await signUpBtn.props.onPress();
    });
    expect(onSignUp).not.toHaveBeenCalled();
    expect(
      tree.root.findByProps({
        children: 'Email already registered',
      }),
    ).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      await signUpBtn.props.onPress();
    });
    expect(mockSignupComplete).toHaveBeenCalledWith({
      registrationToken: REG_TOKEN,
      name: 'Kishore S',
      phone: '+971501234567',
      password: 'Secret@123',
      termsAccepted: true,
    });
    expect(store.getState().auth.accessToken).toBe('eyJhbGciOi...');
    expect(store.getState().auth.refreshToken).toBe('9f2c4e...');
    expect(store.getState().auth.registrationToken).toBeNull();
    expect(onSignUp).toHaveBeenCalledWith({
      name: 'Kishore S',
      email: 'khalid@gmail.com',
      phone: '+971501234567',
      password: 'Secret@123',
      termsAccepted: true,
    });
  });

  test('SignUpScreen allows selecting a country code and normalizes local phone number', async () => {
    mockSignupComplete.mockResolvedValueOnce({
      success: true,
      data: SAMPLE_LOGIN_DATA,
    });
    const store = createAppStore();
    store.dispatch(setSignUpEmail('khalid@gmail.com'));
    store.dispatch(
      setRegistrationToken({ registrationToken: REG_TOKEN, expiresIn: 600 }),
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SignUpScreen />, store);
    });

    // Open country picker, search India (+91), and select it.
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Select country code' })
        .props.onPress();
    });
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Search country' })
        .props.onChangeText('India');
    });
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'India +91' })
        .props.onPress();
    });

    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Full Name' })
        .props.onChangeText('Kishore S');
      tree.root
        .findByProps({ accessibilityLabel: 'Phone' })
        .props.onChangeText('098765 43210');
      tree.root
        .findByProps({ accessibilityLabel: 'Password' })
        .props.onChangeText('Secret@123');
      tree.root
        .findByProps({ accessibilityLabel: 'Confirm Password' })
        .props.onChangeText('Secret@123');
      tree.root
        .findByProps({ accessibilityRole: 'checkbox' })
        .props.onPress();
    });

    await ReactTestRenderer.act(async () => {
      await tree.root.findByProps({ label: 'Sign Up' }).props.onPress();
    });

    expect(mockSignupComplete).toHaveBeenCalledWith({
      registrationToken: REG_TOKEN,
      name: 'Kishore S',
      phone: '+919876543210',
      password: 'Secret@123',
      termsAccepted: true,
    });
  });

  test('SignUpScreen shows live password requirements, strength, confirm mismatch, and country phone length validation', async () => {
    const store = createAppStore();
    store.dispatch(setSignUpEmail('khalid@gmail.com'));
    store.dispatch(
      setRegistrationToken({ registrationToken: REG_TOKEN, expiresIn: 600 }),
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SignUpScreen />, store);
    });

    // Password requirements card is hidden initially and appears once Password is focused.
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Password requirements' }),
    ).toHaveLength(0);

    const passwordInput = tree.root.findByProps({
      accessibilityLabel: 'Password',
    });
    const confirmInput = tree.root.findByProps({
      accessibilityLabel: 'Confirm Password',
    });

    await ReactTestRenderer.act(async () => {
      passwordInput.props.onFocus();
    });
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Password requirements' }),
    ).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      passwordInput.props.onChangeText('abc');
    });
    expect(tree.root.findByProps({ children: 'Weak' })).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      passwordInput.props.onChangeText('Abcdefgh');
    });
    expect(tree.root.findByProps({ children: 'Fair' })).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      passwordInput.props.onChangeText('Abcdefg1');
    });
    expect(tree.root.findByProps({ children: 'Good' })).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      passwordInput.props.onChangeText('Secret@123');
    });
    expect(tree.root.findByProps({ children: 'Strong' })).toBeTruthy();
    expect(
      tree.root.findByProps({ children: 'At least 8 characters' }),
    ).toBeTruthy();
    expect(
      tree.root.findByProps({ children: 'Special character included (!@#$%...)' }),
    ).toBeTruthy();

    // Confirm password mismatch renders inline error and blocks submit.
    await ReactTestRenderer.act(async () => {
      confirmInput.props.onChangeText('Wrong@123');
    });
    expect(
      tree.root.findByProps({ children: 'Passwords do not match.' }),
    ).toBeTruthy();

    // Default country UAE (+971) clamps >9 digits, uses instructional placeholder, and omits digit counter.
    const phoneInput = tree.root.findByProps({ accessibilityLabel: 'Phone' });
    expect(phoneInput.props.placeholder).toBe('Enter your number');
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Full Name' }).props
        .placeholder,
    ).toBe('Enter your name');
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Phone digit count' }),
    ).toHaveLength(0);
    await ReactTestRenderer.act(async () => {
      phoneInput.props.onChangeText('501234567899');
    });
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Phone' }).props.value,
    ).toBe('501234567');

    // Switching country to Qatar (+974, 8 digits) clamps phone to 8 digits.
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Select country code' })
        .props.onPress();
    });
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Qatar +974' })
        .props.onPress();
    });
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Phone' }).props.value,
    ).toBe('50123456');

    // Entering fewer digits than country requirement shows country-specific error.
    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Phone' })
        .props.onChangeText('5012345');
      confirmInput.props.onChangeText('Secret@123');
      tree.root
        .findByProps({ accessibilityRole: 'checkbox' })
        .props.onPress();
    });
    await ReactTestRenderer.act(async () => {
      await tree.root.findByProps({ label: 'Sign Up' }).props.onPress();
    });
    expect(mockSignupComplete).not.toHaveBeenCalled();
    expect(
      tree.root.findByProps({
        children: 'Phone number for Qatar must be 8 digits.',
      }),
    ).toBeTruthy();
  });

  test('LoginScreen sends rememberMe, stores auth session in Redux, and displays nested error', async () => {
    mockLogin.mockRejectedValueOnce({
      response: {
        data: {
          success: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid email or password',
          },
        },
      },
    });
    mockLogin.mockResolvedValueOnce({
      success: true,
      data: SAMPLE_LOGIN_DATA,
    });
    const onLogin = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<LoginScreen onLogin={onLogin} />, store);
    });

    const loginBtn = tree.root.findByProps({ label: 'Login' });
    const emailInput = tree.root.findByProps({ accessibilityLabel: 'Email' });
    const passwordInput = tree.root.findByProps({
      accessibilityLabel: 'Password',
    });
    const rememberBox = tree.root.findByProps({
      accessibilityRole: 'checkbox',
    });

    await ReactTestRenderer.act(async () => {
      emailInput.props.onChangeText('khalid@gmail.com');
      passwordInput.props.onChangeText('Secret@123');
      rememberBox.props.onPress();
    });

    await ReactTestRenderer.act(async () => {
      await loginBtn.props.onPress();
    });
    expect(onLogin).not.toHaveBeenCalled();
    expect(
      tree.root.findByProps({ children: 'Invalid email or password' }),
    ).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      await loginBtn.props.onPress();
    });
    expect(mockLogin).toHaveBeenCalledWith({
      email: 'khalid@gmail.com',
      password: 'Secret@123',
      rememberMe: true,
    });
    expect(store.getState().auth.user?.id).toBe(10);
    expect(store.getState().auth.accessToken).toBe('eyJhbGciOi...');
    expect(onLogin).toHaveBeenCalledWith({
      email: 'khalid@gmail.com',
      password: 'Secret@123',
      remember: true,
    });
  });

  test('ResetPasswordScreen reads resetToken from Redux and sends newPassword + confirmPassword', async () => {
    mockResetPassword.mockResolvedValueOnce({
      success: true,
      data: { message: 'Password reset successfully. Please log in again.' },
    });
    const onConfirm = jest.fn();
    const store = createAppStore();
    store.dispatch(setResetToken({ resetToken: 'c71e0b', expiresIn: 600 }));
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <ResetPasswordScreen onConfirm={onConfirm} />,
        store,
      );
    });

    const newInput = tree.root.findByProps({
      accessibilityLabel: 'New Password',
    });
    const reenterInput = tree.root.findByProps({
      accessibilityLabel: 'Re-enter Password',
    });
    const confirmBtn = tree.root.findByProps({ label: 'Confirm' });

    await ReactTestRenderer.act(async () => {
      newInput.props.onChangeText('NewSecret@456');
      reenterInput.props.onChangeText('NewSecret@456');
    });
    await ReactTestRenderer.act(async () => {
      await confirmBtn.props.onPress();
    });

    expect(mockResetPassword).toHaveBeenCalledWith({
      resetToken: 'c71e0b',
      newPassword: 'NewSecret@456',
      confirmPassword: 'NewSecret@456',
    });
    expect(store.getState().auth.resetToken).toBeNull();
    expect(onConfirm).toHaveBeenCalledWith('NewSecret@456');
  });

  test('AppNavigator routes Sign up -> Email Verification -> OTP -> SignUpScreen -> Login with Redux', async () => {
    mockRegisterEmailValidation.mockResolvedValueOnce({ success: true });
    mockVerifyOtp.mockResolvedValueOnce({
      success: true,
      message: 'Email verified successfully',
      data: { registrationToken: REG_TOKEN, expiresIn: 600 },
    });
    mockSignupComplete.mockResolvedValueOnce({
      success: true,
      data: SAMPLE_LOGIN_DATA,
    });
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppNavigator />, store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1800);
      });

      const finishOnboarding = tree.root.findByProps({
        accessibilityLabel: 'Finish Onboarding',
      });
      await ReactTestRenderer.act(async () => {
        finishOnboarding.props.onPress();
      });

      // Login -> SignUpEmailScreen
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ children: 'Sign up' }).props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Verify Your Email' }),
      ).toBeTruthy();

      // SignUpEmailScreen -> OtpVerificationScreen
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Email' })
          .props.onChangeText('khalid@gmail.com');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Send Code' }).props.onPress();
      });
      expect(mockRegisterEmailValidation).toHaveBeenCalledWith({
        email: 'khalid@gmail.com',
      });
      expect(
        tree.root.findByProps({ children: 'OTP Verification' }),
      ).toBeTruthy();

      // OtpVerificationScreen -> SignUpScreen
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'OTP digit 1' })
          .props.onChangeText('48213');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Confirm' }).props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Create Your Account' }),
      ).toBeTruthy();
      expect(store.getState().auth.registrationToken).toBe(REG_TOKEN);
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Email' }).props.value,
      ).toBe('khalid@gmail.com');

      // Complete SignUpScreen -> ProfileScreen
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Full Name' })
          .props.onChangeText('Kishore S');
        tree.root
          .findByProps({ accessibilityLabel: 'Phone' })
          .props.onChangeText('+971501234567');
        tree.root
          .findByProps({ accessibilityLabel: 'Password' })
          .props.onChangeText('Secret@123');
        tree.root
          .findByProps({ accessibilityLabel: 'Confirm Password' })
          .props.onChangeText('Secret@123');
        tree.root
          .findByProps({ accessibilityRole: 'checkbox' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Sign Up' }).props.onPress();
      });
      expect(mockSignupComplete).toHaveBeenCalledWith({
        registrationToken: REG_TOKEN,
        name: 'Kishore S',
        phone: '+971501234567',
        password: 'Secret@123',
        termsAccepted: true,
      });
      expect(store.getState().auth.accessToken).toBe('eyJhbGciOi...');
      expect(store.getState().alert).toEqual({
        visible: true,
        variant: 'success',
        title: 'Account Created',
        message: 'Your account has been created successfully.',
        code: null,
        confirmLabel: 'OK',
      });
      expect(tree.root.findByProps({ children: 'Profile' })).toBeTruthy();
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Use Current Location' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('API error responses log to console and trigger ErrorAlertModal', async () => {
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    const errorPayload = {
      success: false,
      error: {
        code: 'EMAIL_EXISTS',
        message: 'Email already registered',
      },
    };
    mockRegisterEmailValidation.mockRejectedValueOnce({
      response: {
        status: 409,
        data: errorPayload,
      },
    });
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <>
          <SignUpEmailScreen />
          <AppAlertModal />
        </>,
        store,
      );
    });

    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityLabel: 'Email' })
        .props.onChangeText('khalid@gmail.com');
    });
    await ReactTestRenderer.act(async () => {
      await tree.root.findByProps({ label: 'Send Code' }).props.onPress();
    });

    expect(logSpy).toHaveBeenCalledWith(
      'API Error Response>>>',
      409,
      errorPayload,
    );
    expect(store.getState().alert).toEqual({
      visible: true,
      variant: 'error',
      title: 'Email Verification Error',
      message: 'Email already registered',
      code: 'EMAIL_EXISTS',
      confirmLabel: 'OK',
    });
    expect(
      tree.root.findByProps({ children: 'Email Verification Error' }),
    ).toBeTruthy();
    expect(tree.root.findByProps({ children: 'EMAIL_EXISTS' })).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      tree.root.findByProps({ label: 'OK' }).props.onPress();
    });
    expect(store.getState().alert.visible).toBe(false);
  });

  test('ErrorAlertModal renders validation errors in dark mode and dismisses', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    const store = createAppStore();
    store.dispatch(
      showErrorAlert({
        title: 'Validation Error',
        message: 'Please enter a valid email address.',
      }),
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppAlertModal />, store);
    });

    const title = tree.root.findByProps({ children: 'Validation Error' });
    expect(title.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ color: authColors.dark.text }),
      ]),
    );
    expect(
      tree.root.findByProps({
        children: 'Please enter a valid email address.',
      }),
    ).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      tree.root.findByProps({ label: 'OK' }).props.onPress();
    });
    expect(store.getState().alert.visible).toBe(false);
  });

  test('LoginScreen Continue With Google sends idToken + rememberMe and stores session', async () => {
    const googleUser = {
      id: 22,
      name: 'Google User',
      email: 'google@example.com',
      phone: null,
      avatar_url: 'https://lh3.googleusercontent.com/a/avatar',
      auth_provider: 'google',
      status: 'active',
    };
    mockGoogleSignIn.mockResolvedValueOnce({
      success: true,
      data: {
        user: googleUser,
        accessToken: 'google-access-jwt',
        refreshToken: 'google-refresh-tok',
        tokenType: 'Bearer',
        expiresIn: '15m',
      },
    });
    const onGoogle = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<LoginScreen onGoogle={onGoogle} />, store);
    });

    await ReactTestRenderer.act(async () => {
      tree.root
        .findByProps({ accessibilityRole: 'checkbox' })
        .props.onPress();
    });

    await ReactTestRenderer.act(async () => {
      await tree.root
        .findByProps({ label: 'Continue With Google' })
        .props.onPress();
    });

    expect(GoogleSignin.configure).toHaveBeenCalledWith({
      webClientId:
        '918526508889-pum8jres7qu3e9n18665bujoefqk57ee.apps.googleusercontent.com',
    });
    expect(GoogleSignin.hasPlayServices).toHaveBeenCalledWith({
      showPlayServicesUpdateDialog: true,
    });
    expect(GoogleSignin.signOut).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.signIn).toHaveBeenCalledTimes(1);
    expect(mockGoogleSignIn).toHaveBeenCalledWith({
      idToken: 'eyJmockGoogleIdToken',
      rememberMe: true,
    });
    expect(store.getState().auth.user).toEqual(googleUser);
    expect(store.getState().auth.accessToken).toBe('google-access-jwt');
    expect(onGoogle).toHaveBeenCalledTimes(1);
  });

  test('LoginScreen ignores cancelled Google sign-in without showing alert', async () => {
    (GoogleSignin.signIn as jest.Mock).mockResolvedValueOnce({
      type: 'cancelled',
      data: null,
    });
    const onGoogle = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<LoginScreen onGoogle={onGoogle} />, store);
    });

    await ReactTestRenderer.act(async () => {
      await tree.root
        .findByProps({ label: 'Continue With Google' })
        .props.onPress();
    });

    expect(mockGoogleSignIn).not.toHaveBeenCalled();
    expect(onGoogle).not.toHaveBeenCalled();
    expect(store.getState().alert.visible).toBe(false);
  });

  test('SignUpScreen Continue With Google handles backend ACCOUNT_CONFLICT error alert', async () => {
    mockGoogleSignIn.mockRejectedValueOnce({
      response: {
        status: 409,
        data: {
          success: false,
          error: {
            code: 'ACCOUNT_CONFLICT',
            message: 'Email already has a password account: use email login',
          },
        },
      },
    });
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <>
          <SignUpScreen />
          <AppAlertModal />
        </>,
        store,
      );
    });

    await ReactTestRenderer.act(async () => {
      await tree.root
        .findByProps({ label: 'Continue With Google' })
        .props.onPress();
    });

    expect(store.getState().alert).toEqual({
      visible: true,
      variant: 'error',
      title: 'Sign Up Error',
      message: 'Email already has a password account: use email login',
      code: 'ACCOUNT_CONFLICT',
      confirmLabel: 'OK',
    });
    expect(tree.root.findByProps({ children: 'ACCOUNT_CONFLICT' })).toBeTruthy();
  });

  test('SplashScreen renders light and dark variants matching brand theme', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SplashScreen />);
    });
    const lightRoot = tree.root.findByType(ReactNative.View);
    expect(lightRoot.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: '#FBFBFB' }),
      ]),
    );
    expect(
      tree.root.findByProps({ accessibilityLabel: 'Sawi logo' }),
    ).toBeTruthy();

    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<SplashScreen />);
    });
    const darkRoot = tree.root.findByType(ReactNative.View);
    expect(darkRoot.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ backgroundColor: '#46040D' }),
      ]),
    );
  });

  test('AppAlertModal renders common success alert for login and dismisses on OK', async () => {
    const store = createAppStore();
    store.dispatch(
      showSuccessAlert({
        title: 'Login Successful',
        message: 'You are now logged in.',
      }),
    );
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppAlertModal />, store);
    });

    expect(
      tree.root.findByProps({ accessibilityLabel: 'Success' }),
    ).toBeTruthy();
    expect(
      tree.root.findByProps({ children: 'Login Successful' }),
    ).toBeTruthy();
    expect(
      tree.root.findByProps({ children: 'You are now logged in.' }),
    ).toBeTruthy();

    await ReactTestRenderer.act(async () => {
      tree.root.findByProps({ label: 'OK' }).props.onPress();
    });
    expect(store.getState().alert.visible).toBe(false);
    await ReactTestRenderer.act(async () => {
      tree.unmount();
    });
  });

  test('AppAlertModal automatically closes success alerts (login & OTP sent) after 3 seconds', async () => {
    jest.useFakeTimers();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    try {
      await ReactTestRenderer.act(async () => {
        tree = renderWithProviders(<AppAlertModal />, store);
      });

      // Login success alert auto-closes after 3000ms
      await ReactTestRenderer.act(async () => {
        store.dispatch(
          showSuccessAlert({
            title: 'Login Successful',
            message: 'You are now logged in.',
          }),
        );
      });
      expect(store.getState().alert.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(2999);
      });
      expect(store.getState().alert.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1);
      });
      expect(store.getState().alert.visible).toBe(false);

      // OTP sent alert also auto-closes after 3000ms
      await ReactTestRenderer.act(async () => {
        store.dispatch(
          showSuccessAlert({
            title: 'Code Sent',
            message: 'Verification code sent to your email.',
          }),
        );
      });
      expect(store.getState().alert.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(3000);
      });
      expect(store.getState().alert.visible).toBe(false);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
      jest.useRealTimers();
    }
  });
});
