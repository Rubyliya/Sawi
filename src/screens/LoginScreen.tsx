import React, { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';

import AuthLayout from '../components/AuthLayout';
import {
  Checkbox,
  FooterPrompt,
  InputField,
  PrimaryButton,
  SocialLogin,
} from '../components/AuthControls';
import { authColors, ColorMode, fonts } from '../theme';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
import AppleLight from '../assets/auth/apple-light.svg';
import AppleDark from '../assets/auth/apple-dark.svg';
import MailIcon from '../assets/auth/mail.svg';
import LockIcon from '../assets/auth/lock.svg';

type Props = {
  onLogin?: (credentials: {
    email: string;
    password: string;
    remember: boolean;
  }) => void;
  onForgotPassword?: () => void;
  onSignUp?: () => void;
  onGoogle?: () => void;
  onApple?: () => void;
};

export default function LoginScreen({
  onLogin,
  onForgotPassword,
  onSignUp,
  onGoogle,
  onApple,
}: Props) {
  const mode: ColorMode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);

  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title="Welcome Back"
      subtitle="Log in to keep browsing, chatting, and selling.">
      <View style={styles.form}>
        <InputField
          label="Email"
          icon={{ Icon: MailIcon, width: 16.125, height: 13.875 }}
          colors={colors}
          value={email}
          onChangeText={setEmail}
          placeholder="JohnDoe@gmail.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <View>
          <InputField
            label="Password"
            icon={{ Icon: LockIcon, width: 18, height: 18 }}
            colors={colors}
            password
            value={password}
            onChangeText={setPassword}
            placeholder="*********"
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
          />
          <View style={styles.optionsRow}>
            <Checkbox
              checked={remember}
              onChange={setRemember}
              mode={mode}
              colors={colors}
              gap={4}
              accessibilityLabel="Remember me">
              <Text style={[styles.small, { color: colors.text }]}>
                Remember me
              </Text>
            </Checkbox>
            <Text
              onPress={onForgotPassword}
              accessibilityRole="link"
              style={[styles.forgot, { color: colors.link }]}>
              Forgot Password
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label="Login"
          colors={colors}
          onPress={() => onLogin?.({ email, password, remember })}
        />
        <SocialLogin
          mode={mode}
          colors={colors}
          AppleIcon={mode === 'dark' ? AppleDark : AppleLight}
          onGoogle={onGoogle}
          onApple={onApple}
        />
        <FooterPrompt
          prompt="Dont have an account?"
          action="Sign up"
          onPress={onSignUp}
          colors={colors}
        />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    marginTop: 28,
    gap: 24,
  },
  optionsRow: {
    height: 36,
    paddingTop: 6,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  forgot: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  actions: {
    marginTop: 30,
    gap: 14,
  },
});
