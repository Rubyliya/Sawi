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
import UserIcon from '../assets/auth/user.svg';
import MailIcon from '../assets/auth/mail.svg';
import CallIcon from '../assets/auth/call.svg';
import LockIcon from '../assets/auth/lock.svg';

type Props = {
  onSignUp?: (details: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) => void;
  onLogin?: () => void;
  onTerms?: () => void;
  onPrivacy?: () => void;
  onGoogle?: () => void;
  onApple?: () => void;
};

export default function SignUpScreen({
  onSignUp,
  onLogin,
  onTerms,
  onPrivacy,
  onGoogle,
  onApple,
}: Props) {
  const mode: ColorMode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);

  return (
    <AuthLayout
      mode={mode}
      colors={colors}
      Logo={mode === 'dark' ? LogoDark : LogoLight}
      title="Create Your Account"
      subtitle="Join Dubai's fastest-growing marketplace.">
      <View style={styles.form}>
        <InputField
          label="Full Name"
          icon={{ Icon: UserIcon, width: 18, height: 18 }}
          colors={colors}
          value={fullName}
          onChangeText={setFullName}
          placeholder="John Doe"
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
        />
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
        />
        <InputField
          label="Phone"
          icon={{ Icon: CallIcon, width: 18, height: 18 }}
          colors={colors}
          value={phone}
          onChangeText={setPhone}
          placeholder="+1234567890"
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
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
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <View style={styles.termsRow}>
            <Checkbox
              checked={agreed}
              onChange={setAgreed}
              mode={mode}
              colors={colors}
              gap={10}
              accessibilityLabel="I agree to the Terms of Service and Privacy Policy">
              <Text style={[styles.small, { color: colors.text }]}>
                I agree to the{' '}
                <Text
                  onPress={onTerms}
                  style={[styles.link, { color: colors.legalLink }]}>
                  Terms of Service
                </Text>{' '}
                and{' '}
                <Text
                  onPress={onPrivacy}
                  style={[styles.link, { color: colors.legalLink }]}>
                  Privacy Policy
                </Text>
              </Text>
            </Checkbox>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <PrimaryButton
          label="Sign Up"
          colors={colors}
          onPress={() => onSignUp?.({ fullName, email, phone, password })}
        />
        <SocialLogin
          mode={mode}
          colors={colors}
          AppleIcon={mode === 'dark' ? AppleDark : AppleLight}
          onGoogle={onGoogle}
          onApple={onApple}
        />
        <FooterPrompt
          prompt="Already have an account?"
          action="Login"
          onPress={onLogin}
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
  termsRow: {
    height: 36,
    justifyContent: 'flex-end',
  },
  small: {
    fontFamily: fonts.regular,
    fontSize: 12,
  },
  link: {
    textDecorationLine: 'underline',
  },
  actions: {
    marginTop: 30,
    gap: 14,
  },
});
