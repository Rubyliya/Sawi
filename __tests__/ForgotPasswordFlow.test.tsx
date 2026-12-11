import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/mail.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/lock.svg', () => 'SvgMock');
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

const mockForgotPassword = jest.fn();
const mockVerifyResetOtp = jest.fn();
const mockResetPassword = jest.fn();

jest.mock('../src/services/api/AuthApi', () => ({
  forgotPassword: (params: unknown) => mockForgotPassword(params),
  verifyResetOtp: (params: unknown) => mockVerifyResetOtp(params),
  resetPassword: (params: unknown) => mockResetPassword(params),
}));

import ForgotPasswordEmailScreen from '../src/screens/ForgotPasswordEmailScreen';
import OtpVerificationScreen from '../src/screens/OtpVerificationScreen';
import ResetPasswordScreen from '../src/screens/ResetPasswordScreen';
import PasswordResetDoneScreen from '../src/screens/PasswordResetDoneScreen';
import LoginScreen from '../src/screens/LoginScreen';
import { createAppStore } from '../src/store';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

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

describe('Forgot password flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockForgotPassword.mockResolvedValue({
      success: true,
      data: { message: 'Verification code has been sent to your email.' },
    });
    mockVerifyResetOtp.mockResolvedValue({
      success: true,
      message: 'OTP verified successfully',
      data: { resetToken: 'reset-token-123', expiresIn: 600 },
    });
    mockResetPassword.mockResolvedValue({
      success: true,
      data: { message: 'Password reset successfully. Please log in again.' },
    });
  });

  test('LoginScreen triggers onForgotPassword when Forgot Password is pressed', async () => {
    const onForgotPassword = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(() => {
      tree = renderWithProviders(
        <LoginScreen onForgotPassword={onForgotPassword} />,
      );
    });

    const forgotLink = tree.root.findByProps({
      children: 'Forgot Password',
    });
    await ReactTestRenderer.act(() => {
      forgotLink.props.onPress();
    });

    expect(onForgotPassword).toHaveBeenCalledTimes(1);
  });

  test('ForgotPasswordEmailScreen validates and submits email', async () => {
    const onSendCode = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(() => {
      tree = renderWithProviders(
        <ForgotPasswordEmailScreen onSendCode={onSendCode} />,
        store,
      );
    });

    const sendButton = tree.root.findByProps({ label: 'Send Code' });
    await ReactTestRenderer.act(async () => {
      await sendButton.props.onPress();
    });
    expect(mockForgotPassword).not.toHaveBeenCalled();
    expect(onSendCode).not.toHaveBeenCalled();

    const emailInput = tree.root.findByProps({ accessibilityLabel: 'Email' });
    await ReactTestRenderer.act(() => {
      emailInput.props.onChangeText('khalid@gmail.com');
    });
    await ReactTestRenderer.act(async () => {
      await sendButton.props.onPress();
    });

    expect(mockForgotPassword).toHaveBeenCalledWith({
      email: 'khalid@gmail.com',
    });
    expect(store.getState().auth.resetEmail).toBe('khalid@gmail.com');
    expect(onSendCode).toHaveBeenCalledWith('khalid@gmail.com');
  });

  test('OtpVerificationScreen masks email, validates 5 digits, stores resetToken, and submits OTP', async () => {
    const onConfirm = jest.fn();
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(() => {
      tree = renderWithProviders(
        <OtpVerificationScreen email="khalid@gmail.com" onConfirm={onConfirm} />,
        store,
      );
    });

    try {
      const subtitle = tree.root.findByProps({
        children:
          'We have sent a verification code on your email address k******@gmail.com',
      });
      expect(subtitle).toBeTruthy();

      const confirmButton = tree.root.findByProps({ label: 'Confirm' });
      await ReactTestRenderer.act(async () => {
        await confirmButton.props.onPress();
      });
      expect(mockVerifyResetOtp).not.toHaveBeenCalled();
      expect(onConfirm).not.toHaveBeenCalled();

      const firstBox = tree.root.findByProps({
        accessibilityLabel: 'OTP digit 1',
      });
      await ReactTestRenderer.act(() => {
        firstBox.props.onChangeText('12345');
      });
      await ReactTestRenderer.act(async () => {
        await confirmButton.props.onPress();
      });

      expect(mockVerifyResetOtp).toHaveBeenCalledWith({
        email: 'khalid@gmail.com',
        otp: '12345',
      });
      expect(store.getState().auth.resetToken).toBe('reset-token-123');
      expect(onConfirm).toHaveBeenCalledWith('12345', {
        success: true,
        message: 'OTP verified successfully',
        data: { resetToken: 'reset-token-123', expiresIn: 600 },
      });
    } finally {
      await ReactTestRenderer.act(() => {
        tree.unmount();
      });
    }
  });

  test('ResetPasswordScreen validates matching passwords and submits resetToken', async () => {
    const onConfirm = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(() => {
      tree = renderWithProviders(
        <ResetPasswordScreen
          resetToken="reset-token-123"
          onConfirm={onConfirm}
        />,
      );
    });

    const newInput = tree.root.findByProps({
      accessibilityLabel: 'New Password',
    });
    const reenterInput = tree.root.findByProps({
      accessibilityLabel: 'Re-enter Password',
    });
    const confirmButton = tree.root.findByProps({ label: 'Confirm' });

    await ReactTestRenderer.act(() => {
      newInput.props.onChangeText('NewSecret@456');
      reenterInput.props.onChangeText('Mismatch@456');
    });
    await ReactTestRenderer.act(async () => {
      await confirmButton.props.onPress();
    });
    expect(mockResetPassword).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();

    await ReactTestRenderer.act(() => {
      reenterInput.props.onChangeText('NewSecret@456');
    });
    await ReactTestRenderer.act(async () => {
      await confirmButton.props.onPress();
    });
    expect(mockResetPassword).toHaveBeenCalledWith({
      resetToken: 'reset-token-123',
      newPassword: 'NewSecret@456',
      confirmPassword: 'NewSecret@456',
    });
    expect(onConfirm).toHaveBeenCalledWith('NewSecret@456');
  });

  test('PasswordResetDoneScreen triggers onContinue', async () => {
    const onContinue = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(() => {
      tree = renderWithProviders(
        <PasswordResetDoneScreen onContinue={onContinue} />,
      );
    });

    const continueButton = tree.root.findByProps({ label: 'Continue' });
    await ReactTestRenderer.act(() => {
      continueButton.props.onPress();
    });

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
