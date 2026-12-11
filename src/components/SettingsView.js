import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle, normalizeAppLanguage, pickLocalizedText } from '../i18n';
import { useAppDispatch, useAppSelector } from '../store';
import { unblockUser } from '../store/authSlice';
import { fonts, palette } from '../theme';
import { PrimaryButton } from './AuthControls';
import { AuthWaves } from './AuthLayout';
import { ChevronRightIcon } from './HomeIcons';
import LanguageToggle from './LanguageToggle';
import { AvatarPlaceholderIcon, BackChevronIcon } from './ProfileIcons';
import {
  BlockSlashIcon,
  GlobeIcon,
  UserCardIcon,
} from './ProfileViewIcons';

export default function SettingsView({
  mode,
  colors,
  user,
  onBack,
  onOpenEditProfile,
  onLogout,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const blockedUsers = useAppSelector(state => state.auth.blockedUsers);
  const [showingBlockedList, setShowingBlockedList] = useState(false);

  const backBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const cardBg =
    mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,13,13,0.04)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.08)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const ringColor = mode === 'dark' ? palette.goldLight : palette.gold;
  const rtlFlipStyle = isRtl ? { transform: [{ scaleX: -1 }] } : null;

  if (showingBlockedList) {
    return (
      <View
        style={[
          styles.container,
          getDirectionStyle(isRtl),
          { backgroundColor: colors.background },
        ]}
      >
        <AuthWaves mode={mode} />

        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Pressable
            onPress={() => setShowingBlockedList(false)}
            accessibilityRole="button"
            accessibilityLabel={t('profile.goBack')}
            style={({ pressed }) => [
              styles.backBtn,
              {
                backgroundColor: backBtnBg,
                borderColor: cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <BackChevronIcon color={colors.text} size={18} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('settings.blockedUsers')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {blockedUsers.length === 0 ? (
          <View style={styles.emptyBlocked}>
            <BlockSlashIcon color={ringColor} size={44} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('settings.noBlockedUsers')}
            </Text>
            <Text style={[styles.emptySub, { color: subtleColor }]}>
              {t('settings.noBlockedUsersSubtitle')}
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[
              styles.scrollBody,
              { paddingBottom: Math.max(24, insets.bottom + 14) },
            ]}
          >
            <View
              style={[
                styles.sectionCard,
                { backgroundColor: cardBg, borderColor: cardBorder },
              ]}
            >
              {blockedUsers.map((seller, idx) => {
                const sellerName = pickLocalizedText(
                  seller.name,
                  seller.nameAr,
                  activeLang,
                );
                const isLast = idx === blockedUsers.length - 1;
                return (
                  <View
                    key={seller.id}
                    style={[
                      styles.blockedRow,
                      !isLast && [
                        styles.blockedRowDivider,
                        { borderBottomColor: dividerColor },
                      ],
                    ]}
                  >
                    <View
                      style={[
                        styles.blockedAvatar,
                        { borderColor: ringColor },
                      ]}
                    >
                      <AvatarPlaceholderIcon color={ringColor} size={20} />
                    </View>
                    <View style={styles.blockedInfo}>
                      <Text
                        style={[styles.blockedName, { color: colors.text }]}
                        numberOfLines={1}
                      >
                        {sellerName}
                      </Text>
                      {!!seller.location && (
                        <Text
                          style={[styles.blockedLoc, { color: subtleColor }]}
                          numberOfLines={1}
                        >
                          {pickLocalizedText(
                            seller.location,
                            seller.locationAr,
                            activeLang,
                          )}
                        </Text>
                      )}
                    </View>
                    <Pressable
                      onPress={() => dispatch(unblockUser(seller.id))}
                      accessibilityRole="button"
                      accessibilityLabel={`${t('settings.unblock')} ${sellerName}`}
                      style={[
                        styles.unblockBtn,
                        { borderColor: ringColor },
                      ]}
                    >
                      <Text style={[styles.unblockText, { color: ringColor }]}>
                        {t('settings.unblock')}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <AuthWaves mode={mode} />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('profile.goBack')}
          style={({ pressed }) => [
            styles.backBtn,
            {
              backgroundColor: backBtnBg,
              borderColor: cardBorder,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <BackChevronIcon color={colors.text} size={18} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('settings.title')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollBody,
          { paddingBottom: Math.max(24, insets.bottom + 14) },
        ]}
      >
        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: subtleColor }]}>
            {t('settings.preferencesSection')}
          </Text>
          <View
            style={[
              styles.sectionCard,
              styles.languageCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.rowHeader}>
              <GlobeIcon color={ringColor} size={18} />
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('common.language')}
              </Text>
            </View>
            <LanguageToggle mode={mode} colors={colors} compact={false} />
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: subtleColor }]}>
            {t('settings.accountSection')}
          </Text>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <View
              style={[styles.infoRow, { borderBottomColor: dividerColor }]}
            >
              <Text style={[styles.infoKey, { color: subtleColor }]}>
                {t('settings.emailLabel')}
              </Text>
              <Text
                style={[styles.infoVal, { color: colors.text }]}
                numberOfLines={1}
              >
                {user?.email || t('settings.notProvided')}
              </Text>
            </View>

            <View
              style={[styles.infoRow, { borderBottomColor: dividerColor }]}
            >
              <Text style={[styles.infoKey, { color: subtleColor }]}>
                {t('settings.phoneLabel')}
              </Text>
              <Text
                style={[styles.infoVal, { color: colors.text }]}
                numberOfLines={1}
              >
                {user?.phone || t('settings.notProvided')}
              </Text>
            </View>

            <Pressable
              onPress={onOpenEditProfile}
              accessibilityRole="button"
              accessibilityLabel={t('profileView.editProfile')}
              style={({ pressed }) => [
                styles.navRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <View style={styles.rowHeader}>
                <UserCardIcon color={ringColor} size={18} />
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {t('profileView.editProfile')}
                </Text>
              </View>
              <View style={rtlFlipStyle}>
                <ChevronRightIcon color={subtleColor} size={16} />
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={[styles.sectionTitle, { color: subtleColor }]}>
            {t('settings.privacySection')}
          </Text>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: cardBg, borderColor: cardBorder },
            ]}
          >
            <Pressable
              onPress={() => setShowingBlockedList(true)}
              accessibilityRole="button"
              accessibilityLabel={t('settings.blockedUsers')}
              style={({ pressed }) => [
                styles.navRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <View style={styles.rowHeader}>
                <BlockSlashIcon color={ringColor} size={18} />
                <Text style={[styles.rowTitle, { color: colors.text }]}>
                  {t('settings.blockedUsers')}
                </Text>
              </View>
              <View style={styles.navRight}>
                <Text style={[styles.countPill, { color: subtleColor }]}>
                  {blockedUsers.length}
                </Text>
                <View style={rtlFlipStyle}>
                  <ChevronRightIcon color={subtleColor} size={16} />
                </View>
              </View>
            </Pressable>
          </View>
        </View>

        <View style={styles.logoutWrap}>
          <PrimaryButton
            label={t('home.logout')}
            colors={colors}
            onPress={onLogout}
          />
        </View>
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
  },
  headerSpacer: {
    width: 38,
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 18,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    paddingHorizontal: 2,
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  languageCard: {
    padding: 14,
    gap: 12,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  infoKey: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  infoVal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  navRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countPill: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  logoutWrap: {
    marginTop: 8,
  },
  emptyBlocked: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 8,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    marginTop: 6,
  },
  emptySub: {
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
  },
  blockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  blockedRowDivider: {
    borderBottomWidth: 1,
  },
  blockedAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  blockedInfo: {
    flex: 1,
    gap: 2,
  },
  blockedName: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  blockedLoc: {
    fontFamily: fonts.body,
    fontSize: 12.5,
  },
  unblockBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  unblockText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
  },
});
