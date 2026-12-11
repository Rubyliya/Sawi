import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle } from '../i18n';
import {
  clearAuthSession,
  clearRegistrationState,
  clearResetState,
} from '../store/authSlice';
import { showSuccessAlert } from '../store/alertSlice';
import { useAppDispatch, useAppSelector } from '../store';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import SignUpEmailScreen from '../screens/SignUpEmailScreen';
import SignUpScreen from '../screens/SignUpScreen';
import ForgotPasswordEmailScreen from '../screens/ForgotPasswordEmailScreen';
import OtpVerificationScreen from '../screens/OtpVerificationScreen';
import ResetPasswordScreen from '../screens/ResetPasswordScreen';
import PasswordResetDoneScreen from '../screens/PasswordResetDoneScreen';
import ProfileScreen from '../screens/ProfileScreen';
import HomeScreen from '../screens/HomeScreen';
import AppAlertModal from '../components/AppAlertModal';
import AppLoaderModal from '../components/AppLoaderModal';
const BACK_ROUTE = {
  profile: 'login',
  'signup-email': 'login',
  'signup-otp': 'signup-email',
  signup: 'signup-email',
  'forgot-email': 'login',
  'forgot-otp': 'forgot-email',
  'forgot-new-password': 'forgot-otp',
  'forgot-done': 'login',
};
export default function AppNavigator() {
  const { t, i18n } = useTranslation();
  const isDarkMode = useColorScheme() === 'dark';
  const dispatch = useAppDispatch();
  const signUpEmail = useAppSelector(state => state.auth.signUpEmail);
  const resetEmail = useAppSelector(state => state.auth.resetEmail);
  const existingProfile = useAppSelector(state => state.auth.profile);
  const language = useAppSelector(state => state.auth.language);
  const isRtl = (language || i18n.language) === 'ar';
  const [route, setRoute] = useState('splash');
  useEffect(() => {
    const timer = setTimeout(() => setRoute('onboarding'), 1800);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const prev = BACK_ROUTE[route];
      if (!prev) {
        return false;
      }
      setRoute(prev);
      return true;
    });
    return () => sub.remove();
  }, [route]);
  return (
    <View style={[styles.root, getDirectionStyle(isRtl)]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      {route === 'splash' && <SplashScreen />}
      {route === 'onboarding' && (
        <OnboardingScreen onFinish={() => setRoute('login')} />
      )}
      {route === 'login' && (
        <LoginScreen
          onLogin={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.loginSuccessTitle'),
                message: t('alerts.loginSuccessMessage'),
              }),
            );
            setRoute('home');
          }}
          onProfileRequired={() => setRoute('profile')}
          onGoogle={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.loginSuccessTitle'),
                message: t('alerts.googleLoginMessage'),
              }),
            );
            setRoute('home');
          }}
          onGoogleProfileRequired={() => setRoute('profile')}
          onForgotPassword={() => setRoute('forgot-email')}
          onSignUp={() => setRoute('signup-email')}
        />
      )}
      {route === 'profile' && (
        <ProfileScreen
          onBack={() => {
            if (existingProfile) {
              setRoute('home');
            } else {
              dispatch(clearAuthSession());
              setRoute('login');
            }
          }}
          onComplete={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.profileSavedTitle'),
                message: t('alerts.profileSavedMessage'),
              }),
            );
            setRoute('home');
          }}
        />
      )}
      {route === 'home' && (
        <HomeScreen
          onEditProfile={() => setRoute('profile')}
          onLogout={() => {
            dispatch(clearAuthSession());
            setRoute('login');
          }}
        />
      )}
      {route === 'signup-email' && (
        <SignUpEmailScreen
          onSendCode={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.codeSentTitle'),
                message: t('alerts.codeSentMessage'),
              }),
            );
            setRoute('signup-otp');
          }}
          onLogin={() => {
            dispatch(clearRegistrationState());
            setRoute('login');
          }}
        />
      )}
      {route === 'signup-otp' && (
        <OtpVerificationScreen
          email={signUpEmail}
          flow="signup"
          onConfirm={() => setRoute('signup')}
          onResend={() =>
            dispatch(
              showSuccessAlert({
                title: t('alerts.codeSentTitle'),
                message: t('alerts.newCodeSentMessage'),
              }),
            )
          }
        />
      )}
      {route === 'signup' && (
        <SignUpScreen
          onSignUp={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.accountCreatedTitle'),
                message: t('alerts.accountCreatedMessage'),
              }),
            );
            setRoute('profile');
          }}
          onGoogle={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.loginSuccessTitle'),
                message: t('alerts.googleLoginMessage'),
              }),
            );
            setRoute('home');
          }}
          onGoogleProfileRequired={() => setRoute('profile')}
          onLogin={() => {
            dispatch(clearRegistrationState());
            setRoute('login');
          }}
        />
      )}
      {route === 'forgot-email' && (
        <ForgotPasswordEmailScreen
          onSendCode={() => {
            dispatch(
              showSuccessAlert({
                title: t('alerts.codeSentTitle'),
                message: t('alerts.codeSentMessage'),
              }),
            );
            setRoute('forgot-otp');
          }}
        />
      )}
      {route === 'forgot-otp' && (
        <OtpVerificationScreen
          email={resetEmail}
          flow="forgot"
          onConfirm={() => setRoute('forgot-new-password')}
          onResend={() =>
            dispatch(
              showSuccessAlert({
                title: t('alerts.codeSentTitle'),
                message: t('alerts.newCodeSentMessage'),
              }),
            )
          }
        />
      )}
      {route === 'forgot-new-password' && (
        <ResetPasswordScreen onConfirm={() => setRoute('forgot-done')} />
      )}
      {route === 'forgot-done' && (
        <PasswordResetDoneScreen
          onContinue={() => {
            dispatch(clearResetState());
            setRoute('login');
          }}
        />
      )}
      <AppLoaderModal />
      <AppAlertModal />
    </View>
  );
}
const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
