import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import {
  extractListingsArray,
  filterAndSortListings,
  mapApiListing,
  searchListings,
} from '../services/api/ListingApi';
import { fonts, palette } from '../theme';
import { AuthWaves } from './AuthLayout';
import FilterModal, { DEFAULT_FILTERS } from './FilterModal';
import {
  CloseIcon,
  FilterSlidersIcon,
  FlameIcon,
  SearchEmptyIcon,
  SearchIcon,
} from './HomeIcons';
import { BackChevronIcon } from './ProfileIcons';
import { ProfileSmartImage } from './ProfileSharedView';

const INITIAL_RECENT_SEARCHES = ['iPhone 13', 'Toyota Camry', 'Office Chair'];
const TRENDING_TERMS = ['PS5', 'Vintage Watches', 'Home Gym Sets'];
const BASE_SUGGESTIONS = [
  'iPhone 13',
  'iPhone 14 Pro',
  'iPhone Charger',
  'iPad',
  'Toyota Camry',
  'Wall Shelves',
  'Desk Plants',
  'Desk Lamp',
];

function hasActiveFilters(filters) {
  return Boolean(
    filters.minPrice ||
      filters.maxPrice ||
      filters.condition ||
      (filters.sortBy && filters.sortBy !== 'newest'),
  );
}

