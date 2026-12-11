import React from 'react';
import {
  StatusBar,
  StyleSheet,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
const LOGO_ASPECT_RATIO = 143 / 52.5306;
const colors = {
  light: { background: '#FBFBFB' },
  dark: { background: '#46040D' },
};
export default function SplashScreen() {
  const isDarkMode = useColorScheme() === 'dark';
  const theme = isDarkMode ? colors.dark : colors.light;
  const { width } = useWindowDimensions();
  const logoWidth = Math.min(width * 0.8, 320);
  const logoHeight = logoWidth / LOGO_ASPECT_RATIO;
  const Logo = isDarkMode ? LogoDark : LogoLight;
  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <Logo
        width={logoWidth}
        height={logoHeight}
        accessibilityLabel="Sawi logo"
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
