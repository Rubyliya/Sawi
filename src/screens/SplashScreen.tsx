import React from 'react';
import {
  Image,
  StatusBar,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';

// Full-frame backgrounds exported from the Figma splash variants
// (390 x 844, decorative wave lines anchored to the bottom).
const lightBackground = require('../assets/Property 1=Light.png');
const darkBackground = require('../assets/Property 1=Dark.png');

// Gold logo on a transparent background. Used in both modes because
// Dark_logo.png has an opaque maroon fill that would show as a square
// on the near-black dark background.
const logo = require('../assets/Light_logo.png');

const FRAME_ASPECT_RATIO = 390 / 844;

const colors = {
  light: { background: '#FAFAFA' },
  dark: { background: '#0E0E0E' },
};

export default function SplashScreen() {
  const isDarkMode = useColorScheme() === 'dark';
  const theme = isDarkMode ? colors.dark : colors.light;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <Image
        source={isDarkMode ? darkBackground : lightBackground}
        style={styles.background}
        resizeMode="cover"
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
      <Image
        source={logo}
        style={styles.logo}
        resizeMode="contain"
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
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    aspectRatio: FRAME_ASPECT_RATIO,
  },
  logo: {
    width: 280,
    height: 280,
  },
});
