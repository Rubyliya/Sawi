import React, { useEffect, useState } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import SplashScreen from '../screens/SplashScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import LoginScreen from '../screens/LoginScreen';
import SignUpScreen from '../screens/SignUpScreen';

type Route = 'splash' | 'onboarding' | 'login' | 'signup';

export default function AppNavigator() {
  const isDarkMode = useColorScheme() === 'dark';
  const [route, setRoute] = useState<Route>('splash');

  useEffect(() => {
    const timer = setTimeout(() => setRoute('onboarding'), 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      {route === 'splash' && <SplashScreen />}
      {route === 'onboarding' && (
        <OnboardingScreen onFinish={() => setRoute('login')} />
      )}
      {route === 'login' && (
        <LoginScreen onSignUp={() => setRoute('signup')} />
      )}
      {route === 'signup' && (
        <SignUpScreen onLogin={() => setRoute('login')} />
      )}
    </>
  );
}
