import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import { useAppDispatch, useAppSelector } from '../store';
import { blockUser, unblockUser } from '../store/authSlice';
import { fonts, palette } from '../theme';
import { AuthWaves } from './AuthLayout';
import { EmptyBoxIcon, MoreVerticalIcon } from './HomeIcons';
import { SuccessCheckBadgeIcon } from './PostIcons';
import { AvatarPlaceholderIcon, BackChevronIcon } from './ProfileIcons';
import {
  ProfileHeaderBlock,
  ProfileSmartImage,
  ReviewsTabContent,
} from './ProfileSharedView';
import { VerifiedBadgeIcon } from './ProfileViewIcons';

export default function SellerProfileView({
  seller,
  sellerListings = [],
  mode,
  colors,
  onBack,
  onMessageSeller,
  onViewListingDetails,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const dispatch = useAppDispatch();
  const blockedUsers = useAppSelector(state => state.auth.blockedUsers);

  const [activeTab, setActiveTab] = useState('listings');
  const [menuOpen, setMenuOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [justBlocked, setJustBlocked] = useState(false);

  useEffect(() => {
    setActiveTab('listings');
    setMenuOpen(false);
    setBlockModalOpen(false);
    setJustBlocked(false);
  }, [seller?.id]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (blockModalOpen) {
        setBlockModalOpen(false);
        return true;
      }
      if (menuOpen) {
        setMenuOpen(false);
        return true;
      }
      onBack?.();
      return true;
    });
    return () => sub.remove();
  }, [blockModalOpen, menuOpen, onBack]);

  if (!seller) {
    return null;
  }

  const isBlocked = blockedUsers.some(u => u.id === seller.id);
  const sellerName = pickLocalizedText(seller.name, seller.nameAr, activeLang);
  const firstName = sellerName.split(' ')[0] || sellerName;
  const sellerLocation = pickLocalizedText(
    seller.location,
    seller.locationAr,
    activeLang,
  );
  const memberSince = pickLocalizedText(
    seller.memberSince,
    seller.memberSinceAr,
    activeLang,
  );
  const responseTime = pickLocalizedText(
    seller.responseTime,
    seller.responseTimeAr,
    activeLang,
  );
  const reviews = Array.isArray(seller.reviews) ? seller.reviews : [];
  const reviewsCount =
    typeof seller.reviewsCount === 'number'
      ? seller.reviewsCount
      : reviews.length;

  const cardWidth = Math.max(138, (windowWidth - 32 - 12) / 2);
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const iconBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const accentGold = mode === 'dark' ? palette.goldLight : palette.gold;
  const glowBg =
    mode === 'dark' ? 'rgba(70,5,13,0.75)' : 'rgba(234,194,113,0.28)';
  const glowStroke = mode === 'dark' ? palette.goldLight : palette.brand;
  const modalBg = mode === 'dark' ? '#161414' : colors.background;
  const outlineBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(12,13,13,0.35)';

  if (justBlocked) {
    return (
      <View
        style={[
          styles.container,
          getDirectionStyle(isRtl),
          { backgroundColor: colors.background },
        ]}
      >
        <AuthWaves mode={mode} />
        <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('profile.goBack')}
            style={({ pressed }) => [
              styles.topCircleBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <BackChevronIcon color={colors.text} size={18} />
          </Pressable>
        </View>

        <View style={styles.blockedDoneWrap}>
          <SuccessCheckBadgeIcon
            strokeColor={glowStroke}
            fillColor={glowBg}
            size={66}
          />
          <Text style={[styles.blockedDoneTitle, { color: colors.text }]}>
            {t('profileView.blockedDoneTitle', { name: sellerName })}
          </Text>
          <Text style={[styles.blockedDoneSub, { color: subtleColor }]}>
            {t('profileView.blockedDoneSubtitle')}
          </Text>
        </View>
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

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t('profile.goBack')}
            style={({ pressed }) => [
              styles.topCircleBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <BackChevronIcon color={colors.text} size={18} />
          </Pressable>

          <Pressable
            onPress={() => setMenuOpen(open => !open)}
            accessibilityRole="button"
            accessibilityLabel={t('profileView.moreOptionsA11y')}
            style={({ pressed }) => [
              styles.topCircleBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <MoreVerticalIcon color={colors.text} size={18} />
          </Pressable>
        </View>

        {menuOpen && (
          <View
            style={[
              styles.popoverMenu,
              {
                backgroundColor: modalBg,
                borderColor: cardBorder,
              },
            ]}
          >
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                if (isBlocked) {
                  dispatch(unblockUser(seller.id));
                } else {
                  setBlockModalOpen(true);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={
                isBlocked
                  ? t('profileView.unblockUser')
                  : t('profileView.blockUser')
              }
              style={styles.popoverItem}
            >
              <Text style={[styles.popoverText, { color: colors.text }]}>
                {isBlocked
                  ? t('profileView.unblockUser')
                  : t('profileView.blockUser')}
              </Text>
            </Pressable>
          </View>
        )}

        <ProfileHeaderBlock
          displayName={sellerName}
          avatarUri={seller.avatarUrl}
          rating={seller.rating || '4.8'}
          reviewsCount={reviewsCount}
          locationText={sellerLocation}
          memberSince={memberSince}
          primaryButtonLabel={t('profileView.message')}
          onPrimaryPress={() => onMessageSeller?.(seller)}
          listingsCount={seller.listingsCount ?? sellerListings.length}
          responseRate={seller.responseRate || '96%'}
          responseTime={responseTime}
          mode={mode}
          colors={colors}
        />

        <View style={[styles.tabsRow, { borderBottomColor: dividerColor }]}>
          {[
            { key: 'listings', label: t('profileView.tabListings'), count: null },
            {
              key: 'reviews',
              label: t('profileView.tabReviews'),
              count: reviewsCount > 0 ? reviewsCount : null,
            },
          ].map(tab => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
                style={[
                  styles.profileTabBtn,
                  active && [
                    styles.profileTabBtnActive,
                    { borderBottomColor: accentGold },
                  ],
                ]}
              >
                <Text
                  style={[
                    styles.profileTabText,
                    { color: active ? colors.text : subtleColor },
                  ]}
                >
                  {tab.label}
                  {tab.count !== null ? (
                    <Text style={{ color: accentGold }}>{` ${tab.count}`}</Text>
                  ) : null}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'listings' &&
          (sellerListings.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconStage}>
                <View style={[styles.emptyGlow, { backgroundColor: glowBg }]} />
                <EmptyBoxIcon
                  strokeColor={glowStroke}
                  badgeBgColor={colors.background}
                  size={68}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t('profileView.noActiveListingsTitle')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                {t('profileView.noActiveListingsSubtitle', { name: firstName })}
              </Text>
            </View>
          ) : (
            <View style={styles.gridWrap}>
              {sellerListings.map(item => {
                const title = pickLocalizedText(
                  item.title,
                  item.titleAr,
                  activeLang,
                );
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => onViewListingDetails?.(item)}
                    accessibilityRole="button"
                    accessibilityLabel={title}
                    style={({ pressed }) => [
                      styles.gridCard,
                      {
                        width: cardWidth,
                        borderColor: cardBorder,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <ProfileSmartImage
                      source={item.image}
                      fallbackSource={item.fallbackImage}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                      accessibilityLabel={title}
                    />
                    <View
                      style={[StyleSheet.absoluteFill, styles.cardGradient]}
                    />
                    <View style={styles.cardBottom}>
                      <Text style={styles.cardTitle} numberOfLines={1}>
                        {title}
                      </Text>
                      <Text
                        style={[styles.cardPrice, { color: palette.goldLight }]}
                      >
                        {`${t('common.currency')} ${item.priceAmount}`}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

        {activeTab === 'reviews' && (
          <ReviewsTabContent
            reviews={reviews}
            breakdown={seller.breakdown}
            rating={seller.rating || '4.8'}
            reviewsCount={reviewsCount}
            emptySubtitle={t('profileView.noReviewsSellerSubtitle', {
              name: firstName,
            })}
            mode={mode}
            colors={colors}
          />
        )}
      </ScrollView>

      <Modal
        visible={blockModalOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setBlockModalOpen(false)}
      >
        <View style={[styles.modalBackdrop, getDirectionStyle(isRtl)]}>
          <View
            style={[
              styles.blockModalCard,
              { backgroundColor: modalBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.blockAvatarWrap}>
              <View
                style={[styles.blockAvatarCircle, { borderColor: accentGold }]}
              >
                {seller.avatarUrl ? (
                  <Image
                    source={{ uri: seller.avatarUrl }}
                    style={styles.avatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <AvatarPlaceholderIcon color={accentGold} size={36} />
                )}
              </View>
              <View style={styles.blockBadgePos}>
                <VerifiedBadgeIcon
                  bgColor={accentGold}
                  checkColor={palette.ink}
                  size={18}
                />
              </View>
            </View>

            <Text style={[styles.blockModalTitle, { color: colors.text }]}>
              {t('profileView.blockConfirmTitle', { name: sellerName })}
            </Text>
            <Text style={[styles.blockModalBody, { color: subtleColor }]}>
              {t('profileView.blockConfirmBody')}
            </Text>

            <View style={styles.blockModalActions}>
              <Pressable
                onPress={() => setBlockModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                style={({ pressed }) => [
                  styles.modalCancelBtn,
                  {
                    borderColor: outlineBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text style={[styles.modalCancelText, { color: colors.text }]}>
                  {t('common.cancel')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setBlockModalOpen(false);
                  dispatch(blockUser(seller));
                  setJustBlocked(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={t('profileView.blockButton')}
                style={({ pressed }) => [
                  styles.modalBlockBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.modalBlockText, { color: colors.primaryText }]}
                >
                  {t('profileView.blockButton')}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    paddingBottom: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  topCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popoverMenu: {
    position: 'absolute',
    top: 94,
    right: 16,
    zIndex: 30,
    borderRadius: 10,
    borderWidth: 1,
    minWidth: 150,
    overflow: 'hidden',
  },
  popoverItem: {
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  popoverText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14.5,
  },
  tabsRow: {
    flexDirection: 'row',
    marginTop: 18,
    borderBottomWidth: 1,
    paddingHorizontal: 12,
  },
  profileTabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  profileTabBtnActive: {
    borderBottomWidth: 2,
  },
  profileTabText: {
    fontFamily: fonts.heading,
    fontSize: 14.5,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  gridCard: {
    height: 214,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
    justifyContent: 'flex-end',
  },
  cardGradient: {
    backgroundImage:
      'linear-gradient(180deg, rgba(0,0,0,0.04) 0%, rgba(0,0,0,0.18) 52%, rgba(0,0,0,0.88) 100%)',
  },
  cardBottom: {
    paddingHorizontal: 10,
    paddingBottom: 10,
    gap: 2,
  },
  cardTitle: {
    fontFamily: fonts.heading,
    fontSize: 14,
    lineHeight: 19,
    color: palette.white,
  },
  cardPrice: {
    fontFamily: fonts.heading,
    fontSize: 13,
    lineHeight: 17,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 44,
  },
  emptyIconStage: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
    top: 12,
    left: 12,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 270,
  },
  blockedDoneWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  blockedDoneTitle: {
    fontFamily: fonts.heading,
    fontSize: 23,
    lineHeight: 29,
    textAlign: 'center',
    marginTop: 8,
  },
  blockedDoneSub: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    maxWidth: 260,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  blockModalCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  blockAvatarWrap: {
    position: 'relative',
    marginBottom: 14,
  },
  blockAvatarCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  blockBadgePos: {
    position: 'absolute',
    right: -2,
    bottom: 0,
  },
  blockModalTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    textAlign: 'center',
    marginBottom: 8,
  },
  blockModalBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  blockModalActions: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  modalBlockBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBlockText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
});
