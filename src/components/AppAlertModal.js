import React, { useEffect } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle } from '../i18n';
import { PrimaryButton } from './AuthControls';
import { hideAlert } from '../store/alertSlice';
import { useAppDispatch, useAppSelector } from '../store';
import { authColors, fonts } from '../theme';
import ResetDoneDark from '../assets/auth/reset-done-dark.svg';
import ResetDoneLight from '../assets/auth/reset-done-light.svg';
export default function AppAlertModal() {
  const { t, i18n } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const isRtl = i18n.language === 'ar';
  const dispatch = useAppDispatch();
  const { visible, variant, title, message, code, confirmLabel } =
    useAppSelector(state => state.alert);
  const handleDismiss = () => {
    dispatch(hideAlert());
  };
  const isSuccess = variant === 'success';
  useEffect(() => {
    if (!visible || !isSuccess) {
      return undefined;
    }
    const timer = setTimeout(() => {
      dispatch(hideAlert());
    }, 3000);
    return () => clearTimeout(timer);
  }, [dispatch, isSuccess, message, title, visible]);
  const cardBg = mode === 'dark' ? '#171515' : colors.background;
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.08)';
  const codeBg =
    mode === 'dark' ? 'rgba(229,115,115,0.14)' : 'rgba(229,115,115,0.12)';
  const SuccessIcon = mode === 'dark' ? ResetDoneDark : ResetDoneLight;
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <View style={[styles.backdrop, getDirectionStyle(isRtl)]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel={t('alerts.dismiss')}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.card,
            { backgroundColor: cardBg, borderColor: cardBorder },
          ]}
        >
          {isSuccess ? (
            <View style={styles.successIconWrap}>
              <SuccessIcon
                width={64}
                height={64}
                accessibilityLabel="Success"
              />
            </View>
          ) : (
            <View style={styles.errorBadge}>
              <Text style={styles.errorBadgeText}>!</Text>
            </View>
          )}

          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>

          {!isSuccess && !!code && (
            <View style={[styles.codePill, { backgroundColor: codeBg }]}>
              <Text style={styles.codeText}>{code}</Text>
            </View>
          )}

          <Text style={[styles.message, { color: colors.text }]}>
            {message}
          </Text>

          <View style={styles.actions}>
            <PrimaryButton
              label={confirmLabel}
              colors={colors}
              onPress={handleDismiss}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
  },
  successIconWrap: {
    marginBottom: 14,
  },
  errorBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    borderColor: '#E57373',
    backgroundColor: 'rgba(229,115,115,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  errorBadgeText: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 30,
    color: '#E57373',
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
  },
  codePill: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  codeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.4,
    color: '#E57373',
  },
  message: {
    marginTop: 10,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  actions: {
    alignSelf: 'stretch',
    marginTop: 22,
  },
});