export default function SearchAndFilterView({
  mode,
  colors,
  accessToken,
  selectedLocation,
  fallbackListings = [],
  onBack,
  onSelectListing,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState(INITIAL_RECENT_SEARCHES);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  const [results, setResults] = useState([]);
  const [hasExecutedQuery, setHasExecutedQuery] = useState(false);
  const [loading, setLoading] = useState(false);

  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const searchBoxBg =
    mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,13,13,0.05)';
  const chipBg =
    mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,13,13,0.05)';
  const backBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const glowBg =
    mode === 'dark' ? 'rgba(70,5,13,0.75)' : 'rgba(234,194,113,0.28)';
  const accentGold = mode === 'dark' ? palette.goldLight : palette.gold;
  const cardWidth = Math.max(138, (windowWidth - 32 - 12) / 2);

  const buildFilterParams = useCallback(
    (nextFilters, activeSearchText) => {
      const params = {};
      if (activeSearchText) {
        params.search = activeSearchText;
      }
      if (nextFilters.minPrice) {
        params.min_price = nextFilters.minPrice;
      }
      if (nextFilters.maxPrice) {
        params.max_price = nextFilters.maxPrice;
      }
      if (nextFilters.condition) {
        params.item_condition = nextFilters.condition;
      }
      if (nextFilters.sortBy) {
        params.sort_by = nextFilters.sortBy;
      }
      if (selectedLocation?.emirate) {
        params.emirate = selectedLocation.emirate;
      }
      return params;
    },
    [selectedLocation],
  );

  const applyLocalFallback = useCallback(
    (searchText, nextFilters) => {
      const q = searchText.trim().toLowerCase();
      let list = fallbackListings.filter(item => {
        if (q) {
          const titleMatch =
            (item.title || '').toLowerCase().includes(q) ||
            (item.titleAr || '').toLowerCase().includes(q);
          if (!titleMatch) {
            return false;
          }
        }
        const numPrice =
          typeof item.price === 'number'
            ? item.price
            : Number(String(item.priceAmount || '0').replace(/,/g, ''));
        if (
          nextFilters.minPrice &&
          numPrice < Number(nextFilters.minPrice)
        ) {
          return false;
        }
        if (
          nextFilters.maxPrice &&
          numPrice > Number(nextFilters.maxPrice)
        ) {
          return false;
        }
        if (
          nextFilters.condition &&
          item.condition &&
          item.condition !== nextFilters.condition
        ) {
          return false;
        }
        return true;
      });
      if (nextFilters.sortBy === 'price_asc') {
        list = [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
      } else if (nextFilters.sortBy === 'price_desc') {
        list = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
      }
      return list;
    },
    [fallbackListings],
  );

  const runSearchOrFilter = useCallback(
    async (searchText, nextFilters, modeType = 'search') => {
      const trimmed = searchText.trim();
      setSubmittedQuery(trimmed);
      setHasExecutedQuery(true);
      if (trimmed) {
        setRecentSearches(prev => [
          trimmed,
          ...prev.filter(item => item.toLowerCase() !== trimmed.toLowerCase()),
        ]);
      }

      setLoading(true);
      try {
        const params = buildFilterParams(nextFilters, trimmed);
        const res =
          modeType === 'filter'
            ? await filterAndSortListings(params, accessToken ?? null)
            : await searchListings(trimmed, params, accessToken ?? null);

        const apiItems = extractListingsArray(res)
          .map(mapApiListing)
          .filter(Boolean);

        if (apiItems.length > 0 || res?.success === true) {
          setResults(apiItems);
        } else {
          setResults(applyLocalFallback(trimmed, nextFilters));
        }
      } catch {
        setResults(applyLocalFallback(trimmed, nextFilters));
      } finally {
        setLoading(false);
      }
    },
    [accessToken, applyLocalFallback, buildFilterParams],
  );

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [];
    }
    const fromListings = fallbackListings
      .map(item => pickLocalizedText(item.title, item.titleAr, activeLang))
      .filter(Boolean);
    const pool = Array.from(new Set([...BASE_SUGGESTIONS, ...fromListings]));
    return pool.filter(term => term.toLowerCase().includes(q)).slice(0, 6);
  }, [activeLang, fallbackListings, query]);

  const filtersActive = hasActiveFilters(filters);

  useEffect(() => {
    if (!query.trim() && !filtersActive) {
      setHasExecutedQuery(false);
      setSubmittedQuery('');
    }
  }, [filtersActive, query]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (filters.minPrice && filters.maxPrice) {
      chips.push({
        key: 'price',
        label: t('filter.priceChip', {
          min: filters.minPrice,
          max: filters.maxPrice,
        }),
      });
    } else if (filters.minPrice) {
      chips.push({
        key: 'price',
        label: t('filter.priceMinChip', { min: filters.minPrice }),
      });
    } else if (filters.maxPrice) {
      chips.push({
        key: 'price',
        label: t('filter.priceMaxChip', { max: filters.maxPrice }),
      });
    }
    if (filters.condition) {
      chips.push({
        key: 'condition',
        label:
          filters.condition === 'new'
            ? t('post.conditionNew')
            : t('post.conditionUsed'),
      });
    }
    if (filters.sortBy && filters.sortBy !== 'newest') {
      const sortLabel =
        filters.sortBy === 'price_asc'
          ? t('filter.priceLowToHigh')
          : filters.sortBy === 'price_desc'
          ? t('filter.priceHighToLow')
          : t('filter.nearestToMe');
      chips.push({ key: 'sortBy', label: sortLabel });
    }
    return chips;
  }, [filters, t]);

  const handleRemoveFilterChip = chipKey => {
    const updated = { ...filters };
    if (chipKey === 'price') {
      updated.minPrice = '';
      updated.maxPrice = '';
    } else if (chipKey === 'condition') {
      updated.condition = null;
    } else if (chipKey === 'sortBy') {
      updated.sortBy = 'newest';
    }
    setFilters(updated);
    if (submittedQuery || hasActiveFilters(updated)) {
      runSearchOrFilter(submittedQuery, updated, 'filter');
    } else {
      setHasExecutedQuery(false);
      setResults([]);
    }
  };

  const handleClearAllFilters = () => {
    setFilters(DEFAULT_FILTERS);
    if (submittedQuery) {
      runSearchOrFilter(submittedQuery, DEFAULT_FILTERS, 'search');
    } else {
      setHasExecutedQuery(false);
      setResults([]);
    }
  };

  const showSuggestions =
    query.trim().length > 0 && !hasExecutedQuery && !filtersActive;
  const showResults = hasExecutedQuery || filtersActive;

  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <AuthWaves mode={mode} />

      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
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

        <View
          style={[
            styles.searchBox,
            { backgroundColor: searchBoxBg, borderColor: cardBorder },
          ]}
        >
          <SearchIcon color={subtleColor} size={17} />
          <TextInput
            value={query}
            onChangeText={val => {
              setQuery(val);
              if (hasExecutedQuery) {
                setHasExecutedQuery(false);
              }
            }}
            onSubmitEditing={() => {
              if (query.trim()) {
                runSearchOrFilter(query, filters, 'search');
              }
            }}
            returnKeyType="search"
            placeholder={t('search.placeholder')}
            placeholderTextColor={subtleColor}
            accessibilityLabel={t('search.placeholder')}
            style={[styles.searchInput, { color: colors.text }]}
          />

          {!!query && (
            <Pressable
              onPress={() => {
                setQuery('');
                setSubmittedQuery('');
                if (!filtersActive) {
                  setHasExecutedQuery(false);
                  setResults([]);
                } else {
                  runSearchOrFilter('', filters, 'filter');
                }
              }}
              accessibilityRole="button"
              accessibilityLabel={t('search.clearSearchA11y')}
              hitSlop={8}
            >
              <CloseIcon color={subtleColor} size={15} />
            </Pressable>
          )}

          <Pressable
            onPress={() => setFilterModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t('search.openFilterA11y')}
            hitSlop={8}
            style={styles.filterIconBtn}
          >
            <FilterSlidersIcon
              color={filtersActive ? accentGold : colors.text}
              size={18}
            />
          </Pressable>
        </View>
      </View>

      {activeFilterChips.length > 0 && (
        <View style={styles.activeFiltersRow}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsScroll}
          >
            {activeFilterChips.map(chip => (
              <Pressable
                key={chip.key}
                onPress={() => handleRemoveFilterChip(chip.key)}
                accessibilityRole="button"
                accessibilityLabel={`${chip.label} ${t('common.close')}`}
                style={[
                  styles.activeFilterChip,
                  { backgroundColor: accentGold },
                ]}
              >
                <Text style={styles.activeFilterChipText}>{chip.label}</Text>
                <CloseIcon color={palette.ink} size={12} />
              </Pressable>
            ))}
          </ScrollView>
          <Pressable
            onPress={handleClearAllFilters}
            accessibilityRole="button"
            accessibilityLabel={t('search.clearAll')}
          >
            <Text style={[styles.clearAllText, { color: accentGold }]}>
              {t('search.clearAll')}
            </Text>
          </Pressable>
        </View>
      )}

      {showSuggestions ? (
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.suggestionsList}
        >
          <Pressable
            onPress={() => runSearchOrFilter(query, filters, 'search')}
            accessibilityRole="button"
            accessibilityLabel={t('search.searchFor', { query: query.trim() })}
            style={[styles.searchForRow, { borderBottomColor: dividerColor }]}
          >
            <SearchIcon color={accentGold} size={16} />
            <Text style={[styles.searchForText, { color: colors.text }]}>
              {t('search.searchFor', { query: query.trim() })}
            </Text>
          </Pressable>

          {suggestions.map(term => (
            <Pressable
              key={term}
              onPress={() => {
                setQuery(term);
                runSearchOrFilter(term, filters, 'search');
              }}
              accessibilityRole="button"
              accessibilityLabel={term}
              style={[
                styles.suggestionRow,
                { borderBottomColor: dividerColor },
              ]}
            >
              <Text style={[styles.suggestionText, { color: colors.text }]}>
                {term}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : showResults ? (
        loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={accentGold} />
            <Text style={[styles.stateSub, { color: subtleColor }]}>
              {t('search.searching')}
            </Text>
          </View>
        ) : results.length === 0 ? (
          <View style={styles.centerState}>
            <View style={styles.emptyIconStage}>
              <View style={[styles.emptyGlow, { backgroundColor: glowBg }]} />
              <SearchEmptyIcon color={accentGold} size={42} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('search.noResultsTitle', {
                query: submittedQuery || query.trim() || '...',
              })}
            </Text>
            <Text style={[styles.stateSub, { color: subtleColor }]}>
              {t('search.noResultsSubtitle')}
            </Text>
          </View>
        ) : (
          <FlatList
            data={results}
            keyExtractor={item => item.id}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridContent}
            renderItem={({ item }) => {
              const title = pickLocalizedText(
                item.title,
                item.titleAr,
                activeLang,
              );
              return (
                <Pressable
                  onPress={() => onSelectListing?.(item)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  style={({ pressed }) => [
                    styles.resultCard,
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
            }}
          />
        )
      ) : (
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.idleBody}
        >
          {recentSearches.length > 0 && (
            <View style={styles.idleSection}>
              <View style={styles.idleHeaderRow}>
                <Text style={[styles.idleSectionTitle, { color: subtleColor }]}>
                  {t('search.recentSearches')}
                </Text>
                <Pressable
                  onPress={() => setRecentSearches([])}
                  accessibilityRole="button"
                  accessibilityLabel={t('search.clearAll')}
                >
                  <Text style={[styles.clearAllText, { color: accentGold }]}>
                    {t('search.clearAll')}
                  </Text>
                </Pressable>
              </View>

              <View style={styles.chipsWrap}>
                {recentSearches.map(term => (
                  <View
                    key={term}
                    style={[
                      styles.recentChip,
                      { backgroundColor: chipBg, borderColor: cardBorder },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        setQuery(term);
                        runSearchOrFilter(term, filters, 'search');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={term}
                    >
                      <Text
                        style={[styles.recentChipText, { color: colors.text }]}
                      >
                        {term}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setRecentSearches(prev =>
                          prev.filter(item => item !== term),
                        )
                      }
                      accessibilityRole="button"
                      accessibilityLabel={t('search.removeRecentA11y', { term })}
                      hitSlop={6}
                    >
                      <CloseIcon color={subtleColor} size={12} />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={styles.idleSection}>
            <Text style={[styles.idleSectionTitle, { color: subtleColor }]}>
              {t('search.trendingNow')}
            </Text>
            <View style={styles.chipsWrap}>
              {TRENDING_TERMS.map(term => (
                <Pressable
                  key={term}
                  onPress={() => {
                    setQuery(term);
                    runSearchOrFilter(term, filters, 'search');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={term}
                  style={[
                    styles.trendingChip,
                    { backgroundColor: chipBg, borderColor: cardBorder },
                  ]}
                >
                  <FlameIcon color={accentGold} size={14} />
                  <Text
                    style={[styles.recentChipText, { color: colors.text }]}
                  >
                    {term}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        </ScrollView>
      )}

      <FilterModal
        visible={filterModalVisible}
        initialFilters={filters}
        resultsCount={results.length > 0 ? results.length : undefined}
        mode={mode}
        colors={colors}
        onReset={() => setFilters(DEFAULT_FILTERS)}
        onApply={nextFilters => {
          setFilters(nextFilters);
          setFilterModalVisible(false);
          runSearchOrFilter(query || submittedQuery, nextFilters, 'filter');
        }}
        onDismiss={() => setFilterModalVisible(false)}
      />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  filterIconBtn: {
    paddingLeft: 4,
  },
  activeFiltersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 10,
  },
  chipsScroll: {
    gap: 8,
    alignItems: 'center',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  activeFilterChipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    color: palette.ink,
  },
  clearAllText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  idleBody: {
    paddingHorizontal: 16,
    paddingTop: 6,
    gap: 22,
  },
  idleSection: {
    gap: 12,
  },
  idleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  idleSectionTitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  trendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  recentChipText: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
  },
  suggestionsList: {
    paddingHorizontal: 16,
  },
  searchForRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  searchForText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14.5,
  },
  suggestionRow: {
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  suggestionText: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyIconStage: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    textAlign: 'center',
  },
  stateSub: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 260,
  },
  gridContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 12,
  },
  gridRow: {
    gap: 12,
  },
  resultCard: {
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
});
