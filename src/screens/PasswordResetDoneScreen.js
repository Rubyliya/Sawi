import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AuthWaves } from '../components/AuthLayout';
import { PrimaryButton } from '../components/AuthControls';
import { getDirectionStyle } from '../i18n';
import { authColors, fonts } from '../theme';
import ResetDoneDark from '../assets/auth/reset-done-dark.svg';
import ResetDoneLight from '../assets/auth/reset-done-light.svg';
export default function PasswordResetDoneScreen({ onContinue }) {
  const { t, i18n } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const insets = useSafeAreaInsets();
  const isRtl = i18n.language === 'ar';
  const ResetDoneIcon = mode === 'dark' ? ResetDoneDark : ResetDoneLight;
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

      <View
        style={[
          styles.content,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom + 48,
          },
        ]}
      >
        <ResetDoneIcon
          width={92}
          height={92}
          accessibilityLabel={t('common.success')}
        />

        <View style={styles.copy}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t('auth.resetDoneTitle')}
          </Text>
          <Text style={[styles.subtitle, { color: colors.text }]}>
            {t('auth.resetDoneSubtitle')}
          </Text>
        </View>

        <View style={styles.buttonWrap}>
          <PrimaryButton
            label={t('common.continue')}
            colors={colors}
            onPress={onContinue}
          />
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    marginTop: 20,
    gap: 6,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 35,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  buttonWrap: {
    alignSelf: 'stretch',
    marginTop: 28,
  },
});
