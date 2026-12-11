import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  CATEGORY_LISTINGS,
  formatCount,
  mapApiCategories,
} from '../constants/categories';
import {
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import { getCategories } from '../services/api/CategoryApi';
import {
  extractListingsArray,
  getListings,
  getListingsByCategory,
  hasListingsPayload,
  mapApiListing,
} from '../services/api/ListingApi';
import {
  getApiErrorMessage,
  parseApiResponseError,
} from '../services/api/errorUtils';
import { fonts, palette } from '../theme';
import { AuthWaves } from './AuthLayout';
import {
  ChevronRightIcon,
  CloseIcon,
  EmptyBoxIcon,
  SearchIcon,
} from './HomeIcons';
import {
  AvatarPlaceholderIcon,
  BackChevronIcon,
  LocationPinIcon,
} from './ProfileIcons';
function SmartImage({ source, fallbackSource, onError, ...rest }) {
  const [useFallback, setUseFallback] = useState(false);
  useEffect(() => {
    setUseFallback(false);
  }, [source]);
  return (
    <Image
      {...rest}
      source={useFallback ? fallbackSource : source}
      onError={e => {
        if (!useFallback) {
          setUseFallback(true);
        }
        onError?.(e);
      }}
    />
  );
}
export default function CategoriesView({
  mode,
  colors,
  cityName,
  accessToken,
  resetTick,
  onOpenSellerProfile,
}) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const [rawCategories, setRawCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [step, setStep] = useState('root');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(null);
  const [selectedChipCategoryId, setSelectedChipCategoryId] =
    useState('for-you');
  const [searchVisible, setSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedListing, setSelectedListing] = useState(null);
  const [apiListings, setApiListings] = useState(null);
  const [listingsLoading, setListingsLoading] = useState(false);
  const listingsRequestIdRef = useRef(0);
  const categories = useMemo(
    () => mapApiCategories(rawCategories, activeLang),
    [rawCategories, activeLang],
  );
  const loadCategoryListings = useCallback(
    async (categoryId, subcategoryId) => {
      const requestId = ++listingsRequestIdRef.current;
      setListingsLoading(true);
      try {
        const res =
          !categoryId || categoryId === 'for-you'
            ? await getListings({ lang: activeLang }, accessToken ?? null)
            : await getListingsByCategory(
                categoryId,
                subcategoryId,
                { lang: activeLang },
                accessToken ?? null,
              );
        if (requestId !== listingsRequestIdRef.current) {
          return;
        }
        if (hasListingsPayload(res)) {
          const mapped = extractListingsArray(res)
            .map(mapApiListing)
            .filter(Boolean);
          setApiListings(mapped);
        } else {
          setApiListings(null);
        }
      } catch {
        if (requestId === listingsRequestIdRef.current) {
          setApiListings(null);
        }
      } finally {
        if (requestId === listingsRequestIdRef.current) {
          setListingsLoading(false);
        }
      }
    },
    [accessToken, activeLang],
  );
  const selectedCategory = useMemo(
    () => categories.find(cat => cat.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId],
  );
  const selectedSubcategory = useMemo(
    () =>
      selectedCategory?.subcategories.find(
        sub => sub.id === selectedSubcategoryId,
      ) ?? null,
    [selectedCategory, selectedSubcategoryId],
  );
  const loadCategories = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      try {
        const res = await getCategories(
          { lang: activeLang },
          accessToken ?? null,
        );
        if (res?.success === false) {
          const parsed = parseApiResponseError(
            res,
            t('categories.unableToLoadMessage'),
          );
          setErrorMessage(parsed.message);
          return;
        }
        setRawCategories(
          Array.isArray(res?.data?.categories) ? res.data.categories : [],
        );
      } catch (err) {
        setErrorMessage(
          getApiErrorMessage(err, t('categories.unableToLoadMessage')),
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken, activeLang, t],
  );
  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);
  useEffect(() => {
    if (resetTick > 0) {
      setStep('root');
      setSelectedCategoryId(null);
      setSelectedSubcategoryId(null);
      setSelectedChipCategoryId('for-you');
      setSearchVisible(false);
      setSearchQuery('');
      setSelectedListing(null);
    }
  }, [resetTick]);
  useEffect(() => {
    if (step === 'root') {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedListing) {
        setSelectedListing(null);
        return true;
      }
      if (step === 'listings') {
        if (selectedCategory && selectedCategory.subcategories.length > 0) {
          setSelectedSubcategoryId(null);
          setStep('subcategories');
        } else {
          setSelectedCategoryId(null);
          setStep('root');
        }
        return true;
      }
      if (step === 'subcategories') {
        setSelectedCategoryId(null);
        setSelectedSubcategoryId(null);
        setStep('root');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step, selectedCategory, selectedListing]);
  const cardWidth = Math.max(140, (windowWidth - 32 - 12) / 2);
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.72)' : 'rgba(80,80,80,0.85)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.08)';
  const backBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const chipIdleBg =
    mode === 'dark' ? 'rgba(20,18,18,0.62)' : 'rgba(12,13,13,0.05)';
  const chipIdleBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(12,13,13,0.14)';
  const searchBoxBg =
    mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,13,13,0.05)';
  const emptyGlowBg =
    mode === 'dark' ? 'rgba(70,5,13,0.75)' : 'rgba(234,194,113,0.28)';
  const emptyStrokeColor = mode === 'dark' ? palette.goldLight : palette.brand;
  const priceTextColor = mode === 'dark' ? palette.goldLight : palette.goldTint;
  const detailCardBg = mode === 'dark' ? '#161414' : colors.background;
  const filterChips = useMemo(
    () => [
      { id: 'for-you', label: t('categories.forYou') },
      ...categories.map(cat => ({ id: cat.id, label: cat.name })),
    ],
    [categories, t],
  );
  const activeChipCategory = useMemo(
    () =>
      selectedChipCategoryId === 'for-you'
        ? null
        : categories.find(cat => cat.id === selectedChipCategoryId) ?? null,
    [categories, selectedChipCategoryId],
  );
  const filteredListings = useMemo(() => {
    let base = [];
    if (Array.isArray(apiListings)) {
      base = apiListings;
    } else if (
      selectedSubcategory &&
      selectedCategory &&
      selectedChipCategoryId === selectedCategory.id
    ) {
      if (selectedSubcategory.count === 0) {
        base = [];
      } else {
        const subNameEnLower = selectedSubcategory.nameEn.toLowerCase();
        base = CATEGORY_LISTINGS.filter(
          item =>
            item.subcategoryId === selectedSubcategory.id ||
            item.subcategorySlug === selectedSubcategory.slug ||
            item.subcategoryName.toLowerCase() === subNameEnLower,
        );
      }
    } else if (selectedChipCategoryId !== 'for-you') {
      if (activeChipCategory && activeChipCategory.listingsCount === 0) {
        base = [];
      } else if (activeChipCategory) {
        const chipEnLower = activeChipCategory.nameEn.toLowerCase();
        base = CATEGORY_LISTINGS.filter(
          item =>
            item.categoryId === activeChipCategory.id ||
            item.categorySlug === activeChipCategory.slug ||
            item.categoryName.toLowerCase() === chipEnLower,
        );
      }
    } else {
      const activeCats = categories.filter(cat => cat.listingsCount > 0);
      if (activeCats.length === 0) {
        base = [];
      } else {
        base = CATEGORY_LISTINGS.filter(item =>
          activeCats.some(
            cat =>
              item.categoryId === cat.id ||
              item.categorySlug === cat.slug ||
              item.categoryName.toLowerCase() === cat.nameEn.toLowerCase(),
          ),
        );
      }
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        item =>
          (item.title || '').toLowerCase().includes(q) ||
          (item.titleAr || '').toLowerCase().includes(q) ||
          (item.seller || '').toLowerCase().includes(q) ||
          (item.sellerAr || '').toLowerCase().includes(q),
      );
    }
    return base;
  }, [
    activeChipCategory,
    apiListings,
    categories,
    searchQuery,
    selectedCategory,
    selectedChipCategoryId,
    selectedSubcategory,
  ]);
  const handleOpenCategory = category => {
    setSelectedCategoryId(category.id);
    setSelectedSubcategoryId(null);
    setSearchVisible(false);
    setSearchQuery('');
    setApiListings(null);
    if (category.subcategories.length > 0) {
      setStep('subcategories');
    } else {
      setSelectedChipCategoryId(category.id);
      setStep('listings');
      loadCategoryListings(category.id, null);
    }
  };
  const handleOpenSubcategory = sub => {
    setSelectedSubcategoryId(sub.id);
    if (selectedCategory) {
      setSelectedChipCategoryId(selectedCategory.id);
    }
    setSearchVisible(false);
    setSearchQuery('');
    setApiListings(null);
    setStep('listings');
    loadCategoryListings(selectedCategory?.id ?? null, sub.id);
  };
  const handleSelectChip = chipId => {
    setSelectedChipCategoryId(chipId);
    setSelectedSubcategoryId(null);
    setApiListings(null);
    if (chipId === 'for-you') {
      setSelectedCategoryId(null);
      loadCategoryListings('for-you', null);
    } else {
      setSelectedCategoryId(chipId);
      loadCategoryListings(chipId, null);
    }
  };
  const handleBrowseOtherCategories = () => {
    setSearchVisible(false);
    setSearchQuery('');
    if (selectedCategory && selectedCategory.subcategories.length > 0) {
      setSelectedSubcategoryId(null);
      setStep('subcategories');
    } else {
      setSelectedCategoryId(null);
      setSelectedSubcategoryId(null);
      setStep('root');
    }
  };
  const emptyTargetLabel =
    selectedSubcategory?.name ||
    activeChipCategory?.name ||
    t('categories.thisCategory');
  const emptyParentLabel =
    selectedCategory?.name || activeChipCategory?.name || t('common.sawi');
  const hasOtherSubcategories =
    Boolean(selectedCategory) &&
    (selectedCategory?.subcategories.length ?? 0) > 0;
  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <AuthWaves mode={mode} />

      {step === 'root' && (
        <View style={[styles.flex, { paddingTop: insets.top + 14 }]}>
          <View style={styles.rootHeader}>
            <Text style={[styles.rootTitle, { color: colors.text }]}>
              {t('categories.title')}
            </Text>
            <Text style={[styles.rootSubtitle, { color: subtleColor }]}>
              {t('categories.subtitle', { city: cityName })}
            </Text>
          </View>

          {loading ? (
            <View
              style={styles.stateCenter}
              accessibilityLabel={t('categories.loading')}
            >
              <ActivityIndicator size="large" color={colors.link} />
              <Text style={[styles.stateText, { color: subtleColor }]}>
                {t('categories.loading')}
              </Text>
            </View>
          ) : errorMessage && categories.length === 0 ? (
            <View style={styles.stateCenter}>
              <View style={styles.emptyIconStage}>
                <View
                  style={[styles.emptyGlow, { backgroundColor: emptyGlowBg }]}
                />
                <EmptyBoxIcon
                  strokeColor={emptyStrokeColor}
                  badgeBgColor={colors.background}
                  size={74}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t('categories.unableToLoadTitle')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                {errorMessage}
              </Text>
              <Pressable
                onPress={() => loadCategories(false)}
                accessibilityRole="button"
                accessibilityLabel="Retry loading categories"
                style={({ pressed }) => [
                  styles.browseBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.browseBtnText, { color: colors.primaryText }]}
                >
                  {t('common.tryAgain')}
                </Text>
              </Pressable>
            </View>
          ) : categories.length === 0 ? (
            <View style={styles.stateCenter}>
              <View style={styles.emptyIconStage}>
                <View
                  style={[styles.emptyGlow, { backgroundColor: emptyGlowBg }]}
                />
                <EmptyBoxIcon
                  strokeColor={emptyStrokeColor}
                  badgeBgColor={colors.background}
                  size={74}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t('categories.noCategoriesTitle')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                {t('categories.noCategoriesSubtitle')}
              </Text>
              <Pressable
                onPress={() => loadCategories(false)}
                accessibilityRole="button"
                accessibilityLabel="Refresh categories"
                style={({ pressed }) => [
                  styles.browseBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.browseBtnText, { color: colors.primaryText }]}
                >
                  {t('common.refresh')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={categories}
              keyExtractor={item => item.id}
              numColumns={2}
              refreshing={refreshing}
              onRefresh={() => loadCategories(true)}
              showsVerticalScrollIndicator={false}
              accessibilityLabel="Categories grid"
              columnWrapperStyle={styles.gridRow}
              contentContainerStyle={styles.gridContent}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleOpenCategory(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Category ${item.name}`}
                  style={({ pressed }) => [
                    styles.categoryCard,
                    {
                      width: cardWidth,
                      borderColor: cardBorder,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <SmartImage
                    source={item.image}
                    fallbackSource={item.fallbackImage}
                    resizeMode="cover"
                    style={StyleSheet.absoluteFill}
                    accessibilityLabel={item.name}
                  />
                  <View
                    style={[StyleSheet.absoluteFill, styles.cardGradient]}
                  />
                  <View style={styles.cardBottomCopy}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text
                      style={[styles.cardCount, { color: palette.goldLight }]}
                    >
                      {t('categories.listingsCount', {
                        count: formatCount(item.listingsCount),
                      })}
                    </Text>
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      )}

      {step === 'subcategories' && selectedCategory && (
        <View style={[styles.flex, { paddingTop: insets.top + 12 }]}>
          <View style={styles.subHeader}>
            <Pressable
              onPress={() => {
                setSelectedCategoryId(null);
                setSelectedSubcategoryId(null);
                setStep('root');
              }}
              accessibilityRole="button"
              accessibilityLabel="Back to categories"
              style={({ pressed }) => [
                styles.backCircleBtn,
                {
                  backgroundColor: backBtnBg,
                  borderColor: cardBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <BackChevronIcon color={colors.text} size={18} />
            </Pressable>
            <Text
              style={[styles.subHeaderTitle, { color: colors.text }]}
              numberOfLines={1}
            >
              {selectedCategory.name}
            </Text>
          </View>

          <FlatList
            data={selectedCategory.subcategories}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            accessibilityLabel={`${selectedCategory.name} subcategories`}
            contentContainerStyle={styles.subListContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleOpenSubcategory(item)}
                accessibilityRole="button"
                accessibilityLabel={`Subcategory ${item.name}`}
                style={({ pressed }) => [
                  styles.subRow,
                  {
                    borderBottomColor: dividerColor,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <View
                  style={[styles.subThumbWrap, { borderColor: cardBorder }]}
                >
                  <SmartImage
                    source={item.image}
                    fallbackSource={item.fallbackImage}
                    resizeMode="cover"
                    style={styles.subThumb}
                    accessibilityLabel={item.name}
                  />
                </View>

                <Text
                  style={[styles.subTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>

                <Text style={[styles.subCount, { color: subtleColor }]}>
                  {formatCount(item.count)}
                </Text>

                <ChevronRightIcon color={subtleColor} size={16} />
              </Pressable>
            )}
          />
        </View>
      )}

      {step === 'listings' && (
        <View style={[styles.flex, { paddingTop: insets.top + 10 }]}>
          <View style={styles.listingsTopRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScrollContent}
              style={styles.chipsScroll}
            >
              {filterChips.map(chip => {
                const active = selectedChipCategoryId === chip.id;
                return (
                  <Pressable
                    key={chip.id}
                    onPress={() => handleSelectChip(chip.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Filter ${chip.label}`}
                    style={[
                      styles.chip,
                      active
                        ? { backgroundColor: colors.primaryBg }
                        : [
                            styles.chipIdle,
                            {
                              backgroundColor: chipIdleBg,
                              borderColor: chipIdleBorder,
                            },
                          ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.primaryText : colors.text },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => {
                if (searchVisible) {
                  setSearchVisible(false);
                  setSearchQuery('');
                } else {
                  setSearchVisible(true);
                }
              }}
              accessibilityRole="button"
              accessibilityLabel="Toggle category search"
              style={({ pressed }) => [
                styles.searchCircleBtn,
                {
                  backgroundColor: chipIdleBg,
                  borderColor: chipIdleBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              {searchVisible ? (
                <CloseIcon color={colors.text} size={16} />
              ) : (
                <SearchIcon color={colors.text} size={17} />
              )}
            </Pressable>
          </View>

          {searchVisible && (
            <View
              style={[
                styles.searchBarWrap,
                { backgroundColor: searchBoxBg, borderColor: cardBorder },
              ]}
            >
              <SearchIcon color={subtleColor} size={16} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('categories.searchPlaceholder', {
                  target: emptyTargetLabel,
                })}
                placeholderTextColor={subtleColor}
                accessibilityLabel="Search category listings"
                style={[styles.searchInput, { color: colors.text }]}
              />
              {!!searchQuery && (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  accessibilityRole="button"
                  accessibilityLabel={t('categories.clearSearchA11y')}
                  hitSlop={8}
                >
                  <CloseIcon color={subtleColor} size={15} />
                </Pressable>
              )}
            </View>
          )}

          {listingsLoading ? (
            <View
              style={styles.stateCenter}
              accessibilityLabel={t('categories.loading')}
            >
              <ActivityIndicator size="large" color={colors.link} />
            </View>
          ) : filteredListings.length === 0 ? (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconStage}>
                <View
                  style={[styles.emptyGlow, { backgroundColor: emptyGlowBg }]}
                />
                <EmptyBoxIcon
                  strokeColor={emptyStrokeColor}
                  badgeBgColor={colors.background}
                  size={78}
                />
              </View>

              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {t('categories.noListingsTitle', {
                  target: emptyTargetLabel,
                })}
              </Text>

              <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                {hasOtherSubcategories
                  ? t('categories.noListingsWithParent', {
                      category: emptyParentLabel,
                    })
                  : t('categories.noListingsGeneric')}
              </Text>

              <Pressable
                onPress={handleBrowseOtherCategories}
                accessibilityRole="button"
                accessibilityLabel="Browse Other Categories"
                style={({ pressed }) => [
                  styles.browseBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.browseBtnText, { color: colors.primaryText }]}
                >
                  {t('categories.browseOtherCategories')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={filteredListings}
              keyExtractor={item => item.id}
              numColumns={2}
              showsVerticalScrollIndicator={false}
              accessibilityLabel="Category listings grid"
              columnWrapperStyle={styles.gridRow}
              contentContainerStyle={styles.listingsGridContent}
              renderItem={({ item }) => {
                const localizedTitle = pickLocalizedText(
                  item.title,
                  item.titleAr,
                  activeLang,
                );
                const localizedPrice = `${t('common.currency')} ${
                  item.priceAmount
                }`;
                return (
                  <Pressable
                    onPress={() => setSelectedListing(item)}
                    accessibilityRole="button"
                    accessibilityLabel={`Listing ${localizedTitle}`}
                    style={({ pressed }) => [
                      styles.listingCard,
                      {
                        width: cardWidth,
                        borderColor: cardBorder,
                        opacity: pressed ? 0.88 : 1,
                      },
                    ]}
                  >
                    <SmartImage
                      source={item.image}
                      fallbackSource={item.fallbackImage}
                      resizeMode="cover"
                      style={StyleSheet.absoluteFill}
                      accessibilityLabel={localizedTitle}
                    />
                    <View
                      style={[StyleSheet.absoluteFill, styles.listingGradient]}
                    />
                    <View style={styles.cardBottomCopy}>
                      <Text style={styles.listingCardTitle} numberOfLines={1}>
                        {localizedTitle}
                      </Text>
                      <Text
                        style={[
                          styles.listingCardPrice,
                          { color: palette.goldLight },
                        ]}
                      >
                        {localizedPrice}
                      </Text>
                    </View>
                  </Pressable>
                );
              }}
            />
          )}
        </View>
      )}

      <Modal
        visible={!!selectedListing}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedListing(null)}
      >
        {selectedListing && (
          <View style={[styles.detailBackdrop, getDirectionStyle(isRtl)]}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setSelectedListing(null)}
              accessibilityLabel={t('categories.closeDetailsA11y')}
            />
            <View
              style={[
                styles.detailCard,
                {
                  backgroundColor: detailCardBg,
                  borderColor: cardBorder,
                },
              ]}
            >
              <View style={styles.detailImageWrap}>
                <SmartImage
                  source={selectedListing.image}
                  fallbackSource={selectedListing.fallbackImage}
                  resizeMode="cover"
                  style={StyleSheet.absoluteFill}
                  accessibilityLabel={pickLocalizedText(
                    selectedListing.title,
                    selectedListing.titleAr,
                    activeLang,
                  )}
                />
                <Pressable
                  onPress={() => setSelectedListing(null)}
                  accessibilityRole="button"
                  accessibilityLabel={t('categories.dismissModalA11y')}
                  style={styles.detailCloseBtn}
                >
                  <CloseIcon color={palette.white} size={18} />
                </Pressable>
              </View>

              <View style={styles.detailBody}>
                <Text style={[styles.detailCategory, { color: subtleColor }]}>
                  {`${pickLocalizedText(
                    selectedListing.categoryName,
                    selectedListing.categoryNameAr,
                    activeLang,
                  )} · ${pickLocalizedText(
                    selectedListing.subcategoryName,
                    selectedListing.subcategoryNameAr,
                    activeLang,
                  )}`}
                </Text>
                <Text style={[styles.detailTitle, { color: colors.text }]}>
                  {pickLocalizedText(
                    selectedListing.title,
                    selectedListing.titleAr,
                    activeLang,
                  )}
                </Text>
                <Text style={[styles.detailPrice, { color: priceTextColor }]}>
                  {`${t('common.currency')} ${selectedListing.priceAmount}`}
                </Text>

                <View style={styles.detailMetaRow}>
                  <Pressable
                    onPress={() => {
                      const target = selectedListing;
                      setSelectedListing(null);
                      onOpenSellerProfile?.({
                        sellerName: target.seller,
                        sellerNameAr: target.sellerAr,
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Seller ${selectedListing.seller}`}
                    style={styles.detailMetaItem}
                  >
                    <AvatarPlaceholderIcon color={colors.link} size={15} />
                    <Text
                      style={[styles.detailMetaText, { color: colors.link }]}
                    >
                      {pickLocalizedText(
                        selectedListing.seller,
                        selectedListing.sellerAr,
                        activeLang,
                      )}
                    </Text>
                  </Pressable>
                  <View style={styles.detailMetaItem}>
                    <LocationPinIcon color={subtleColor} size={15} />
                    <Text
                      style={[styles.detailMetaText, { color: subtleColor }]}
                    >
                      {`${cityName} · ${pickLocalizedText(
                        selectedListing.timeAgo,
                        selectedListing.timeAgoAr,
                        activeLang,
                      )}`}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setSelectedListing(null)}
                  accessibilityRole="button"
                  accessibilityLabel={t('categories.closeDetailsButtonA11y')}
                  style={({ pressed }) => [
                    styles.detailDoneBtn,
                    {
                      backgroundColor: colors.primaryBg,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.browseBtnText,
                      { color: colors.primaryText },
                    ]}
                  >
                    {t('common.close')}
                  </Text>
                </Pressable>
              </View>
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
  rootHeader: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 4,
  },
  rootTitle: {
    fontFamily: fonts.heading,
    fontSize: 28,
    lineHeight: 34,
  },
  rootSubtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
  },
  stateCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 32,
    gap: 10,
  },
  stateText: {
    fontFamily: fonts.body,
    fontSize: 15,
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  gridRow: {
    gap: 12,
  },
  categoryCard: {
    height: 172,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#1B1919',
  },
  cardGradient: {
    backgroundImage:
      'linear-gradient(180deg, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.34) 48%, rgba(0,0,0,0.88) 100%)',
  },
  cardBottomCopy: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 2,
  },
  cardTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
    lineHeight: 20,
    color: palette.white,
  },
  cardCount: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    lineHeight: 17,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subHeaderTitle: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 30,
  },
  subListContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  subThumbWrap: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
  },
  subThumb: {
    width: '100%',
    height: '100%',
  },
  subTitle: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 15.5,
    lineHeight: 21,
  },
  subCount: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  listingsTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 16,
    paddingBottom: 12,
    gap: 8,
  },
  chipsScroll: {
    flex: 1,
  },
  chipsScrollContent: {
    paddingLeft: 16,
    paddingRight: 4,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipIdle: {
    borderWidth: 1,
  },
  chipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  searchCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarWrap: {
    marginHorizontal: 16,
    marginBottom: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 0,
  },
  listingsGridContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 24,
    gap: 12,
  },
  listingCard: {
    height: 228,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    backgroundColor: '#1B1919',
  },
  listingGradient: {
    backgroundImage:
      'linear-gradient(180deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0.2) 52%, rgba(0,0,0,0.88) 100%)',
  },
  listingCardTitle: {
    fontFamily: fonts.heading,
    fontSize: 14.5,
    lineHeight: 19,
    color: palette.white,
  },
  listingCardPrice: {
    fontFamily: fonts.heading,
    fontSize: 13.5,
    lineHeight: 18,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingBottom: 32,
  },
  emptyIconStage: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyGlow: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    top: 10,
    left: 10,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 26,
    maxWidth: 280,
  },
  browseBtn: {
    width: '100%',
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  browseBtnText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  detailBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  detailCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  detailImageWrap: {
    height: 220,
    backgroundColor: '#1B1919',
    alignItems: 'flex-end',
    padding: 12,
  },
  detailCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(18,16,16,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBody: {
    padding: 18,
    gap: 6,
  },
  detailCategory: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
  },
  detailTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
  },
  detailPrice: {
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 22,
  },
  detailMetaRow: {
    marginTop: 6,
    marginBottom: 10,
    gap: 6,
  },
  detailMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailMetaText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  detailDoneBtn: {
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
