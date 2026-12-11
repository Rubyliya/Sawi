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
import { useTranslation } from 'react-i18next';
import { getDirectionStyle } from '../i18n';
import { fonts } from '../theme';
import LanguageToggle from './LanguageToggle';
import WavesLight from '../assets/auth/waves-light.svg';
import WavesDark from '../assets/auth/waves-dark.svg';
const FRAME_W = 390;
// "BG" component: 1174.593 x 409.414 wave group at (-252, 607) in an 844pt frame,
// i.e. it overflows the frame bottom by 172.414pt.
const WAVES = {
  width: 1174.593,
  height: 409.414,
  left: -252,
  bottom: -172.414,
};
export function AuthWaves({ mode }) {
  const { width } = useWindowDimensions();
  const scale = width / FRAME_W;
  const Waves = mode === 'dark' ? WavesDark : WavesLight;
  return (
    <Waves
      width={WAVES.width * scale}
      height={WAVES.height * scale}
      style={[
        styles.waves,
        { left: WAVES.left * scale, bottom: WAVES.bottom * scale },
      ]}
    />
  );
}
export default function AuthLayout({
  mode,
  colors,
  Logo,
  title,
  subtitle,
  children,
}) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <AuthWaves mode={mode} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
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
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <Logo
              width={143}
              height={52.5306}
              accessibilityLabel={t('common.sawi')}
            />
            <LanguageToggle mode={mode} colors={colors} />
          </View>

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
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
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
