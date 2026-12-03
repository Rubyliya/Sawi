import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import type { SvgProps } from 'react-native-svg';

import { AuthColors, ColorMode, fonts } from '../theme';
import EyeSlashIcon from '../assets/auth/eye-slash.svg';
import CheckLight from '../assets/auth/check-light.svg';
import CheckDark from '../assets/auth/check-dark.svg';
import DividerLeftLight from '../assets/auth/divider-left-light.svg';
import DividerRightLight from '../assets/auth/divider-right-light.svg';
import DividerLeftDark from '../assets/auth/divider-left-dark.svg';
import DividerRightDark from '../assets/auth/divider-right-dark.svg';
import GoogleIcon from '../assets/auth/google.svg';

export type IconSpec = {
  Icon: React.FC<SvgProps>;
  width: number;
  height: number;
};

/* ---------------------------------------------------------------- Input */

type InputFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  icon: IconSpec;
  colors: AuthColors;
  password?: boolean;
};

export function InputField({
  label,
  icon,
  colors,
  password,
  ...inputProps
}: InputFieldProps) {
  const [hidden, setHidden] = useState(true);
  const { Icon } = icon;

  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputBox,
          { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
        ]}>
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
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={!hidden && styles.revealed}>
            <EyeSlashIcon width={18} height={18} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------- Checkbox */

type CheckboxProps = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  mode: ColorMode;
  colors: AuthColors;
  children: React.ReactNode;
  gap: number;
  accessibilityLabel: string;
};

export function Checkbox({
  checked,
  onChange,
  mode,
  colors,
  children,
  gap,
  accessibilityLabel,
}: CheckboxProps) {
  const Check = mode === 'dark' ? CheckDark : CheckLight;
  return (
    <View style={[styles.checkRow, { gap }]}>
      <Pressable
        onPress={() => onChange(!checked)}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={accessibilityLabel}
        style={styles.checkHit}>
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
}: {
  label: string;
  onPress?: () => void;
  colors: AuthColors;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.primaryBg, opacity: pressed ? 0.85 : 1 },
      ]}>
      <Text style={[styles.buttonText, { color: colors.primaryText }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function SocialButton({
  label,
  icon: Icon,
  onPress,
  colors,
}: {
  label: string;
  icon: React.FC<SvgProps>;
  onPress?: () => void;
  colors: AuthColors;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        styles.socialButton,
        { borderColor: colors.outline, opacity: pressed ? 0.7 : 1 },
      ]}>
      <Icon width={20} height={20} />
      <Text style={[styles.buttonText, { color: colors.text }]}>{label}</Text>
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
}: {
  mode: ColorMode;
  colors: AuthColors;
  AppleIcon: React.FC<SvgProps>;
  onGoogle?: () => void;
  onApple?: () => void;
}) {
  const Left = mode === 'dark' ? DividerLeftDark : DividerLeftLight;
  const Right = mode === 'dark' ? DividerRightDark : DividerRightLight;
  return (
    <View style={styles.socialBlock}>
      <View style={styles.dividerRow}>
        <View style={styles.dividerSlot}>
          <Left width={0.99525} height={105} style={styles.rotateLeft} />
        </View>
        <Text style={[styles.or, { color: colors.text }]}>Or</Text>
        <View style={styles.dividerSlot}>
          <Right width={0.99525} height={105} style={styles.rotateRight} />
        </View>
      </View>
      <View style={styles.socialButtons}>
        <SocialButton
          label="Continue With Google"
          icon={GoogleIcon}
          onPress={onGoogle}
          colors={colors}
        />
        <SocialButton
          label="Continue With Apple"
          icon={AppleIcon}
          onPress={onApple}
          colors={colors}
        />
      </View>
    </View>
  );
}

/* --------------------------------------------------------------- Footer */

export function FooterPrompt({
  prompt,
  action,
  onPress,
  colors,
}: {
  prompt: string;
  action: string;
  onPress?: () => void;
  colors: AuthColors;
}) {
  return (
    <Text style={[styles.footer, { color: colors.text }]}>
      {prompt}{' '}
      <Text
        onPress={onPress}
        accessibilityRole="link"
        style={[styles.underline, { color: colors.footerLink }]}>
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
    fontSize: 14,
    lineHeight: 18,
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
    fontSize: 12,
  },
  revealed: {
    opacity: 0.45,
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
    fontSize: 12,
    lineHeight: 20.76,
  },
  socialButtons: {
    alignSelf: 'stretch',
    gap: 12,
  },
  footer: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'center',
  },
  underline: {
    textDecorationLine: 'underline',
  },
});
