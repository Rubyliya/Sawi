import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { SvgProps } from 'react-native-svg';

import { AuthColors, ColorMode, fonts } from '../theme';
import WavesLight from '../assets/auth/waves-light.svg';
import WavesDark from '../assets/auth/waves-dark.svg';

const FRAME_W = 390;
// "BG" component: 1174.593 x 409.414 wave group at (-252, 607) in an 844pt frame,
// i.e. it overflows the frame bottom by 172.414pt.
const WAVES = { width: 1174.593, height: 409.414, left: -252, bottom: -172.414 };

type Props = {
  mode: ColorMode;
  colors: AuthColors;
  Logo: React.FC<SvgProps>;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export default function AuthLayout({
  mode,
  colors,
  Logo,
  title,
  subtitle,
  children,
}: Props) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scale = width / FRAME_W;
  const Waves = mode === 'dark' ? WavesDark : WavesLight;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <Waves
        width={WAVES.width * scale}
        height={WAVES.height * scale}
        style={[
          styles.waves,
          { left: WAVES.left * scale, bottom: WAVES.bottom * scale },
        ]}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              // Frame: 38pt status bar, logo at y=66.
              paddingTop: insets.top + 28,
              paddingBottom: Math.max(28, insets.bottom + 12),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <Logo width={143} height={52.5306} accessibilityLabel="Sawi" />

          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.subtitle, { color: colors.text }]}>
              {subtitle}
            </Text>
          </View>

          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  waves: {
    position: 'absolute',
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  header: {
    marginTop: 25.5,
    gap: 2,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 35,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
  },
});
