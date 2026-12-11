import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { fonts } from '../theme';
import { getPasswordRequirements } from '../utils/validation';

const TOTAL_SEGMENTS = 5;

function getStrengthMeta(metCount, t) {
  if (metCount >= 5) {
    return {
      label: t('auth.passwordStrengthStrong'),
      color: '#22C55E',
      bg: 'rgba(34, 197, 94, 0.16)',
    };
  }
  if (metCount === 4) {
    return {
      label: t('auth.passwordStrengthGood'),
      color: '#3B82F6',
      bg: 'rgba(59, 130, 246, 0.14)',
    };
  }
  if (metCount === 3) {
    return {
      label: t('auth.passwordStrengthFair'),
      color: '#F59E0B',
      bg: 'rgba(245, 158, 11, 0.14)',
    };
  }
  return {
    label: t('auth.passwordStrengthWeak'),
    color: '#E57373',
    bg: 'rgba(229, 115, 115, 0.14)',
  };
}

export default function PasswordRequirements({ password, mode, colors }) {
  const { t } = useTranslation();
  const { rules, metCount } = getPasswordRequirements(password);
  const strength = getStrengthMeta(metCount, t);
  const hasTyped = password.length > 0;

  const cardBg = mode === 'dark' ? 'rgba(255,255,255,0.06)' : colors.inputBg;
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const idleBarBg =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(136,142,145,0.22)';
  const mutedText =
    mode === 'dark' ? 'rgba(255,255,255,0.62)' : 'rgba(80,80,80,0.85)';
  const idleCircleBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.35)' : 'rgba(80,80,80,0.4)';

  return (
    <View
      accessibilityLabel="Password requirements"
      style={[
        styles.card,
        { backgroundColor: cardBg, borderColor: cardBorder },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: mutedText }]}>
          {t('auth.passwordRequirementsTitle')}
        </Text>
        {hasTyped && (
          <View style={[styles.badge, { backgroundColor: strength.bg }]}>
            <View
              style={[styles.badgeDot, { backgroundColor: strength.color }]}
            />
            <Text style={[styles.badgeText, { color: strength.color }]}>
              {strength.label}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.barsRow}>
        {Array.from({ length: TOTAL_SEGMENTS }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.barSegment,
              {
                backgroundColor:
                  index < metCount ? strength.color : idleBarBg,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.rulesList}>
        {rules.map(rule => (
          <View key={rule.key} style={styles.ruleRow}>
            <View
              style={[
                styles.ruleIcon,
                rule.met
                  ? styles.ruleIconMet
                  : [styles.ruleIconIdle, { borderColor: idleCircleBorder }],
              ]}
            >
              {rule.met && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <Text
              style={[
                styles.ruleText,
                { color: rule.met ? colors.text : mutedText },
              ]}
            >
              {rule.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
  },
  barsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  barSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  rulesList: {
    gap: 7,
    marginTop: 2,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleIcon: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleIconMet: {
    backgroundColor: '#22C55E',
  },
  ruleIconIdle: {
    borderWidth: 1.25,
  },
  checkMark: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 12,
  },
  ruleText: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
});
