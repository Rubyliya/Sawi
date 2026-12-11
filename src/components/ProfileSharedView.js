import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { getDirectionStyle, normalizeAppLanguage, pickLocalizedText } from '../i18n';
import { fonts, palette } from '../theme';
import { AuthWaves } from './AuthLayout';
import { CloseIcon, WarningTriangleIcon } from './HomeIcons';
import ListingMediaCarousel from './ListingMediaCarousel';
import { ShieldCheckIcon } from './PostIcons';
import { AvatarPlaceholderIcon } from './ProfileIcons';
import {
  StarBurstIcon,
  StarIcon,
  VerifiedBadgeIcon,
} from './ProfileViewIcons';

export function ProfileSmartImage({ source, fallbackSource, ...rest }) {
  const [useFallback, setUseFallback] = useState(false);
  useEffect(() => {
    setUseFallback(false);
  }, [source]);
  return (
    <Image
      {...rest}
      source={useFallback || !source ? fallbackSource : source}
      onError={() => {
        if (!useFallback) {
          setUseFallback(true);
        }
      }}
    />
  );
}

export function ProfileHeaderBlock({
  displayName,
  avatarUri,
  rating,
  reviewsCount,
  locationText,
  memberSince,
  primaryButtonLabel,
  onPrimaryPress,
  listingsCount,
  responseRate,
  responseTime,
  mode,
  colors,
}) {
  const { t } = useTranslation();
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const cardBg =
    mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,13,13,0.04)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const ringColor = mode === 'dark' ? palette.goldLight : palette.gold;

  return (
    <View style={styles.headerBlock}>
      <View style={styles.avatarWrap}>
        <View style={[styles.avatarCircle, { borderColor: ringColor }]}>
          {avatarUri ? (
            <Image
              source={{ uri: avatarUri }}
              style={styles.avatarImg}
              resizeMode="cover"
              accessibilityLabel={displayName}
            />
          ) : (
            <AvatarPlaceholderIcon color={ringColor} size={46} />
          )}
        </View>
        <View
          style={styles.verifiedBadgePos}
          accessibilityLabel={t('profileView.verifiedBadgeA11y')}
        >
          <VerifiedBadgeIcon
            bgColor={ringColor}
            checkColor={palette.ink}
            size={22}
          />
        </View>
      </View>

      <Text style={[styles.profileName, { color: colors.text }]}>
        {displayName}
      </Text>

      <View style={styles.ratingRow}>
        <StarIcon color={ringColor} filled size={14} />
        <Text style={[styles.ratingText, { color: colors.text }]}>
          {`${rating} ${t('profileView.reviewsCountParen', {
            count: reviewsCount,
          })}`}
        </Text>
      </View>

      <Text style={[styles.metaSubtitle, { color: subtleColor }]}>
        {`${locationText} · ${t('profileView.memberSince', {
          date: memberSince,
        })}`}
      </Text>

      <Pressable
        onPress={onPrimaryPress}
        accessibilityRole="button"
        accessibilityLabel={primaryButtonLabel}
        style={({ pressed }) => [
          styles.primaryActionBtn,
          {
            backgroundColor: colors.primaryBg,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text style={[styles.primaryActionText, { color: colors.primaryText }]}>
          {primaryButtonLabel}
        </Text>
      </Pressable>

      <View
        style={[
          styles.statsCard,
          { backgroundColor: cardBg, borderColor: cardBorder },
        ]}
      >
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {String(listingsCount)}
          </Text>
          <Text style={[styles.statLabel, { color: subtleColor }]}>
            {t('profileView.statsListings')}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: dividerColor }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {responseRate}
          </Text>
          <Text style={[styles.statLabel, { color: subtleColor }]}>
            {t('profileView.statsResponseRate')}
          </Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: dividerColor }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: colors.text }]}>
            {responseTime}
          </Text>
          <Text style={[styles.statLabel, { color: subtleColor }]}>
            {t('profileView.statsResponseTime')}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function ReviewsTabContent({
  reviews,
  breakdown,
  rating,
  reviewsCount,
  emptySubtitle,
  mode,
  colors,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const barTrackBg =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.1)';
  const starColor = mode === 'dark' ? palette.goldLight : palette.gold;
  const glowBg =
    mode === 'dark' ? 'rgba(70,5,13,0.75)' : 'rgba(234,194,113,0.28)';
  const glowStroke = mode === 'dark' ? palette.goldLight : palette.brand;

  if (!Array.isArray(reviews) || reviews.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <View style={styles.emptyIconStage}>
          <View style={[styles.emptyGlow, { backgroundColor: glowBg }]} />
          <StarBurstIcon strokeColor={glowStroke} size={66} />
        </View>
        <Text style={[styles.emptyTitle, { color: colors.text }]}>
          {t('profileView.noReviewsTitle')}
        </Text>
        <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
          {emptySubtitle}
        </Text>
      </View>
    );
  }

  const maxCount = Math.max(
    1,
    ...(breakdown || []).map(item => Number(item.count) || 0),
  );

  return (
    <View style={styles.reviewsWrap}>
      <View
        style={[styles.ratingSummaryRow, { borderBottomColor: dividerColor }]}
      >
        <View style={styles.ratingBigCol}>
          <Text style={[styles.ratingBigValue, { color: colors.text }]}>
            {rating}
          </Text>
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map(idx => (
              <StarIcon
                key={idx}
                color={starColor}
                filled={idx <= Math.round(Number(rating) || 5)}
                size={13}
              />
            ))}
          </View>
          <Text style={[styles.reviewsTotalLabel, { color: subtleColor }]}>
            {t('profileView.reviewsCount', { count: reviewsCount })}
          </Text>
        </View>

        <View style={styles.breakdownCol}>
          {(breakdown || []).map(row => {
            const pct = Math.min(100, Math.round((row.count / maxCount) * 100));
            return (
              <View key={row.stars} style={styles.breakdownRow}>
                <Text style={[styles.breakdownStar, { color: subtleColor }]}>
                  {row.stars}
                </Text>
                <View
                  style={[styles.breakdownTrack, { backgroundColor: barTrackBg }]}
                >
                  {pct > 0 && (
                    <View
                      style={[
                        styles.breakdownFill,
                        { backgroundColor: starColor, width: `${pct}%` },
                      ]}
                    />
                  )}
                </View>
                <Text style={[styles.breakdownCount, { color: subtleColor }]}>
                  {row.count}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {reviews.map(rev => {
        const reviewerName = pickLocalizedText(
          rev.reviewerName,
          rev.reviewerNameAr,
          activeLang,
        );
        const timeAgo = pickLocalizedText(rev.timeAgo, rev.timeAgoAr, activeLang);
        const itemTitle = pickLocalizedText(
          rev.itemTitle,
          rev.itemTitleAr,
          activeLang,
        );
        const comment = pickLocalizedText(rev.comment, rev.commentAr, activeLang);
        return (
          <View
            key={rev.id}
            style={[styles.reviewCard, { borderBottomColor: dividerColor }]}
          >
            <View style={styles.reviewAuthorRow}>
              <View
                style={[styles.reviewerAvatar, { borderColor: starColor }]}
              >
                <AvatarPlaceholderIcon color={starColor} size={18} />
              </View>
              <View style={styles.reviewAuthorMeta}>
                <Text style={[styles.reviewerName, { color: colors.text }]}>
                  {reviewerName}
                </Text>
                <Text style={[styles.reviewTime, { color: subtleColor }]}>
                  {timeAgo}
                </Text>
              </View>
            </View>

            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map(idx => (
                <StarIcon
                  key={idx}
                  color={starColor}
                  filled={idx <= rev.rating}
                  size={13}
                />
              ))}
            </View>

            <View style={styles.verifiedPurchaseRow}>
              <ShieldCheckIcon color={starColor} size={14} />
              <Text style={[styles.verifiedPurchaseText, { color: starColor }]}>
                {t('profileView.verifiedPurchase', { item: itemTitle })}
              </Text>
            </View>

            <Text style={[styles.reviewComment, { color: colors.text }]}>
              {comment}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function PostDetailsView({ listing, mode, colors, accessToken, onClose }) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const [mediaProgress, setMediaProgress] = useState({ index: 0, total: 1 });

  if (!listing) {
    return null;
  }

  const cardWidth = Math.max(260, windowWidth - 32);

  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const closeCircleBg =
    mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(12,13,13,0.06)';

  const title = pickLocalizedText(listing.title, listing.titleAr, activeLang);
  const description = pickLocalizedText(
    listing.description,
    listing.descriptionAr,
    activeLang,
  );
  const categoryLabel = pickLocalizedText(
    listing.categoryLabel,
    listing.categoryLabelAr,
    activeLang,
  );
  const locationLabel = pickLocalizedText(
    listing.location,
    listing.locationAr,
    activeLang,
  );
  const removalReason = pickLocalizedText(
    listing.removalReason,
    listing.removalReasonAr,
    activeLang,
  );
  const photosCount = listing.photosCount || 1;
  const conditionLabel =
    listing.condition === 'new'
      ? t('post.conditionNew')
      : t('post.conditionUsed');

  return (
    <View
      style={[
        styles.detailsContainer,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <AuthWaves mode={mode} />

      <View style={[styles.detailsHeader, { paddingTop: insets.top + 10 }]}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={({ pressed }) => [
            styles.closeCircleBtn,
            {
              backgroundColor: closeCircleBg,
              borderColor: cardBorder,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <CloseIcon color={colors.text} size={17} />
        </Pressable>
        <Text style={[styles.detailsHeaderTitle, { color: colors.text }]}>
          {t('profileView.postDetails')}
        </Text>
      </View>

      <ScrollView
        style={styles.flex}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.detailsScroll,
          { paddingBottom: Math.max(24, insets.bottom + 14) },
        ]}
      >
        <View style={[styles.previewCard, { borderColor: cardBorder }]}>
          <View style={styles.previewMediaBox}>
            <ListingMediaCarousel
              item={listing}
              width={cardWidth}
              height={320}
              accessToken={accessToken}
              title={title}
              dotsBottom={10}
              imageResizeMode="contain"
              videoResizeMode="contain"
              onMediaStateChange={setMediaProgress}
            />

            <View pointerEvents="none" style={styles.previewBadge}>
              <Text style={styles.previewBadgeText}>
                {`${t('post.previewLabel', { defaultValue: 'Preview' })} · ${
                  mediaProgress.index + 1
                }/${Math.max(photosCount, mediaProgress.total)}`}
              </Text>
            </View>
          </View>

          <View style={styles.previewBottomCopy}>
            <Text style={styles.previewTitle} numberOfLines={2}>
              {title}
            </Text>
            <Text style={[styles.previewPrice, { color: palette.goldLight }]}>
              {`${t('common.currency')} ${listing.priceAmount}`}
            </Text>
          </View>
        </View>

        {!!description && (
          <Text style={[styles.detailsDesc, { color: colors.text }]}>
            {description}
          </Text>
        )}

        <View>
          {!!categoryLabel && (
            <View
              style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
            >
              <Text style={[styles.summaryKey, { color: subtleColor }]}>
                {t('post.summaryCategory')}
              </Text>
              <Text style={[styles.summaryVal, { color: colors.text }]}>
                {categoryLabel}
              </Text>
            </View>
          )}
          <View style={[styles.summaryRow, { borderBottomColor: dividerColor }]}>
            <Text style={[styles.summaryKey, { color: subtleColor }]}>
              {t('post.summaryMedia')}
            </Text>
            <Text style={[styles.summaryVal, { color: colors.text }]}>
              {t('post.photosSummary', { count: photosCount })}
            </Text>
          </View>
          <View style={[styles.summaryRow, { borderBottomColor: dividerColor }]}>
            <Text style={[styles.summaryKey, { color: subtleColor }]}>
              {t('post.summaryCondition')}
            </Text>
            <Text style={[styles.summaryVal, { color: colors.text }]}>
              {conditionLabel}
            </Text>
          </View>
          {!!locationLabel && (
            <View
              style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
            >
              <Text style={[styles.summaryKey, { color: subtleColor }]}>
                {t('post.summaryLocation')}
              </Text>
              <Text style={[styles.summaryVal, { color: colors.text }]}>
                {locationLabel}
              </Text>
            </View>
          )}
        </View>

        {listing.status === 'removed' && !!removalReason && (
          <View style={styles.removedWarningBox}>
            <WarningTriangleIcon color="#E55353" size={18} />
            <Text style={styles.removedWarningText}>
              {t('profileView.removedAdminBanner', { reason: removalReason })}
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  headerBlock: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarCircle: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  verifiedBadgePos: {
    position: 'absolute',
    right: 0,
    bottom: 2,
  },
  profileName: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  ratingText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
  },
  metaSubtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
    textAlign: 'center',
  },
  primaryActionBtn: {
    alignSelf: 'stretch',
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
  primaryActionText: {
    fontFamily: fonts.heading,
    fontSize: 15.5,
  },
  statsCard: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    marginTop: 14,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 22,
  },
  statLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    height: 30,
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
  reviewsWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
  },
  ratingSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  ratingBigCol: {
    alignItems: 'flex-start',
    gap: 4,
    minWidth: 82,
  },
  ratingBigValue: {
    fontFamily: fonts.heading,
    fontSize: 32,
    lineHeight: 36,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  reviewsTotalLabel: {
    fontFamily: fonts.body,
    fontSize: 12.5,
  },
  breakdownCol: {
    flex: 1,
    gap: 5,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  breakdownStar: {
    width: 12,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  breakdownTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  breakdownFill: {
    height: '100%',
    borderRadius: 3,
  },
  breakdownCount: {
    width: 24,
    textAlign: 'right',
    fontFamily: fonts.body,
    fontSize: 12,
  },
  reviewCard: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 7,
  },
  reviewAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  reviewerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewAuthorMeta: {
    gap: 1,
  },
  reviewerName: {
    fontFamily: fonts.heading,
    fontSize: 14.5,
  },
  reviewTime: {
    fontFamily: fonts.body,
    fontSize: 12,
  },
  verifiedPurchaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  verifiedPurchaseText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
  },
  reviewComment: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  detailsContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  closeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsHeaderTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  detailsScroll: {
    paddingHorizontal: 16,
    gap: 16,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
  },
  previewMediaBox: {
    position: 'relative',
    height: 320,
    backgroundColor: '#141212',
    overflow: 'hidden',
  },
  previewBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(18,16,16,0.72)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    zIndex: 4,
  },
  previewBadgeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: palette.white,
  },
  previewBottomCopy: {
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  previewTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 27,
    color: palette.white,
  },
  previewPrice: {
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 21,
  },
  detailsDesc: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  summaryKey: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  summaryVal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  removedWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(229,83,83,0.5)',
    backgroundColor: 'rgba(229,83,83,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  removedWarningText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: '#E55353',
  },
});
