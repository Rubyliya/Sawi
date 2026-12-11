import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { fonts } from '../theme';
import EyeIcon from '../assets/auth/eye.svg';
import EyeSlashIcon from '../assets/auth/eye-slash.svg';
import CheckLight from '../assets/auth/check-light.svg';
import CheckDark from '../assets/auth/check-dark.svg';
import DividerLeftLight from '../assets/auth/divider-left-light.svg';
import DividerRightLight from '../assets/auth/divider-right-light.svg';
import DividerLeftDark from '../assets/auth/divider-left-dark.svg';
import DividerRightDark from '../assets/auth/divider-right-dark.svg';
import GoogleIcon from '../assets/auth/google.svg';
export function InputField({
  label,
  icon,
  colors,
  password,
  hasError = false,
  ...inputProps
}) {
  const [hidden, setHidden] = useState(true);
  const { t } = useTranslation();
  const { Icon } = icon;
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputBox,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
          hasError && styles.inputBoxError,
        ]}
      >
        <View style={styles.iconSlot}>
          <Icon width={icon.width} height={icon.height} />
        </View>
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          secureTextEntry={password ? hidden : inputProps.secureTextEntry}
          placeholderTextColor={colors.placeholder}
          style={[styles.input, { color: colors.inputText }]}
        />
        {password && (
          <Pressable
            onPress={() => setHidden(h => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={
              hidden ? t('auth.showPassword') : t('auth.hidePassword')
            }
          >
            {hidden ? (
              <EyeSlashIcon width={18} height={18} />
            ) : (
              <EyeIcon width={18} height={18} />
            )}
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function Checkbox({
  checked,
  onChange,
  mode,
  colors,
  children,
  gap,
  accessibilityLabel,
}) {
  const Check = mode === 'dark' ? CheckDark : CheckLight;
  return (
    <View style={[styles.checkRow, { gap }]}>
      <Pressable
        onPress={() => onChange(!checked)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={accessibilityLabel}
        style={styles.checkHit}
      >
        <View
          style={[
            styles.checkBox,
            checked
              ? { backgroundColor: colors.checkbox }
              : [styles.checkBoxEmpty, { borderColor: colors.checkbox }],
          ]}
        />
        {checked && <Check width={24} height={24} style={styles.checkMark} />}
      </Pressable>
      {children}
    </View>
  );
}
/* -------------------------------------------------------------- Buttons */
export function PrimaryButton({
  label,
  onPress,
  colors,
  loading = false,
  disabled = false,
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.primaryBg,
          opacity: isDisabled ? 0.65 : pressed ? 0.85 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primaryText} />
      ) : (
        <Text style={[styles.buttonText, { color: colors.primaryText }]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
function SocialButton({
  label,
  icon: Icon,
  onPress,
  colors,
  loading = false,
  disabled = false,
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        styles.socialButton,
        {
          borderColor: colors.outline,
          opacity: isDisabled ? 0.65 : pressed ? 0.7 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <>
          <Icon width={20} height={20} />
          <Text style={[styles.buttonText, { color: colors.text }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}
/* -------------------------------------------------- Divider + socials */
export function SocialLogin({
  mode,
  colors,
  AppleIcon,
  onGoogle,
  onApple,
  googleLoading = false,
  disabled = false,
}) {
  const { t } = useTranslation();
  const Left = mode === 'dark' ? DividerLeftDark : DividerLeftLight;
  const Right = mode === 'dark' ? DividerRightDark : DividerRightLight;
  return (
    <View style={styles.socialBlock}>
      <View style={styles.dividerRow}>
        <View style={styles.dividerSlot}>
          <Left width={0.99525} height={105} style={styles.rotateLeft} />
        </View>
        <Text style={[styles.or, { color: colors.text }]}>
          {t('common.or')}
        </Text>
        <View style={styles.dividerSlot}>
          <Right width={0.99525} height={105} style={styles.rotateRight} />
        </View>
      </View>
      <View style={styles.socialButtons}>
        <SocialButton
          label={t('auth.continueWithGoogle')}
          icon={GoogleIcon}
          onPress={onGoogle}
          colors={colors}
          loading={googleLoading}
          disabled={disabled}
        />
        <SocialButton
          label={t('auth.continueWithApple')}
          icon={AppleIcon}
          onPress={onApple}
          colors={colors}
          disabled={disabled}
        />
      </View>
    </View>
  );
}
/* --------------------------------------------------------------- Footer */
export function FooterPrompt({ prompt, action, onPress, colors }) {
  return (
    <Text style={[styles.footer, { color: colors.text }]}>
      {prompt}{' '}
      <Text
        onPress={onPress}
        accessibilityRole="link"
        style={[styles.underline, { color: colors.footerLink }]}
      >
        {action}
      </Text>
    </Text>
  );
}
const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  inputBox: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputBoxError: {
    borderColor: '#E57373',
  },
  iconSlot: {
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkHit: {
    width: 24,
    height: 24,
  },
  checkBox: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderRadius: 2,
  },
  checkBoxEmpty: {
    borderWidth: 1.5,
  },
  checkMark: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  button: {
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialButton: {
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
  },
  buttonText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  socialBlock: {
    gap: 24,
    alignItems: 'center',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerSlot: {
    width: 105,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotateLeft: {
    transform: [{ rotate: '-90deg' }],
  },
  rotateRight: {
    transform: [{ rotate: '90deg' }],
  },
  or: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 22,
  },
  socialButtons: {
    alignSelf: 'stretch',
    gap: 12,
  },
  footer: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
