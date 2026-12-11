import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  DEFAULT_RATING_BREAKDOWN,
  DEFAULT_REVIEWS,
} from '../constants/profiles';
import {
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import { fonts, palette } from '../theme';
import { AuthWaves } from './AuthLayout';
import {
  EmptyBoxIcon,
  HeartIcon,
  MoreVerticalIcon,
} from './HomeIcons';
import {
  ProfileHeaderBlock,
  ProfileSmartImage,
  ReviewsTabContent,
} from './ProfileSharedView';
import { SettingsGearIcon } from './ProfileViewIcons';

export default function OwnProfileView({
  mode,
  colors,
  displayName,
  avatarUri,
  locationText,
  listings,
  favoriteListings,
  activeProfileTab: controlledProfileTab,
  onChangeProfileTab,
  listingFilter: controlledListingFilter,
  onChangeListingFilter,
  onToggleFavorite,
  onOpenSettings,
  onOpenEditProfile,
  onViewListingDetails,
  onEditListing,
  onMarkListingSold,
  onDeleteListing,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [internalProfileTab, setInternalProfileTab] = useState('listings');
  const [internalListingFilter, setInternalListingFilter] = useState('active');
  const [actionListing, setActionListing] = useState(null);

  const activeProfileTab = controlledProfileTab ?? internalProfileTab;
  const setActiveProfileTab = nextTab => {
    setInternalProfileTab(nextTab);
    onChangeProfileTab?.(nextTab);
  };

  const listingFilter = controlledListingFilter ?? internalListingFilter;
  const setListingFilter = nextFilter => {
    setInternalListingFilter(nextFilter);
    onChangeListingFilter?.(nextFilter);
  };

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
  const sheetBg = mode === 'dark' ? '#161414' : colors.background;

  const filteredListings = useMemo(
    () => listings.filter(item => item.status === listingFilter),
    [listingFilter, listings],
  );

  const reviewsCount = DEFAULT_REVIEWS.length;
  const favoritesCount = favoriteListings.length;

  const handleShareListing = async item => {
    setActionListing(null);
    const title = pickLocalizedText(item.title, item.titleAr, activeLang);
    try {
      await Share.share({
        message: t('home.shareMessage', {
          title,
          price: `${t('common.currency')} ${item.priceAmount}`,
          location: locationText,
        }),
      });
    } catch {
      // Ignore share cancellation.
    }
  };

  const renderEmptyListings = () => {
    const firstName = displayName.split(' ')[0] || displayName;
    const emptyTitle =
      listingFilter === 'removed'
        ? t('profileView.noRemovedListingsTitle')
        : listingFilter === 'sold'
        ? t('profileView.noSoldListingsTitle')
        : t('profileView.noActiveListingsTitle');
    const emptySub =
      listingFilter === 'removed'
        ? t('profileView.noRemovedListingsSubtitle')
        : listingFilter === 'sold'
        ? t('profileView.noSoldListingsSubtitle')
        : t('profileView.noActiveListingsSubtitle', { name: firstName });

    return (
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
          {emptyTitle}
        </Text>
        <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
          {emptySub}
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AuthWaves mode={mode} />

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.topActionsRow}>
          <Pressable
            onPress={onOpenSettings}
            accessibilityRole="button"
            accessibilityLabel={t('settings.openSettingsA11y')}
            style={({ pressed }) => [
              styles.topCircleBtn,
              {
                backgroundColor: iconBtnBg,
                borderColor: cardBorder,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <SettingsGearIcon color={colors.text} size={20} />
          </Pressable>
        </View>

        <ProfileHeaderBlock
          displayName={displayName}
          avatarUri={avatarUri}
          rating="4.8"
          reviewsCount={reviewsCount}
          locationText={locationText}
          memberSince={activeLang === 'ar' ? 'يناير 2024' : 'Jan 2024'}
          primaryButtonLabel={t('profileView.editProfile')}
          onPrimaryPress={onOpenEditProfile}
          listingsCount={listings.length}
          responseRate="96%"
          responseTime={activeLang === 'ar' ? '<1 ساعة' : '<1hr'}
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
            {
              key: 'favorites',
              label: t('profileView.tabFavorites'),
              count: favoritesCount > 0 ? favoritesCount : null,
            },
          ].map(tab => {
            const active = activeProfileTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveProfileTab(tab.key)}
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

        {activeProfileTab === 'listings' && (
          <View style={styles.listingsSection}>
            <View style={styles.filterPillsRow}>
              {[
                {
                  key: 'active',
                  label: t('profileView.filterActive'),
                  activeBg: accentGold,
                  activeText: palette.ink,
                  borderColor: accentGold,
                  idleText: accentGold,
                },
                {
                  key: 'removed',
                  label: t('profileView.filterRemoved'),
                  activeBg: '#E55353',
                  activeText: palette.white,
                  borderColor: '#E55353',
                  idleText: '#E55353',
                },
                {
                  key: 'sold',
                  label: t('profileView.filterSold'),
                  activeBg: mode === 'dark' ? palette.white : palette.ink,
                  activeText: mode === 'dark' ? palette.ink : palette.white,
                  borderColor:
                    mode === 'dark'
                      ? 'rgba(255,255,255,0.45)'
                      : 'rgba(12,13,13,0.45)',
                  idleText: colors.text,
                },
              ].map(pill => {
                const selected = listingFilter === pill.key;
                return (
                  <Pressable
                    key={pill.key}
                    onPress={() => setListingFilter(pill.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={pill.label}
                    style={[
                      styles.filterPill,
                      selected
                        ? {
                            backgroundColor: pill.activeBg,
                            borderColor: pill.activeBg,
                          }
                        : [
                            styles.filterPillIdle,
                            { borderColor: pill.borderColor },
                          ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        { color: selected ? pill.activeText : pill.idleText },
                      ]}
                    >
                      {pill.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {filteredListings.length === 0 ? (
              renderEmptyListings()
            ) : (
              <View style={styles.gridWrap}>
                {filteredListings.map(item => {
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

                      {item.status !== 'sold' && (
                        <Pressable
                          onPress={() => setActionListing(item)}
                          accessibilityRole="button"
                          accessibilityLabel={t(
                            'profileView.listingActionsA11y',
                            { title },
                          )}
                          hitSlop={8}
                          style={styles.cardActionCircle}
                        >
                          <MoreVerticalIcon color={palette.white} size={16} />
                        </Pressable>
                      )}

                      <View style={styles.cardBottom}>
                        <Text style={styles.cardTitle} numberOfLines={1}>
                          {title}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {activeProfileTab === 'reviews' && (
          <ReviewsTabContent
            reviews={DEFAULT_REVIEWS}
            breakdown={DEFAULT_RATING_BREAKDOWN}
            rating="4.8"
            reviewsCount={reviewsCount}
            emptySubtitle={t('profileView.noReviewsOwnSubtitle')}
            mode={mode}
            colors={colors}
          />
        )}

        {activeProfileTab === 'favorites' &&
          (favoriteListings.length === 0 ? (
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
                {t('profileView.noFavoritesTitle')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                {t('profileView.noFavoritesSubtitle')}
              </Text>
            </View>
          ) : (
            <View style={[styles.gridWrap, styles.favoritesGridPad]}>
              {favoriteListings.map(item => {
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

                    <Pressable
                      onPress={() => onToggleFavorite?.(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={t('profileView.removeFavoriteA11y', {
                        title,
                      })}
                      hitSlop={8}
                      style={styles.cardActionCircle}
                    >
                      <HeartIcon color={palette.white} filled size={15} />
                    </Pressable>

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
      </ScrollView>

      <Modal
        visible={!!actionListing}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setActionListing(null)}
      >
        {actionListing && (
          <View style={[styles.sheetBackdrop, getDirectionStyle(isRtl)]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setActionListing(null)}
              accessibilityLabel={t('common.close')}
            />
            <View
              style={[
                styles.actionSheet,
                {
                  backgroundColor: sheetBg,
                  paddingBottom: Math.max(22, insets.bottom + 12),
                },
              ]}
            >
              <View style={styles.sheetHandle} />

              {actionListing.status === 'removed' ? (
                <>
                  <Pressable
                    onPress={() => {
                      const target = actionListing;
                      setActionListing(null);
                      onViewListingDetails?.(target);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.viewDetails')}
                    style={[
                      styles.sheetOption,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Text
                      style={[styles.sheetOptionText, { color: colors.text }]}
                    >
                      {t('profileView.viewDetails')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const targetId = actionListing.id;
                      setActionListing(null);
                      onDeleteListing?.(targetId);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.deleteListing')}
                    style={styles.sheetOptionLast}
                  >
                    <Text style={styles.sheetDeleteText}>
                      {t('profileView.deleteListing')}
                    </Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    onPress={() => {
                      const target = actionListing;
                      setActionListing(null);
                      onEditListing?.(target);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.editListing')}
                    style={[
                      styles.sheetOption,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Text
                      style={[styles.sheetOptionText, { color: colors.text }]}
                    >
                      {t('profileView.editListing')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const targetId = actionListing.id;
                      setActionListing(null);
                      onMarkListingSold?.(targetId);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.markAsSold')}
                    style={[
                      styles.sheetOption,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Text
                      style={[styles.sheetOptionText, { color: colors.text }]}
                    >
                      {t('profileView.markAsSold')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleShareListing(actionListing)}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.share')}
                    style={[
                      styles.sheetOption,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Text
                      style={[styles.sheetOptionText, { color: colors.text }]}
                    >
                      {t('profileView.share')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      const targetId = actionListing.id;
                      setActionListing(null);
                      onDeleteListing?.(targetId);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t('profileView.deleteListing')}
                    style={styles.sheetOptionLast}
                  >
                    <Text style={styles.sheetDeleteText}>
                      {t('profileView.deleteListing')}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        )}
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
  topActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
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
  listingsSection: {
    paddingTop: 14,
  },
  filterPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  filterPill: {
    minWidth: 74,
    height: 34,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillIdle: {
    backgroundColor: 'transparent',
  },
  filterPillText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 16,
  },
  favoritesGridPad: {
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
  cardActionCircle: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(18,16,16,0.68)',
    alignItems: 'center',
    justifyContent: 'center',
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
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  actionSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
    marginBottom: 10,
  },
  sheetOption: {
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  sheetOptionLast: {
    paddingVertical: 16,
  },
  sheetOptionText: {
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  sheetDeleteText: {
    fontFamily: fonts.regular,
    fontSize: 16,
    color: '#E55353',
  },
});
