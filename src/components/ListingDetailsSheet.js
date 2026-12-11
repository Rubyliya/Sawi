import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import {
  getListingDetails,
  mapApiListing,
} from '../services/api/ListingApi';
import { fonts, palette } from '../theme';
import { ChevronRightIcon } from './HomeIcons';
import { AvatarPlaceholderIcon } from './ProfileIcons';
import { StarIcon } from './ProfileViewIcons';

export default function ListingDetailsSheet({
  visible,
  listing,
  accessToken,
  mode,
  colors,
  onDismiss,
  onViewSellerProfile,
  onMessageSeller,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();

  const [fetchedDetails, setFetchedDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !listing?.id) {
      setFetchedDetails(null);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    getListingDetails(listing.rawId ?? listing.id, accessToken ?? null)
      .then(res => {
        if (!active) {
          return;
        }
        const raw = res?.data?.listing ?? res?.data ?? null;
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
          const mapped = mapApiListing(raw);
          if (mapped) {
            setFetchedDetails(mapped);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken, listing?.id, listing?.rawId, visible]);

  if (!listing) {
    return null;
  }

  const resolved = fetchedDetails
    ? { ...listing, ...fetchedDetails }
    : listing;

  const sheetBg = mode === 'dark' ? '#121111' : colors.background;
  const handleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(12,13,13,0.25)';
  const cardBg =
    mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,13,13,0.04)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const accentGold = mode === 'dark' ? palette.goldLight : palette.gold;
  const rtlFlipStyle = isRtl ? { transform: [{ scaleX: -1 }] } : null;

  const sellerName = pickLocalizedText(
    resolved.seller,
    resolved.sellerAr,
    activeLang,
  );
  const description = pickLocalizedText(
    resolved.description,
    resolved.descriptionAr,
    activeLang,
  );
  const conditionLabel =
    resolved.condition === 'new'
      ? t('post.conditionNew')
      : t('post.conditionUsed');
  const ratingValue = resolved.sellerRating || '4.8';
  const reviewsCount =
    typeof resolved.sellerReviewsCount === 'number'
      ? resolved.sellerReviewsCount
      : 32;

  const attributeEntries =
    resolved.attributes &&
    typeof resolved.attributes === 'object' &&
    !Array.isArray(resolved.attributes)
      ? Object.entries(resolved.attributes).filter(
          ([, v]) => v !== null && v !== undefined && String(v).trim() !== '',
        )
      : [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <View style={[styles.backdrop, getDirectionStyle(isRtl)]}>
        <Pressable
          style={styles.dismissArea}
          onPress={onDismiss}
          accessibilityLabel={t('common.close')}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: sheetBg,
              paddingBottom: Math.max(22, insets.bottom + 14),
            },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: handleColor }]} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              {t('listingDetails.title')}
            </Text>

            <Pressable
              onPress={() => {
                onDismiss?.();
                onViewSellerProfile?.({
                  sellerId: resolved.sellerId,
                  sellerName: resolved.seller,
                  sellerNameAr: resolved.sellerAr,
                });
              }}
              accessibilityRole="button"
              accessibilityLabel={`${t('listingDetails.viewProfile')} ${sellerName}`}
              style={({ pressed }) => [
                styles.sellerCard,
                {
                  backgroundColor: cardBg,
                  borderColor: cardBorder,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <View style={[styles.avatarCircle, { borderColor: accentGold }]}>
                {resolved.sellerAvatarUrl ? (
                  <Image
                    source={{ uri: resolved.sellerAvatarUrl }}
                    style={styles.avatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <AvatarPlaceholderIcon color={accentGold} size={22} />
                )}
              </View>

              <View style={styles.sellerInfo}>
                <Text
                  style={[styles.sellerName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {sellerName}
                </Text>
                <View style={styles.ratingRow}>
                  <StarIcon color={accentGold} filled size={13} />
                  <Text style={[styles.ratingText, { color: subtleColor }]}>
                    {`${ratingValue} ${t('profileView.reviewsCountParen', {
                      count: reviewsCount,
                    })} · ${t('listingDetails.viewProfile')}`}
                  </Text>
                </View>
              </View>

              <View style={rtlFlipStyle}>
                <ChevronRightIcon color={subtleColor} size={18} />
              </View>
            </Pressable>

            {loading && !description && (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={accentGold} />
                <Text style={[styles.loadingText, { color: subtleColor }]}>
                  {t('listingDetails.loading')}
                </Text>
              </View>
            )}

            {!!description && (
              <Text style={[styles.description, { color: colors.text }]}>
                {description}
              </Text>
            )}

            {attributeEntries.length > 0 && (
              <View style={styles.attributesWrap}>
                {attributeEntries.map(([key, val]) => (
                  <View
                    key={key}
                    style={[
                      styles.attrRow,
                      { borderBottomColor: dividerColor },
                    ]}
                  >
                    <Text style={[styles.attrKey, { color: subtleColor }]}>
                      {key}
                    </Text>
                    <Text style={[styles.attrVal, { color: colors.text }]}>
                      {Array.isArray(val)
                        ? val.join(', ')
                        : typeof val === 'boolean'
                        ? val
                          ? t('post.yes')
                          : t('post.no')
                        : String(val)}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View
              style={[
                styles.conditionRow,
                { borderBottomColor: dividerColor },
              ]}
            >
              <Text style={[styles.conditionLabel, { color: subtleColor }]}>
                {t('listingDetails.conditionPrefix')}
              </Text>
              <View
                style={[styles.conditionPill, { backgroundColor: accentGold }]}
              >
                <Text style={styles.conditionPillText}>{conditionLabel}</Text>
              </View>
            </View>
          </ScrollView>

          <Pressable
            onPress={() => {
              onDismiss?.();
              onMessageSeller?.({
                id: resolved.sellerId || sellerName,
                name: resolved.seller,
                nameAr: resolved.sellerAr,
              });
            }}
            accessibilityRole="button"
            accessibilityLabel={t('listingDetails.messageButton')}
            style={({ pressed }) => [
              styles.messageBtn,
              {
                backgroundColor: colors.primaryBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.messageBtnText, { color: colors.primaryText }]}>
              {t('listingDetails.messageButton')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.62)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: '75%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handleWrap: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  scrollContent: {
    gap: 14,
    paddingBottom: 16,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  sellerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  sellerInfo: {
    flex: 1,
    gap: 3,
  },
  sellerName: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontFamily: fonts.body,
    fontSize: 12.5,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  description: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
  },
  attributesWrap: {
    gap: 2,
  },
  attrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  attrKey: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    textTransform: 'capitalize',
  },
  attrVal: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  conditionLabel: {
    fontFamily: fonts.body,
    fontSize: 14.5,
  },
  conditionPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  conditionPillText: {
    fontFamily: fonts.heading,
    fontSize: 13,
    color: palette.ink,
  },
  messageBtn: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBtnText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
});
