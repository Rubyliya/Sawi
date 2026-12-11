import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AuthWaves } from '../components/AuthLayout';
import CategoriesView from '../components/CategoriesView';
import CreatePostScreen from './CreatePostScreen';
import EditProfileView from '../components/EditProfileView';
import ListingDetailsSheet from '../components/ListingDetailsSheet';
import ListingMediaCarousel, {
  clearListingMediaCache,
} from '../components/ListingMediaCarousel';
import OwnProfileView from '../components/OwnProfileView';
import {
  PostDetailsView,
  ProfileSmartImage,
} from '../components/ProfileSharedView';
import SearchAndFilterView from '../components/SearchAndFilterView';
import SellerProfileView from '../components/SellerProfileView';
import SettingsView from '../components/SettingsView';
import {
  CategoriesTabIcon,
  ChevronDownIcon,
  EmptyBoxIcon,
  HeartIcon,
  HomeTabIcon,
  MessagesTabIcon,
  MoreVerticalIcon,
  PlusIcon,
  ProfileTabIcon,
  SearchIcon,
  ShareIcon,
} from '../components/HomeIcons';
import LocationBottomSheet from '../components/LocationBottomSheet';
import {
  AvatarPlaceholderIcon,
  LocationPinIcon,
} from '../components/ProfileIcons';
import { CATEGORY_LISTINGS, mapApiCategories } from '../constants/categories';
import {
  DEFAULT_USER_LISTINGS,
  resolveSellerProfile,
} from '../constants/profiles';
import {
  getLocalizedLocationCity,
  getLocalizedLocationName,
  getLocalizedPlaceLabel,
} from '../constants/locations';
import {
  getDirectionStyle,
  normalizeAppLanguage,
  pickLocalizedText,
} from '../i18n';
import { getCategories } from '../services/api/CategoryApi';
import {
  deleteListing,
  extractListingsArray,
  getListings,
  getListingsByCategory,
  hasListingsPayload,
  mapApiListing,
  updateListing,
} from '../services/api/ListingApi';
import { getProfile, resolveAvatarUri } from '../services/api/ProfileApi';
import { useAppDispatch, useAppSelector } from '../store';
import {
  dismissLocationPrompt,
  setSelectedLocation,
  setUserProfile,
} from '../store/authSlice';
import { authColors, fonts, palette } from '../theme';
import LogoLight from '../assets/auth/logo-light.svg';
import LogoDark from '../assets/auth/logo-dark.svg';
const diningPhoto = require('../assets/onboarding/dining.png');
const carPhoto = require('../assets/onboarding/car.png');
const shopperPhoto = require('../assets/onboarding/shopper.png');
const fallbackCarPhoto = require('../assets/car.png');
const CATEGORIES = [
  { key: 'For You', labelKey: 'home.chips.forYou' },
  { key: 'Cars', labelKey: 'home.chips.cars' },
  { key: 'Electronics', labelKey: 'home.chips.electronics' },
  { key: '+4', labelKey: 'home.chips.more' },
];
const SAMPLE_FEED = [
  {
    id: '1',
    sellerId: 'ahmed-k',
    seller: 'Ahmed K.',
    sellerAr: 'أحمد ك.',
    title: '1984 Vintage Clock',
    titleAr: 'ساعة كلاسيكية 1984',
    priceAmount: '42,000',
    timeAgo: '2h ago',
    timeAgoAr: 'منذ ساعتين',
    likes: 128,
    mediaLabel: '1/8',
    category: 'Electronics',
    categoryLabel: 'Electronics · Clocks & Lamps',
    categoryLabelAr: 'الإلكترونيات · الساعات والمصابيح',
    condition: 'used',
    photosCount: 8,
    image: diningPhoto,
    fallbackImage: diningPhoto,
  },
  {
    id: '2',
    sellerId: 'sara-m',
    seller: 'Sara M.',
    sellerAr: 'سارة م.',
    title: '2022 Range Rover Sport',
    titleAr: 'رينج روفر سبورت 2022',
    priceAmount: '285,000',
    timeAgo: '4h ago',
    timeAgoAr: 'منذ 4 ساعات',
    likes: 214,
    mediaLabel: '1/6',
    category: 'Cars',
    categoryLabel: 'Cars · SUVs',
    categoryLabelAr: 'السيارات · دفع رباعي',
    condition: 'used',
    photosCount: 6,
    image: carPhoto,
    fallbackImage: carPhoto,
  },
  {
    id: '3',
    sellerId: 'omar-r',
    seller: 'Omar R.',
    sellerAr: 'عمر ر.',
    title: 'Designer Leather Tote',
    titleAr: 'حقيبة جلدية فاخرة',
    priceAmount: '3,400',
    timeAgo: '5h ago',
    timeAgoAr: 'منذ 5 ساعات',
    likes: 64,
    mediaLabel: '1/4',
    category: 'For You',
    categoryLabel: 'Fashion · Bags',
    categoryLabelAr: 'الأزياء · حقائب',
    condition: 'new',
    photosCount: 4,
    image: shopperPhoto,
    fallbackImage: shopperPhoto,
  },
  {
    id: '4',
    sellerId: 'khalid-a',
    seller: 'Khalid A.',
    sellerAr: 'خالد أ.',
    title: '2023 Porsche 911 Carrera',
    titleAr: 'بورش 911 كاريرا 2023',
    priceAmount: '490,000',
    timeAgo: '7h ago',
    timeAgoAr: 'منذ 7 ساعات',
    likes: 342,
    mediaLabel: '1/10',
    category: 'Cars',
    categoryLabel: 'Cars · Sports',
    categoryLabelAr: 'السيارات · سيارات رياضية',
    condition: 'used',
    photosCount: 10,
    image: fallbackCarPhoto,
    fallbackImage: fallbackCarPhoto,
  },
];
/** @param {{ onEditProfile?: () => void, onLogout?: () => void }} props */
export default function HomeScreen({ onEditProfile, onLogout }) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const dispatch = useAppDispatch();
  const Logo = mode === 'dark' ? LogoDark : LogoLight;
  const feedListRef = useRef(null);
  const user = useAppSelector(state => state.auth.user);
  const accessToken = useAppSelector(state => state.auth.accessToken);
  const profile = useAppSelector(state => state.auth.profile);
  const selectedLocation = useAppSelector(state => state.auth.selectedLocation);
  const recentLocations = useAppSelector(state => state.auth.recentLocations);
  const locationPromptDismissed = useAppSelector(
    state => state.auth.locationPromptDismissed,
  );
  const blockedUsers = useAppSelector(state => state.auth.blockedUsers);
  const [activeTab, setActiveTab] = useState('home');
  const [creatingPost, setCreatingPost] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [profileSubPage, setProfileSubPage] = useState(null);
  const [ownProfileTab, setOwnProfileTab] = useState('listings');
  const [ownListingFilter, setOwnListingFilter] = useState('active');
  const [activeSeller, setActiveSeller] = useState(null);
  const [detailsListing, setDetailsListing] = useState(null);
  const [feedSheetListing, setFeedSheetListing] = useState(null);
  const [searchScreenOpen, setSearchScreenOpen] = useState(false);
  const [apiFeedListings, setApiFeedListings] = useState([]);
  const [apiFeedHasPayload, setApiFeedHasPayload] = useState(false);
  const [apiCategories, setApiCategories] = useState([]);
  const [showAllTopCategories, setShowAllTopCategories] = useState(false);
  const [userListings, setUserListings] = useState(DEFAULT_USER_LISTINGS);
  const [messageRecipient, setMessageRecipient] = useState(null);
  const [categoriesResetTick, setCategoriesResetTick] = useState(0);
  const [activeCategory, setActiveCategory] = useState('For You');
  const [feedHeight, setFeedHeight] = useState(
    Math.max(520, windowHeight - 86),
  );
  const [likedIds, setLikedIds] = useState({});
  const [feedMediaProgress, setFeedMediaProgress] = useState({});
  const [activeFeedIndex, setActiveFeedIndex] = useState(0);
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [locationSheetStep, setLocationSheetStep] = useState('where-are-you');
  const [locationToastName, setLocationToastName] = useState(null);
  useEffect(() => {
    if (profile || !accessToken) {
      return;
    }
    let active = true;
    getProfile(accessToken, { showLoader: false })
      .then(res => {
        if (active && res?.success !== false && res?.data) {
          dispatch(setUserProfile(res.data));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken, dispatch, profile]);
  useEffect(() => {
    if (
      activeTab === 'home' &&
      !selectedLocation &&
      !locationPromptDismissed &&
      !locationSheetVisible
    ) {
      setLocationSheetStep('where-are-you');
      setLocationSheetVisible(true);
    }
  }, [
    activeTab,
    locationPromptDismissed,
    locationSheetVisible,
    selectedLocation,
  ]);
  useEffect(() => {
    if (!locationToastName) {
      return;
    }
    const timer = setTimeout(() => setLocationToastName(null), 3500);
    return () => clearTimeout(timer);
  }, [locationToastName]);
  useEffect(() => {
    let active = true;
    getListings({ lang: activeLang }, accessToken ?? null)
      .then(res => {
        if (!active) {
          return;
        }
        if (hasListingsPayload(res)) {
          const mapped = extractListingsArray(res)
            .map(mapApiListing)
            .filter(Boolean);
          setApiFeedHasPayload(true);
          setApiFeedListings(mapped);
        }
      })
      .catch(() => {});
    getCategories({ lang: activeLang }, accessToken ?? null)
      .then(res => {
        if (!active) {
          return;
        }
        if (Array.isArray(res?.data?.categories)) {
          setApiCategories(mapApiCategories(res.data.categories, activeLang));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [accessToken, activeLang]);
  const topCategoryChips = useMemo(() => {
    if (apiCategories.length === 0) {
      return CATEGORIES.map(cat => ({
        key: cat.key,
        label: t(cat.labelKey),
        categoryId: cat.key === 'For You' || cat.key === '+4' ? null : cat.key,
        isMore: cat.key === '+4',
      }));
    }
    const baseChips = [
      {
        key: 'For You',
        label: t('home.chips.forYou'),
        categoryId: null,
        isMore: false,
      },
    ];
    if (!showAllTopCategories && apiCategories.length > 2) {
      const firstTwo = apiCategories.slice(0, 2).map(cat => ({
        key: cat.id,
        label: cat.name,
        categoryId: cat.id,
        isMore: false,
      }));
      return [
        ...baseChips,
        ...firstTwo,
        {
          key: '__more__',
          label: `+${apiCategories.length - 2}`,
          categoryId: null,
          isMore: true,
        },
      ];
    }
    return [
      ...baseChips,
      ...apiCategories.map(cat => ({
        key: cat.id,
        label: cat.name,
        categoryId: cat.id,
        isMore: false,
      })),
    ];
  }, [apiCategories, showAllTopCategories, t]);
  const filteredFeed = useMemo(() => {
    const blockedIds = new Set(blockedUsers.map(u => u.id));
    const sourceFeed = apiFeedHasPayload ? apiFeedListings : SAMPLE_FEED;
    const visibleFeed = sourceFeed.filter(
      item => !blockedIds.has(item.sellerId),
    );
    if (apiFeedHasPayload) {
      return visibleFeed;
    }
    if (activeCategory === 'For You' || activeCategory === '+4') {
      return visibleFeed;
    }
    return visibleFeed.filter(
      item =>
        item.category === activeCategory ||
        String(item.categoryId) === String(activeCategory),
    );
  }, [activeCategory, apiFeedHasPayload, apiFeedListings, blockedUsers]);
  const favoriteListings = useMemo(() => {
    const allListings = [
      ...apiFeedListings,
      ...SAMPLE_FEED,
      ...CATEGORY_LISTINGS,
      ...userListings,
    ];
    const seen = new Set();
    const favs = [];
    for (const item of allListings) {
      if (likedIds[item.id] && !seen.has(item.id)) {
        seen.add(item.id);
        favs.push(item);
      }
    }
    return favs;
  }, [apiFeedListings, likedIds, userListings]);
  const sellerListings = useMemo(() => {
    if (!activeSeller) {
      return [];
    }
    const all = [...apiFeedListings, ...SAMPLE_FEED, ...CATEGORY_LISTINGS];
    return all.filter(
      item =>
        item.sellerId === activeSeller.id ||
        item.seller?.toLowerCase() === activeSeller.name?.toLowerCase(),
    );
  }, [activeSeller, apiFeedListings]);
  const displayName =
    profile?.display_name || user?.name || user?.email || t('home.defaultUser');
  const avatarUri = resolveAvatarUri(profile?.avatar_url ?? user?.avatar_url);
  const profileLocationParts = [
    getLocalizedPlaceLabel(profile?.area_name, activeLang),
    getLocalizedPlaceLabel(profile?.city, activeLang),
    getLocalizedPlaceLabel(profile?.emirate, activeLang),
  ].filter(Boolean);
  const profileLocationText =
    profileLocationParts.length > 0 ? profileLocationParts.join(', ') : null;
  const feedLocationLabel =
    (selectedLocation
      ? getLocalizedLocationName(selectedLocation, activeLang)
      : '') ||
    getLocalizedPlaceLabel(profile?.area_name, activeLang) ||
    getLocalizedPlaceLabel('Downtown Dubai', activeLang);
  const categoryCityLabel =
    (selectedLocation
      ? getLocalizedLocationCity(selectedLocation, activeLang)
      : '') ||
    getLocalizedPlaceLabel(profile?.city, activeLang) ||
    getLocalizedPlaceLabel('Dubai', activeLang);
  const handleOpenLocationSheet = () => {
    setLocationSheetStep(selectedLocation ? 'current' : 'where-are-you');
    setLocationSheetVisible(true);
  };
  const handleConfirmLocation = location => {
    dispatch(setSelectedLocation(location));
    setLocationSheetVisible(false);
    setLocationToastName(getLocalizedLocationName(location, activeLang));
  };
  const handleDismissLocationSheet = () => {
    dispatch(dismissLocationPrompt());
    setLocationSheetVisible(false);
  };
  const handleToggleLike = itemId => {
    setLikedIds(prev => ({
      ...prev,
      [itemId]: !prev[itemId],
    }));
  };
  const handleShare = async item => {
    const itemTitle = pickLocalizedText(item.title, item.titleAr, activeLang);
    const itemPrice = `${t('common.currency')} ${item.priceAmount}`;
    try {
      await Share.share({
        message: t('home.shareMessage', {
          title: itemTitle,
          price: itemPrice,
          location: feedLocationLabel,
        }),
      });
    } catch {
      // Ignore share cancellation errors.
    }
  };
  const handleScrollToNext = index => {
    if (index + 1 < filteredFeed.length) {
      feedListRef.current?.scrollToIndex({ index: index + 1, animated: true });
    }
  };
  const tabBarBg = mode === 'dark' ? '#0B0A0A' : '#FFFFFF';
  const tabBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const tabInactive =
    mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(80,80,80,0.75)';
  const tabActive = mode === 'dark' ? palette.white : palette.ink;
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.72)' : 'rgba(80,80,80,0.85)';
  const sellRingBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(12,13,13,0.14)';

  const handleOpenSeller = ({ sellerId, sellerName, sellerNameAr }) => {
    setActiveSeller(resolveSellerProfile(sellerId, sellerName, sellerNameAr));
  };

  const handleMarkListingSold = listingId => {
    updateListing(listingId, { status: 'sold' }, accessToken ?? null).catch(
      () => {},
    );
    setUserListings(prev =>
      prev.map(item =>
        item.id === listingId ? { ...item, status: 'sold' } : item,
      ),
    );
  };

  const handleDeleteListing = listingId => {
    deleteListing(listingId, accessToken ?? null).catch(() => {});
    setUserListings(prev => prev.filter(item => item.id !== listingId));
    setApiFeedListings(prev => prev.filter(item => item.id !== listingId));
  };

  const handleSelectHomeChip = async chip => {
    if (chip.isMore) {
      if (apiCategories.length > 2) {
        setShowAllTopCategories(true);
      } else {
        setActiveTab('categories');
      }
      return;
    }
    const chipKey = chip.key;
    setActiveCategory(chipKey);
    feedListRef.current?.scrollToOffset({
      offset: 0,
      animated: false,
    });
    try {
      if (chipKey === 'For You') {
        const res = await getListings({ lang: activeLang }, accessToken ?? null);
        if (hasListingsPayload(res)) {
          const mapped = extractListingsArray(res)
            .map(mapApiListing)
            .filter(Boolean);
          setApiFeedHasPayload(true);
          setApiFeedListings(mapped);
        }
      } else {
        const res = await getListingsByCategory(
          chip.categoryId ?? chipKey,
          null,
          { lang: activeLang },
          accessToken ?? null,
        );
        const mapped = extractListingsArray(res)
          .map(mapApiListing)
          .filter(Boolean);
        setApiFeedHasPayload(true);
        setApiFeedListings(mapped);
      }
    } catch {
      if (chipKey !== 'For You') {
        setApiFeedHasPayload(true);
        setApiFeedListings([]);
      }
    }
  };

  const handlePostSubmitted = payload => {
    const coverUri = payload?.photos?.[0]?.uri;
    const formattedPrice = Number(payload.price || 0).toLocaleString('en-US');
    const targetId = editingListing?.id || payload.id || `own-${Date.now()}`;
    const mediaItems = (payload.photos || []).map((p, idx) => ({
      id: `own-media-${idx}-${p.uri}`,
      type: 'image',
      uri: p.uri,
      source: { uri: p.uri },
      fallback: diningPhoto,
    }));
    if (payload.video?.uri) {
      mediaItems.push({
        id: `own-video-${payload.video.uri}`,
        type: 'video',
        uri: payload.video.uri,
        source: { uri: payload.video.uri },
        fallback: diningPhoto,
      });
    }
    const savedListing = {
      id: String(targetId),
      rawId: payload.id ?? editingListing?.rawId ?? targetId,
      categoryId: payload.category_id,
      subcategoryId: payload.subcategory_id,
      sellerId: user?.id ? String(user.id) : undefined,
      seller: displayName,
      sellerAr: displayName,
      sellerAvatarSource: avatarUri ? { uri: avatarUri } : null,
      title: payload.title,
      titleAr: payload.title,
      price: payload.price,
      priceAmount: formattedPrice,
      condition: payload.condition || payload.item_condition || 'used',
      location: payload.location?.name || feedLocationLabel,
      locationAr: payload.location?.name || feedLocationLabel,
      description: payload.description || '',
      descriptionAr: payload.description || '',
      photosCount: mediaItems.length || 1,
      mediaLabel: `1/${mediaItems.length || 1}`,
      images: payload.images || [],
      mediaItems,
      hasFullMedia: true,
      attributes: payload.attributes || {},
      status: 'active',
      image: coverUri ? { uri: coverUri } : diningPhoto,
      fallbackImage: diningPhoto,
    };
    if (editingListing) {
      clearListingMediaCache();
      setUserListings(prev =>
        prev.map(item => (item.id === editingListing.id ? savedListing : item)),
      );
      setEditingListing(null);
    } else {
      setUserListings(prev => [savedListing, ...prev]);
      setApiFeedHasPayload(true);
      setApiFeedListings(prev => [savedListing, ...prev]);
    }
  };

  if (detailsListing) {
    return (
      <>
        <StatusBar
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        />
        <PostDetailsView
          listing={detailsListing}
          mode={mode}
          colors={colors}
          accessToken={accessToken}
          onClose={() => setDetailsListing(null)}
        />
      </>
    );
  }

  if (profileSubPage === 'settings') {
    return (
      <>
        <StatusBar
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        />
        <SettingsView
          mode={mode}
          colors={colors}
          user={user}
          onBack={() => setProfileSubPage(null)}
          onOpenEditProfile={() => setProfileSubPage('edit-profile')}
          onLogout={onLogout}
        />
      </>
    );
  }

  if (profileSubPage === 'edit-profile') {
    return (
      <>
        <StatusBar
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        />
        <EditProfileView
          mode={mode}
          colors={colors}
          accessToken={accessToken}
          user={user}
          profile={profile}
          selectedLocation={selectedLocation}
          recentLocations={recentLocations}
          onBack={() => setProfileSubPage(null)}
          onSaved={() => setProfileSubPage(null)}
        />
      </>
    );
  }

  if (creatingPost) {
    return (
      <>
        <StatusBar
          barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
        />
        <CreatePostScreen
          mode={mode}
          colors={colors}
          accessToken={accessToken}
          selectedLocation={selectedLocation}
          recentLocations={recentLocations}
          profile={profile}
          editingListing={editingListing}
          onSubmitListing={handlePostSubmitted}
          onClose={() => {
            const wasEditing = Boolean(editingListing);
            setCreatingPost(false);
            setEditingListing(null);
            setActiveTab(wasEditing ? 'profile' : 'home');
          }}
        />
      </>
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
      <StatusBar
        barStyle={
          activeTab === 'home' || mode === 'dark'
            ? 'light-content'
            : 'dark-content'
        }
      />

      {activeSeller ? (
        <SellerProfileView
          seller={activeSeller}
          sellerListings={sellerListings}
          mode={mode}
          colors={colors}
          onBack={() => setActiveSeller(null)}
          onMessageSeller={sellerObj => {
            setMessageRecipient(sellerObj);
            setActiveSeller(null);
            setActiveTab('messages');
          }}
          onViewListingDetails={item => setDetailsListing(item)}
        />
      ) : searchScreenOpen ? (
        <SearchAndFilterView
          mode={mode}
          colors={colors}
          accessToken={accessToken}
          selectedLocation={selectedLocation}
          fallbackListings={[
            ...apiFeedListings,
            ...SAMPLE_FEED,
            ...CATEGORY_LISTINGS,
          ]}
          onBack={() => setSearchScreenOpen(false)}
          onSelectListing={item => setFeedSheetListing(item)}
        />
      ) : (
        <>
          {activeTab === 'home' && (
        <View
          style={styles.feedContainer}
          onLayout={e => {
            const measured = e.nativeEvent.layout.height;
            if (measured > 0 && Math.abs(measured - feedHeight) > 1) {
              setFeedHeight(measured);
            }
          }}
        >
          {filteredFeed.length === 0 ? (
            <View style={styles.emptyFeedWrap}>
              <View style={styles.emptyFeedIconStage}>
                <View style={styles.emptyFeedGlow} />
                <EmptyBoxIcon
                  strokeColor={palette.goldLight}
                  badgeBgColor="#121010"
                  size={74}
                />
              </View>
              <Text style={styles.emptyFeedTitle}>
                {t('home.noListingsTitle')}
              </Text>
              <Text style={styles.emptyFeedSubtitle}>
                {t('home.noListingsSubtitle')}
              </Text>
              {activeCategory !== 'For You' && (
                <Pressable
                  onPress={() =>
                    handleSelectHomeChip({
                      key: 'For You',
                      label: t('home.chips.forYou'),
                      categoryId: null,
                      isMore: false,
                    })
                  }
                  accessibilityRole="button"
                  accessibilityLabel={t('home.showAllListings')}
                  style={({ pressed }) => [
                    styles.emptyFeedBtn,
                    {
                      backgroundColor: colors.primaryBg,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.emptyFeedBtnText,
                      { color: colors.primaryText },
                    ]}
                  >
                    {t('home.showAllListings')}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <FlatList
              ref={feedListRef}
              data={filteredFeed}
            keyExtractor={item => item.id}
            pagingEnabled
            decelerationRate="fast"
            snapToInterval={feedHeight}
            snapToAlignment="start"
            disableIntervalMomentum
            bounces={false}
            showsVerticalScrollIndicator={false}
            accessibilityLabel={t('home.listingsFeedA11y')}
            onMomentumScrollEnd={e => {
              const offsetY = e?.nativeEvent?.contentOffset?.y ?? 0;
              if (feedHeight > 0) {
                const nextIndex = Math.max(
                  0,
                  Math.min(
                    Math.max(0, filteredFeed.length - 1),
                    Math.round(offsetY / feedHeight),
                  ),
                );
                setActiveFeedIndex(nextIndex);
              }
            }}
            getItemLayout={(_, index) => ({
              length: feedHeight,
              offset: feedHeight * index,
              index,
            })}
            renderItem={({ item, index }) => {
              const isLiked = Boolean(likedIds[item.id]);
              const displayLikes = item.likes + (isLiked ? 1 : 0);
              const itemTitle = pickLocalizedText(
                item.title,
                item.titleAr,
                activeLang,
              );
              const itemSeller = pickLocalizedText(
                item.seller,
                item.sellerAr,
                activeLang,
              );
              const itemTimeAgo = pickLocalizedText(
                item.timeAgo,
                item.timeAgoAr,
                activeLang,
              );
              const itemPrice = `${t('common.currency')} ${item.priceAmount}`;
              const slideMediaProgress = feedMediaProgress[item.id];
              const mediaCounterLabel = slideMediaProgress
                ? `${slideMediaProgress.index + 1}/${slideMediaProgress.total}`
                : item.mediaLabel;
              return (
                <View style={[styles.feedSlide, { height: feedHeight }]}>
                  <View style={StyleSheet.absoluteFill}>
                    <ListingMediaCarousel
                      item={item}
                      width={windowWidth}
                      height={feedHeight}
                      accessToken={accessToken}
                      title={itemTitle}
                      dotsBottom={150}
                      imageResizeMode="contain"
                      videoResizeMode="contain"
                      isVisible={
                        activeTab === 'home' &&
                        !creatingPost &&
                        !detailsListing &&
                        !feedSheetListing &&
                        !searchScreenOpen &&
                        !activeSeller &&
                        index === activeFeedIndex
                      }
                      onMediaStateChange={nextState =>
                        setFeedMediaProgress(prev => {
                          const curr = prev[item.id];
                          if (
                            curr &&
                            curr.index === nextState.index &&
                            curr.total === nextState.total
                          ) {
                            return prev;
                          }
                          return { ...prev, [item.id]: nextState };
                        })
                      }
                    />
                  </View>

                  <View
                    pointerEvents="none"
                    style={[StyleSheet.absoluteFill, styles.feedGradient]}
                  />

                  <View style={styles.rightRail}>
                    <Pressable
                      onPress={() => handleToggleLike(item.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Like ${item.title}`}
                      style={styles.railAction}
                    >
                      <View style={styles.railCircle}>
                        <HeartIcon
                          color={isLiked ? '#E57373' : palette.white}
                          filled={isLiked}
                          size={21}
                        />
                      </View>
                      <Text style={styles.railLabel}>{displayLikes}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleShare(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Share ${item.title}`}
                      style={styles.railAction}
                    >
                      <View style={styles.railCircle}>
                        <ShareIcon color={palette.white} size={20} />
                      </View>
                      <Text style={styles.railLabel}>{t('home.share')}</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleScrollToNext(index)}
                      accessibilityRole="button"
                      accessibilityLabel={`More options for ${item.title}`}
                      style={styles.railAction}
                    >
                      <View style={styles.railCircle}>
                        <MoreVerticalIcon color={palette.white} size={20} />
                      </View>
                    </Pressable>
                  </View>

                  <View
                    pointerEvents="box-none"
                    style={styles.bottomListingOverlay}
                  >
                    <Pressable
                      onPress={() =>
                        handleOpenSeller({
                          sellerId: item.sellerId,
                          sellerName: item.seller,
                          sellerNameAr: item.sellerAr,
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`View seller ${item.seller}`}
                      style={styles.sellerRow}
                    >
                      <View style={styles.sellerAvatar}>
                        {item.sellerAvatarSource ? (
                          <ProfileSmartImage
                            source={item.sellerAvatarSource}
                            fallbackSource={diningPhoto}
                            resizeMode="cover"
                            style={styles.sellerAvatarImg}
                          />
                        ) : (
                          <AvatarPlaceholderIcon
                            color={palette.goldLight}
                            size={18}
                          />
                        )}
                      </View>
                      <Text style={styles.sellerName}>{itemSeller}</Text>
                    </Pressable>

                    <Text style={styles.listingTitle}>{itemTitle}</Text>
                    <Text
                      style={[
                        styles.listingPrice,
                        { color: palette.goldLight },
                      ]}
                    >
                      {itemPrice}
                    </Text>
                    <Text style={styles.listingMeta}>
                      {`${
                        (item.location
                          ? pickLocalizedText(
                              item.location,
                              item.locationAr,
                              activeLang,
                            )
                          : '') || feedLocationLabel
                      } · ${itemTimeAgo}`}
                    </Text>

                    <View style={styles.detailsRow}>
                      <Pressable
                        onPress={() => setFeedSheetListing(item)}
                        accessibilityRole="button"
                        accessibilityLabel={`Tap for details ${item.title}`}
                        style={styles.detailsTap}
                      >
                        <ChevronDownIcon color={palette.goldLight} size={14} />
                        <Text
                          style={[
                            styles.detailsText,
                            { color: palette.goldLight },
                          ]}
                        >
                          {t('home.tapForDetails')}
                        </Text>
                      </Pressable>

                      <View style={styles.mediaCounterPill}>
                        <Text style={styles.mediaCounterText}>
                          {mediaCounterLabel}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
              );
            }}
          />
          )}

          <View
            pointerEvents="box-none"
            style={[styles.topOverlay, { paddingTop: insets.top + 10 }]}
          >
            <View style={styles.topRow}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipsScroll}
                contentContainerStyle={styles.chipsRow}
              >
                {topCategoryChips.map(category => {
                  const active = activeCategory === category.key;
                  return (
                    <Pressable
                      key={category.key}
                      onPress={() => handleSelectHomeChip(category)}
                      accessibilityRole="button"
                      accessibilityLabel={`Category ${category.label}`}
                      style={[
                        styles.chip,
                        active
                          ? { backgroundColor: colors.primaryBg }
                          : styles.chipIdle,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active ? colors.primaryText : palette.white,
                          },
                        ]}
                      >
                        {category.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.topIconRow}>
                <Pressable
                  onPress={() => setSearchScreenOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.searchListingsA11y')}
                  style={styles.topCircleBtn}
                >
                  <SearchIcon color={palette.white} size={17} />
                </Pressable>
                <Pressable
                  onPress={handleOpenLocationSheet}
                  accessibilityRole="button"
                  accessibilityLabel="Open location picker"
                  style={styles.topCircleBtn}
                >
                  <LocationPinIcon color={palette.white} size={17} />
                </Pressable>
              </View>
            </View>

            {!!locationToastName && (
              <View
                style={styles.locationToast}
                accessibilityLabel={t('home.locationSetA11y', {
                  name: locationToastName,
                })}
              >
                <LocationPinIcon color={palette.white} size={16} />
                <Text style={styles.locationToastText}>
                  {t('home.locationSetPrefix')}
                  <Text style={{ color: palette.goldLight }}>
                    {locationToastName}
                  </Text>
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {activeTab === 'profile' && (
        <OwnProfileView
          mode={mode}
          colors={colors}
          displayName={displayName}
          avatarUri={avatarUri}
          locationText={
            profileLocationText ||
            (selectedLocation
              ? getLocalizedLocationName(selectedLocation, activeLang)
              : '') ||
            feedLocationLabel
          }
          listings={userListings}
          favoriteListings={favoriteListings}
          activeProfileTab={ownProfileTab}
          onChangeProfileTab={setOwnProfileTab}
          listingFilter={ownListingFilter}
          onChangeListingFilter={setOwnListingFilter}
          onToggleFavorite={handleToggleLike}
          onOpenSettings={() => setProfileSubPage('settings')}
          onOpenEditProfile={() => setProfileSubPage('edit-profile')}
          onViewListingDetails={item => setDetailsListing(item)}
          onEditListing={target => {
            setEditingListing(target);
            setCreatingPost(true);
          }}
          onMarkListingSold={handleMarkListingSold}
          onDeleteListing={handleDeleteListing}
        />
      )}

      {activeTab === 'categories' && (
        <CategoriesView
          mode={mode}
          colors={colors}
          cityName={categoryCityLabel}
          accessToken={accessToken}
          resetTick={categoriesResetTick}
          onOpenSellerProfile={handleOpenSeller}
        />
      )}

      {(activeTab === 'sell' || activeTab === 'messages') && (
        <View style={styles.tabPage}>
          <AuthWaves mode={mode} />
          <View
            style={[styles.placeholderCenter, { paddingTop: insets.top + 24 }]}
          >
            <Logo
              width={128}
              height={47}
              accessibilityLabel={t('common.sawi')}
            />
            <Text style={[styles.placeholderTitle, { color: colors.text }]}>
              {activeTab === 'sell'
                ? t('home.tabs.createListing')
                : messageRecipient
                ? pickLocalizedText(
                    messageRecipient.name,
                    messageRecipient.nameAr,
                    activeLang,
                  )
                : t('home.tabs.messages')}
            </Text>
            <Text style={[styles.placeholderSub, { color: subtleColor }]}>
              {t('common.comingSoon')}
            </Text>
          </View>
        </View>
      )}
        </>
      )}

      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: tabBarBg,
            borderTopColor: tabBorder,
            paddingBottom: Math.max(10, insets.bottom),
          },
        ]}
      >
        <Pressable
          onPress={() => {
            setActiveSeller(null);
            setSearchScreenOpen(false);
            setActiveTab('home');
          }}
          accessibilityRole="tab"
          accessibilityState={{
            selected: !activeSeller && !searchScreenOpen && activeTab === 'home',
          }}
          accessibilityLabel="Home tab"
          style={styles.tabItem}
        >
          <HomeTabIcon
            color={activeTab === 'home' ? tabActive : tabInactive}
            size={21}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'home' ? tabActive : tabInactive },
            ]}
          >
            {t('home.tabs.home')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveSeller(null);
            setSearchScreenOpen(false);
            if (activeTab === 'categories') {
              setCategoriesResetTick(tick => tick + 1);
            } else {
              setActiveTab('categories');
            }
          }}
          accessibilityRole="tab"
          accessibilityState={{
            selected:
              !activeSeller && !searchScreenOpen && activeTab === 'categories',
          }}
          accessibilityLabel="Categories tab"
          style={styles.tabItem}
        >
          <CategoriesTabIcon
            color={activeTab === 'categories' ? tabActive : tabInactive}
            size={20}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'categories' ? tabActive : tabInactive },
            ]}
          >
            {t('home.tabs.categories')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveSeller(null);
            setSearchScreenOpen(false);
            setCreatingPost(true);
          }}
          accessibilityRole="button"
          accessibilityLabel={t('home.tabs.createListingA11y')}
          style={styles.sellTabWrap}
        >
          <View style={[styles.sellOuterRing, { borderColor: sellRingBorder }]}>
            <View
              style={[
                styles.sellInnerCircle,
                { backgroundColor: colors.primaryBg },
              ]}
            >
              <PlusIcon color={colors.primaryText} size={22} />
            </View>
          </View>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveSeller(null);
            setSearchScreenOpen(false);
            setActiveTab('messages');
          }}
          accessibilityRole="tab"
          accessibilityState={{
            selected:
              !activeSeller && !searchScreenOpen && activeTab === 'messages',
          }}
          accessibilityLabel="Messages tab"
          style={styles.tabItem}
        >
          <MessagesTabIcon
            color={activeTab === 'messages' ? tabActive : tabInactive}
            size={20}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'messages' ? tabActive : tabInactive },
            ]}
          >
            {t('home.tabs.messages')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setActiveSeller(null);
            setSearchScreenOpen(false);
            setActiveTab('profile');
          }}
          accessibilityRole="tab"
          accessibilityState={{
            selected:
              !activeSeller && !searchScreenOpen && activeTab === 'profile',
          }}
          accessibilityLabel="Profile tab"
          style={styles.tabItem}
        >
          <ProfileTabIcon
            color={activeTab === 'profile' ? tabActive : tabInactive}
            size={21}
          />
          <Text
            style={[
              styles.tabLabel,
              { color: activeTab === 'profile' ? tabActive : tabInactive },
            ]}
          >
            {t('home.tabs.profile')}
          </Text>
        </Pressable>
      </View>

      <LocationBottomSheet
        visible={locationSheetVisible}
        initialStep={locationSheetStep}
        currentLocation={selectedLocation}
        recentLocations={recentLocations}
        mode={mode}
        colors={colors}
        onConfirmLocation={handleConfirmLocation}
        onDismiss={handleDismissLocationSheet}
      />

      <ListingDetailsSheet
        visible={!!feedSheetListing}
        listing={feedSheetListing}
        accessToken={accessToken}
        mode={mode}
        colors={colors}
        onDismiss={() => setFeedSheetListing(null)}
        onViewSellerProfile={sellerInfo => {
          setFeedSheetListing(null);
          handleOpenSeller(sellerInfo);
        }}
        onMessageSeller={sellerObj => {
          setFeedSheetListing(null);
          setMessageRecipient(sellerObj);
          setActiveTab('messages');
        }}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  feedContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#121010',
  },
  emptyFeedWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyFeedIconStage: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyFeedGlow: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(70,5,13,0.75)',
  },
  emptyFeedTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    color: palette.white,
    textAlign: 'center',
  },
  emptyFeedSubtitle: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    color: 'rgba(255,255,255,0.72)',
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyFeedBtn: {
    marginTop: 12,
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFeedBtnText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  feedSlide: {
    width: '100%',
    position: 'relative',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  feedGradient: {
    backgroundImage:
      'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.08) 36%, rgba(0,0,0,0.22) 64%, rgba(0,0,0,0.88) 100%)',
  },
  topOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 14,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chipsScroll: {
    flex: 1,
  },
  chipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingRight: 4,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  chipIdle: {
    backgroundColor: 'rgba(20,18,18,0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  chipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  topIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(20,18,18,0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationToast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(18,16,16,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  locationToastText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: palette.white,
  },
  rightRail: {
    position: 'absolute',
    right: 14,
    bottom: 92,
    alignItems: 'center',
    gap: 16,
  },
  railAction: {
    alignItems: 'center',
    gap: 4,
  },
  railCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(20,18,18,0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: palette.white,
  },
  bottomListingOverlay: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    paddingRight: 76,
    gap: 4,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  sellerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(20,18,18,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(238,207,143,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sellerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  sellerName: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: palette.white,
  },
  listingTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    color: palette.white,
  },
  listingPrice: {
    fontFamily: fonts.heading,
    fontSize: 16,
    lineHeight: 22,
  },
  listingMeta: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: 'rgba(255,255,255,0.76)',
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  detailsTap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  detailsText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  mediaCounterPill: {
    backgroundColor: 'rgba(20,18,18,0.68)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  mediaCounterText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    color: palette.white,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  tabLabel: {
    fontFamily: fonts.regular,
    fontSize: 11,
  },
  sellTabWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellOuterRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellInnerCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPage: {
    flex: 1,
    overflow: 'hidden',
  },
  profileContent: {
    flex: 1,
    paddingHorizontal: 16,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTag: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  profileCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileMiddle: {
    gap: 14,
  },
  languageCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  languageCardTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  avatarRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  welcomeTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  emailText: {
    fontFamily: fonts.body,
    fontSize: 14,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
  },
  actions: {
    gap: 12,
  },
  placeholderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  placeholderTitle: {
    fontFamily: fonts.heading,
    fontSize: 24,
    marginTop: 12,
  },
  placeholderSub: {
    fontFamily: fonts.body,
    fontSize: 15,
  },
});
