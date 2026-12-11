import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AuthWaves } from '../components/AuthLayout';
import DynamicAttributeFields, {
  buildAttributesPayload,
  formatAttributeSummaryValue,
  getAttributeLabel,
  initializeAttributeValues,
  validateDynamicAttributes,
} from '../components/DynamicAttributeFields';
import {
  ChevronRightIcon,
  CloseIcon,
  EmptyBoxIcon,
  PlusIcon,
} from '../components/HomeIcons';
import LocationBottomSheet from '../components/LocationBottomSheet';
import ListingMediaCarousel from '../components/ListingMediaCarousel';
import {
  DragGripIcon,
  PhotoGalleryIcon,
  ShieldCheckIcon,
  SuccessCheckBadgeIcon,
  VideoCameraIcon,
} from '../components/PostIcons';
import { LocationPinIcon } from '../components/ProfileIcons';
import { mapApiCategories } from '../constants/categories';
import {
  getLocalizedLocationName,
  getLocalizedPlaceLabel,
} from '../constants/locations';
import { getDirectionStyle, normalizeAppLanguage } from '../i18n';
import {
  getCategories,
  getCategoryAttributes,
} from '../services/api/CategoryApi';
import {
  createListing,
  resolveListingImageUri,
  updateListing,
  uploadListingImages,
} from '../services/api/ListingApi';
import {
  getApiErrorMessage,
  parseApiResponseError,
} from '../services/api/errorUtils';
import { fonts, palette } from '../theme';

const MAX_PHOTOS = 15;
const DESCRIPTION_MAX_LENGTH = 200;

function SmartImage({ source, fallbackSource, ...rest }) {
  const [useFallback, setUseFallback] = useState(false);
  useEffect(() => {
    setUseFallback(false);
  }, [source]);
  return (
    <Image
      {...rest}
      source={useFallback ? fallbackSource : source}
      onError={() => {
        if (!useFallback) {
          setUseFallback(true);
        }
      }}
    />
  );
}

function DraggablePhotoTile({
  photo,
  index,
  tileWidth,
  tileHeight,
  gap,
  isDragging,
  onDragStart,
  onDragEnd,
  onRemove,
  onMakeCover,
  coverLabel,
  removeA11y,
  setCoverA11y,
}) {
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragCallbacksRef = useRef({
    index,
    tileWidth,
    tileHeight,
    gap,
    onDragStart,
    onDragEnd,
  });
  dragCallbacksRef.current = {
    index,
    tileWidth,
    tileHeight,
    gap,
    onDragStart,
    onDragEnd,
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8,
        onPanResponderGrant: () => {
          dragCallbacksRef.current.onDragStart(dragCallbacksRef.current.index);
        },
        onPanResponderMove: (_, gesture) => {
          setDragOffset({ x: gesture.dx, y: gesture.dy });
        },
        onPanResponderRelease: (_, gesture) => {
          const {
            index: fromIdx,
            tileWidth: w,
            tileHeight: h,
            gap: g,
            onDragEnd: finish,
          } = dragCallbacksRef.current;
          const colDelta = Math.round(gesture.dx / (w + g));
          const rowDelta = Math.round(gesture.dy / (h + g));
          setDragOffset({ x: 0, y: 0 });
          finish(fromIdx, fromIdx + rowDelta * 4 + colDelta);
        },
        onPanResponderTerminate: () => {
          setDragOffset({ x: 0, y: 0 });
          dragCallbacksRef.current.onDragEnd(
            dragCallbacksRef.current.index,
            dragCallbacksRef.current.index,
          );
        },
      }),
    [],
  );

  return (
    <View
      {...panResponder.panHandlers}
      style={[
        styles.photoTile,
        isDragging ? styles.photoTileDragging : styles.photoTileIdle,
        {
          width: tileWidth,
          height: tileHeight,
          transform: [
            { translateX: dragOffset.x },
            { translateY: dragOffset.y },
            { scale: isDragging ? 1.05 : 1 },
          ],
        },
      ]}
    >
      <Image
        source={{ uri: photo.uri }}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        accessibilityLabel={`Listing photo ${index + 1}`}
      />
      <View style={styles.photoTileOverlay} />

      <Pressable
        onPress={() => onRemove(index)}
        accessibilityRole="button"
        accessibilityLabel={removeA11y}
        hitSlop={6}
        style={styles.removePhotoBtn}
      >
        <CloseIcon color={palette.white} size={11} />
      </Pressable>

      <View style={styles.photoBottomBar}>
        <Pressable
          onPress={() => {
            if (index > 0) {
              onMakeCover(index);
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={index === 0 ? coverLabel : setCoverA11y}
          style={styles.gripBtn}
        >
          <DragGripIcon color="rgba(255,255,255,0.9)" size={12} />
        </Pressable>

        {index === 0 && (
          <View style={styles.coverBadge}>
            <Text style={styles.coverBadgeText}>{coverLabel}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

function formatPriceDisplay(rawPrice) {
  const num = Number(String(rawPrice).trim());
  if (!Number.isFinite(num)) {
    return String(rawPrice).trim();
  }
  return num.toLocaleString('en-US');
}

/**
 * Multi-step listing creation flow:
 * 1. Category -> 2. Subcategory -> 3. Add Photos -> 4. Item Details (dynamic attributes) -> Preview -> Live
 * @param {{
 *   mode: 'light' | 'dark',
 *   colors: any,
 *   accessToken?: string | null,
 *   selectedLocation?: any,
 *   recentLocations?: any[],
 *   profile?: any,
 *   editingListing?: any,
 *   onClose?: () => void,
 *   onSubmitListing?: (payload: any) => void,
 * }} props
 */
export default function CreatePostScreen({
  mode,
  colors,
  accessToken,
  selectedLocation,
  recentLocations = [],
  profile,
  editingListing = null,
  onClose,
  onSubmitListing,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [step, setStep] = useState(() =>
    editingListing && editingListing.categoryId ? 'details' : 'category',
  );
  const [rawCategories, setRawCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesRefreshing, setCategoriesRefreshing] = useState(false);
  const [categoriesError, setCategoriesError] = useState(null);

  const [selectedCategoryId, setSelectedCategoryId] = useState(() =>
    editingListing?.categoryId ? String(editingListing.categoryId) : null,
  );
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(() =>
    editingListing?.subcategoryId ? String(editingListing.subcategoryId) : null,
  );

  const [photos, setPhotos] = useState(() => {
    if (!editingListing) {
      return [];
    }
    const rawImages = Array.isArray(editingListing.images)
      ? editingListing.images
      : [];
    return rawImages
      .map((img, idx) => {
        const rawPath =
          typeof img === 'string' ? img : img?.url || img?.image_url || img?.path;
        const resolved = resolveListingImageUri(rawPath);
        if (!resolved) {
          return null;
        }
        return {
          id: `edit-img-${idx}`,
          uri: resolved,
          uploadedUrl: rawPath,
          fileName: `photo-${idx + 1}.jpg`,
          type: 'image/jpeg',
        };
      })
      .filter(Boolean);
  });
  const [video, setVideo] = useState(null);
  const [draggingPhotoIndex, setDraggingPhotoIndex] = useState(null);
  const [mediaSheetMode, setMediaSheetMode] = useState(null);
  const [mediaError, setMediaError] = useState(null);
  const [imagesUploading, setImagesUploading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState(null);

  const [title, setTitle] = useState(() => editingListing?.title || '');
  const [condition, setCondition] = useState(
    () => editingListing?.condition || 'used',
  );
  const [price, setPrice] = useState(() =>
    editingListing?.price
      ? String(editingListing.price)
      : editingListing?.priceAmount
      ? String(editingListing.priceAmount).replace(/,/g, '')
      : '',
  );
  const [listingLocation, setListingLocation] = useState(() => {
    if (editingListing?.location) {
      return {
        id: 'edit-location',
        name: editingListing.areaName || editingListing.location,
        city: editingListing.city || 'Dubai',
        emirate: editingListing.emirate || 'Dubai',
        country: 'UAE',
        lat: editingListing.lat ?? 25.1972,
        lng: editingListing.lng ?? 55.2744,
      };
    }
    if (selectedLocation) {
      return selectedLocation;
    }
    if (profile?.area_name || profile?.city) {
      return {
        id: 'profile-location',
        name: profile.area_name || profile.city,
        city: profile.city || profile.emirate || 'Dubai',
        emirate: profile.emirate || profile.city || 'Dubai',
        country: 'UAE',
        lat: profile.lat ?? 25.1972,
        lng: profile.lng ?? 55.2744,
      };
    }
    return null;
  });
  const [locationSheetVisible, setLocationSheetVisible] = useState(false);
  const [description, setDescription] = useState(
    () => editingListing?.description || '',
  );

  const [attributes, setAttributes] = useState([]);
  const [attributesLoading, setAttributesLoading] = useState(false);
  const [attributesError, setAttributesError] = useState(null);
  const [attributeValues, setAttributeValues] = useState(
    () => editingListing?.attributes || {},
  );
  const [detailsError, setDetailsError] = useState(null);
  const [previewMediaProgress, setPreviewMediaProgress] = useState({
    index: 0,
    total: 1,
  });

  const [leaveModalVisible, setLeaveModalVisible] = useState(false);

  const categories = useMemo(
    () => mapApiCategories(rawCategories, activeLang),
    [rawCategories, activeLang],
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
        setCategoriesRefreshing(true);
      } else {
        setCategoriesLoading(true);
      }
      setCategoriesError(null);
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
          setCategoriesError(parsed.message);
          return;
        }
        setRawCategories(
          Array.isArray(res?.data?.categories) ? res.data.categories : [],
        );
      } catch (err) {
        setCategoriesError(
          getApiErrorMessage(err, t('categories.unableToLoadMessage')),
        );
      } finally {
        setCategoriesLoading(false);
        setCategoriesRefreshing(false);
      }
    },
    [accessToken, activeLang, t],
  );

  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);

  const loadCategoryAttributes = useCallback(async () => {
    if (!selectedCategoryId) {
      setAttributes([]);
      return;
    }
    setAttributesLoading(true);
    setAttributesError(null);
    try {
      const res = await getCategoryAttributes(
        selectedCategoryId,
        selectedSubcategoryId,
        accessToken ?? null,
      );
      if (res?.success === false) {
        const parsed = parseApiResponseError(
          res,
          t('post.unableLoadAttributes'),
        );
        setAttributesError(parsed.message);
        setAttributes([]);
        return;
      }
      const list = Array.isArray(res?.data) ? res.data : [];
      setAttributes(list);
      setAttributeValues(prev => initializeAttributeValues(list, prev));
    } catch (err) {
      setAttributesError(
        getApiErrorMessage(err, t('post.unableLoadAttributes')),
      );
      setAttributes([]);
    } finally {
      setAttributesLoading(false);
    }
  }, [accessToken, selectedCategoryId, selectedSubcategoryId, t]);

  const shouldFetchAttributes = step === 'photos' || step === 'details';

  useEffect(() => {
    if (shouldFetchAttributes && selectedCategoryId) {
      loadCategoryAttributes();
    }
  }, [loadCategoryAttributes, selectedCategoryId, shouldFetchAttributes, activeLang]);

  const hasProgress = useMemo(() => {
    return (
      step !== 'category' ||
      Boolean(selectedCategoryId) ||
      photos.length > 0 ||
      Boolean(video) ||
      title.trim().length > 0 ||
      price.trim().length > 0 ||
      description.trim().length > 0
    );
  }, [
    description,
    photos.length,
    price,
    selectedCategoryId,
    step,
    title,
    video,
  ]);

  const handleRequestClose = useCallback(() => {
    if (step === 'success') {
      onClose?.();
      return;
    }
    if (hasProgress) {
      setLeaveModalVisible(true);
    } else {
      onClose?.();
    }
  }, [hasProgress, onClose, step]);

  const handleGoBackStep = useCallback(() => {
    if (step === 'subcategory') {
      setStep('category');
      return true;
    }
    if (step === 'photos') {
      if (selectedCategory && selectedCategory.subcategories.length > 0) {
        setStep('subcategory');
      } else {
        setStep('category');
      }
      return true;
    }
    if (step === 'details') {
      setStep('photos');
      return true;
    }
    if (step === 'preview') {
      setStep('details');
      return true;
    }
    return false;
  }, [selectedCategory, step]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (leaveModalVisible) {
        setLeaveModalVisible(false);
        return true;
      }
      if (mediaSheetMode) {
        setMediaSheetMode(null);
        return true;
      }
      if (locationSheetVisible) {
        setLocationSheetVisible(false);
        return true;
      }
      if (step === 'success') {
        onClose?.();
        return true;
      }
      if (handleGoBackStep()) {
        return true;
      }
      handleRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [
    handleGoBackStep,
    handleRequestClose,
    leaveModalVisible,
    locationSheetVisible,
    mediaSheetMode,
    onClose,
    step,
  ]);

  const resetForAnotherPost = () => {
    setStep('category');
    setSelectedCategoryId(null);
    setSelectedSubcategoryId(null);
    setPhotos([]);
    setVideo(null);
    setMediaError(null);
    setTitle('');
    setCondition('used');
    setPrice('');
    setDescription('');
    setAttributes([]);
    setAttributeValues({});
    setAttributesError(null);
    setDetailsError(null);
  };

  const handleSelectCategory = cat => {
    if (cat.id !== selectedCategoryId) {
      setSelectedCategoryId(cat.id);
      setSelectedSubcategoryId(null);
      setAttributes([]);
      setAttributeValues({});
      setDetailsError(null);
    }
    if (cat.subcategories.length > 0) {
      setStep('subcategory');
    } else {
      setStep('photos');
    }
  };

  const handleSelectSubcategory = sub => {
    if (sub.id !== selectedSubcategoryId) {
      setSelectedSubcategoryId(sub.id);
      setAttributes([]);
      setAttributeValues({});
      setDetailsError(null);
    }
    setStep('photos');
  };

  const handlePickMedia = async (kind, source) => {
    setMediaSheetMode(null);
    setMediaError(null);
    const remainingPhotos = Math.max(0, MAX_PHOTOS - photos.length);
    if (kind === 'photo' && remainingPhotos === 0) {
      return;
    }

    const options =
      kind === 'video'
        ? {
            mediaType: 'video',
            selectionLimit: 1,
            videoQuality: 'high',
          }
        : {
            mediaType: 'photo',
            quality: 0.85,
            maxWidth: 1600,
            maxHeight: 1600,
            selectionLimit: source === 'camera' ? 1 : remainingPhotos,
          };

    try {
      const result =
        source === 'camera'
          ? await launchCamera(options)
          : await launchImageLibrary(options);

      if (result.didCancel) {
        return;
      }
      if (result.errorCode) {
        setMediaError(
          result.errorMessage ||
            (result.errorCode === 'permission'
              ? t('post.mediaPermissionDenied')
              : t('post.unableSelectMedia')),
        );
        return;
      }
      const assets = Array.isArray(result.assets)
        ? result.assets.filter(a => a?.uri)
        : [];
      if (assets.length === 0) {
        return;
      }

      if (kind === 'video') {
        const picked = assets[0];
        setVideo({
          uri: picked.uri,
          fileName: picked.fileName || 'listing-video.mp4',
          type: picked.type || 'video/mp4',
        });
      } else {
        const addedItems = assets.map((asset, i) => ({
          id: `${Date.now()}-${photos.length + i}-${asset.uri}`,
          uri: asset.uri,
          uploadedUrl: null,
          fileName: asset.fileName || `photo-${photos.length + i + 1}.jpg`,
          type: asset.type || 'image/jpeg',
        }));
        const addedIds = new Set(addedItems.map(item => item.id));
        setPhotos(prev => [...prev, ...addedItems].slice(0, MAX_PHOTOS));

        if (accessToken && addedItems.length > 0) {
          setImagesUploading(true);
          try {
            const uploaded = await uploadListingImages(addedItems, accessToken);
            if (uploaded?.urls?.length > 0) {
              setPhotos(prev => {
                let urlIdx = 0;
                return prev.map(item => {
                  if (addedIds.has(item.id) && urlIdx < uploaded.urls.length) {
                    const url = uploaded.urls[urlIdx];
                    urlIdx += 1;
                    return { ...item, uploadedUrl: url };
                  }
                  return item;
                });
              });
            }
          } catch {
            // Retain local URI; publish step will retry upload if needed.
          } finally {
            setImagesUploading(false);
          }
        }
      }
    } catch {
      setMediaError(t('post.unableSelectMedia'));
    }
  };

  const handleRemovePhoto = indexToRemove => {
    setPhotos(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleMakeCover = indexToPromote => {
    if (indexToPromote <= 0 || indexToPromote >= photos.length) {
      return;
    }
    setPhotos(prev => {
      const next = [...prev];
      const [chosen] = next.splice(indexToPromote, 1);
      next.unshift(chosen);
      return next;
    });
  };

  const handleDragEnd = (fromIdx, rawTargetIdx) => {
    setDraggingPhotoIndex(null);
    if (
      fromIdx === rawTargetIdx ||
      fromIdx < 0 ||
      fromIdx >= photos.length
    ) {
      return;
    }
    const clampedTarget = Math.max(0, Math.min(photos.length - 1, rawTargetIdx));
    if (clampedTarget === fromIdx) {
      return;
    }
    setPhotos(prev => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(clampedTarget, 0, moved);
      return next;
    });
  };

  const handleAttributeChange = (fieldName, valueOrUpdater) => {
    setDetailsError(null);
    setAttributeValues(prev => ({
      ...prev,
      [fieldName]:
        typeof valueOrUpdater === 'function'
          ? valueOrUpdater(prev[fieldName])
          : valueOrUpdater,
    }));
  };

  const locationDisplayName = useMemo(() => {
    if (!listingLocation) {
      return '';
    }
    return (
      getLocalizedLocationName(listingLocation, activeLang) ||
      getLocalizedPlaceLabel(listingLocation.name, activeLang) ||
      listingLocation.name ||
      ''
    );
  }, [activeLang, listingLocation]);

  const handleContinueToPreview = () => {
    setDetailsError(null);
    if (!title.trim()) {
      setDetailsError(t('post.enterTitleError'));
      return;
    }
    const parsedPrice = Number(price.trim());
    if (!price.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setDetailsError(t('post.enterValidPriceError'));
      return;
    }
    if (!locationDisplayName.trim()) {
      setDetailsError(t('post.selectLocationError'));
      return;
    }
    const attrValidation = validateDynamicAttributes(
      attributes,
      attributeValues,
      t,
      activeLang,
    );
    if (!attrValidation.valid) {
      setDetailsError(attrValidation.message);
      return;
    }
    setStep('preview');
  };

  const handlePublishListing = async () => {
    if (publishing) {
      return;
    }
    setPublishError(null);
    setPublishing(true);
    try {
      let resolvedImages = photos.map(p => p.uploadedUrl).filter(Boolean);
      const pendingPhotos = photos.filter(p => !p.uploadedUrl);
      if (pendingPhotos.length > 0 && accessToken) {
        try {
          const uploaded = await uploadListingImages(pendingPhotos, accessToken);
          if (uploaded?.urls?.length > 0) {
            let idx = 0;
            resolvedImages = photos.map(p => {
              if (p.uploadedUrl) {
                return p.uploadedUrl;
              }
              const nextUrl = uploaded.urls[idx] || p.uri;
              idx += 1;
              return nextUrl;
            });
          } else {
            resolvedImages = photos.map(p => p.uploadedUrl || p.uri);
          }
        } catch {
          resolvedImages = photos.map(p => p.uploadedUrl || p.uri);
        }
      } else if (resolvedImages.length !== photos.length) {
        resolvedImages = photos.map(p => p.uploadedUrl || p.uri);
      }

      if (video?.uri) {
        let resolvedVideoUrl = video.uploadedUrl || null;
        if (!resolvedVideoUrl && accessToken) {
          try {
            const uploadedVideo = await uploadListingImages([video], accessToken);
            resolvedVideoUrl = uploadedVideo?.urls?.[0] || null;
          } catch {
            resolvedVideoUrl = null;
          }
        }
        const finalVideoEntry = resolvedVideoUrl || (!accessToken ? video.uri : null);
        if (finalVideoEntry && !resolvedImages.includes(finalVideoEntry)) {
          resolvedImages = [...resolvedImages, finalVideoEntry];
        }
      }

      const areaName =
        listingLocation?.name ||
        profile?.area_name ||
        'Downtown';
      const cityName =
        listingLocation?.city ||
        profile?.city ||
        'Dubai';
      const emirateName =
        listingLocation?.emirate ||
        profile?.emirate ||
        cityName;
      const addressStr =
        profile?.address_line1 ||
        locationDisplayName ||
        areaName;

      const apiPayload = {
        category_id: Number(selectedCategoryId) || selectedCategoryId,
        subcategory_id: selectedSubcategoryId
          ? Number(selectedSubcategoryId) || selectedSubcategoryId
          : null,
        title: title.trim(),
        description: description.trim(),
        price: Number(price.trim()),
        currency: 'AED',
        item_condition: condition,
        location: locationDisplayName || areaName,
        country: 'United Arab Emirates',
        emirate: emirateName,
        city: cityName,
        area_name: areaName,
        address: addressStr,
        lat: Number(listingLocation?.lat ?? profile?.lat ?? 25.1972),
        lng: Number(listingLocation?.lng ?? profile?.lng ?? 55.2744),
        attributes: buildAttributesPayload(attributes, attributeValues),
        images: resolvedImages,
      };

      let apiRes = null;
      if (editingListing?.rawId || editingListing?.id) {
        const targetId = editingListing.rawId ?? editingListing.id;
        apiRes = await updateListing(targetId, apiPayload, accessToken ?? null);
      } else {
        apiRes = await createListing(apiPayload, accessToken ?? null);
      }

      if (apiRes?.success === false) {
        const parsed = parseApiResponseError(
          apiRes,
          t('profile.unableSaveProfile'),
        );
        setPublishError(parsed.message);
        return;
      }

      const createdRecord = apiRes?.data?.listing ?? apiRes?.data ?? null;
      onSubmitListing?.({
        ...apiPayload,
        id: createdRecord?.id ?? editingListing?.id ?? `own-${Date.now()}`,
        condition,
        location: listingLocation
          ? {
              name: listingLocation.name,
              city: listingLocation.city,
              emirate: listingLocation.emirate,
              lat: listingLocation.lat,
              lng: listingLocation.lng,
            }
          : null,
        photos,
        video,
      });
      setStep('success');
    } catch (err) {
      setPublishError(
        getApiErrorMessage(err, t('profile.unableSaveProfile')),
      );
    } finally {
      setPublishing(false);
    }
  };

  const stepNumber =
    step === 'category'
      ? 1
      : step === 'subcategory'
      ? 2
      : step === 'photos'
      ? 3
      : 4;

  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.1)';
  const cardBg =
    mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(12,13,13,0.04)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.12)';
  const closeCircleBg =
    mode === 'dark' ? 'rgba(255,255,255,0.09)' : 'rgba(12,13,13,0.06)';
  const inactiveSegmentBg =
    mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(12,13,13,0.14)';
  const activeSegmentBg = colors.link;
  const outlineBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(12,13,13,0.35)';
  const disabledBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.18)' : 'rgba(12,13,13,0.14)';
  const disabledBtnText =
    mode === 'dark' ? 'rgba(255,255,255,0.45)' : 'rgba(12,13,13,0.4)';
  const tipBg =
    mode === 'dark' ? 'rgba(234,194,113,0.05)' : 'rgba(234,194,113,0.12)';
  const tipBorder =
    mode === 'dark' ? 'rgba(234,194,113,0.22)' : 'rgba(234,194,113,0.45)';
  const dashedBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.26)' : 'rgba(12,13,13,0.24)';
  const selectedGold = mode === 'dark' ? palette.goldLight : palette.gold;
  const modalBg = mode === 'dark' ? '#161414' : colors.background;
  const glowBg =
    mode === 'dark' ? 'rgba(70,5,13,0.75)' : 'rgba(234,194,113,0.28)';
  const glowStroke = mode === 'dark' ? palette.goldLight : palette.brand;
  const rtlFlipStyle = isRtl ? { transform: [{ scaleX: -1 }] } : null;

  const photoGap = 8;
  const photoTileWidth = Math.floor((windowWidth - 32 - photoGap * 3) / 4);
  const photoTileHeight = Math.round(photoTileWidth * 1.32);
  const previewCardWidth = Math.max(260, windowWidth - 32);

  const previewListingItem = useMemo(() => {
    const mediaItems = photos.map((p, idx) => ({
      id: p.id || `preview-img-${idx}`,
      type: 'image',
      uri: p.uri,
      source: { uri: p.uri },
      fallback: { uri: p.uri },
    }));
    if (video?.uri) {
      mediaItems.push({
        id: `preview-vid-${video.uri}`,
        type: 'video',
        uri: video.uri,
        source: { uri: video.uri },
        fallback: { uri: photos[0]?.uri || video.uri },
      });
    }
    return {
      id: 'post-preview',
      hasFullMedia: true,
      mediaItems,
      image: photos[0]?.uri ? { uri: photos[0].uri } : null,
    };
  }, [photos, video]);

  const handlePreviewMediaChange = useCallback(nextState => {
    setPreviewMediaProgress(prev => {
      if (
        prev.index === nextState.index &&
        prev.total === nextState.total
      ) {
        return prev;
      }
      return nextState;
    });
  }, []);

  const populatedAttributeRows = useMemo(() => {
    if (!Array.isArray(attributes)) {
      return [];
    }
    return attributes
      .map(attr => {
        const displayVal = formatAttributeSummaryValue(
          attr,
          attributeValues?.[attr.field_name],
          t,
          activeLang,
        );
        if (!displayVal) {
          return null;
        }
        return {
          key: String(attr.id ?? attr.field_name),
          label: getAttributeLabel(attr, activeLang),
          value: displayVal,
        };
      })
      .filter(Boolean);
  }, [activeLang, attributeValues, attributes, t]);

  if (step === 'success') {
    return (
      <View
        style={[
          styles.container,
          getDirectionStyle(isRtl),
          { backgroundColor: colors.background },
        ]}
      >
        <AuthWaves mode={mode} />
        <View
          style={[
            styles.successWrap,
            {
              paddingTop: insets.top + 24,
              paddingBottom: Math.max(24, insets.bottom + 14),
            },
          ]}
        >
          <View style={styles.successCenter}>
            <SuccessCheckBadgeIcon
              strokeColor={glowStroke}
              fillColor={glowBg}
              size={66}
            />
            <Text style={[styles.successTitle, { color: colors.text }]}>
              {t('post.liveTitle')}
            </Text>
            <Text style={[styles.successSubtitle, { color: subtleColor }]}>
              {t('post.liveSubtitle')}
            </Text>
          </View>

          <View style={styles.footerButtons}>
            <Pressable
              onPress={resetForAnotherPost}
              accessibilityRole="button"
              accessibilityLabel={t('post.addAnotherPost')}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.primaryBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[styles.primaryBtnText, { color: colors.primaryText }]}
              >
                {t('post.addAnotherPost')}
              </Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t('post.backToHome')}
              style={({ pressed }) => [
                styles.outlineBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {t('post.backToHome')}
              </Text>
            </Pressable>
          </View>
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

      <View style={[styles.headerWrap, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerTopRow}>
          <Pressable
            onPress={handleRequestClose}
            accessibilityRole="button"
            accessibilityLabel={t('post.closePostA11y')}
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
          <Text style={[styles.headerTitle, { color: colors.text }]}>
            {t('post.newPost')}
          </Text>
        </View>

        <View style={styles.progressRow}>
          {[1, 2, 3, 4].map(seg => (
            <View
              key={seg}
              style={[
                styles.progressSegment,
                {
                  backgroundColor:
                    seg <= stepNumber ? activeSegmentBg : inactiveSegmentBg,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.stepLabel, { color: colors.text }]}>
          {t('post.stepOf', { step: stepNumber, total: 4 })}
        </Text>
      </View>

      {step === 'category' && (
        <View style={styles.flex}>
          <View style={styles.stepTitleBlock}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>
              {t('post.step1Title')}
            </Text>
            <Text style={[styles.stepSubtitle, { color: subtleColor }]}>
              {t('post.step1Subtitle')}
            </Text>
          </View>

          {categoriesLoading ? (
            <View style={styles.centerState}>
              <ActivityIndicator size="large" color={colors.link} />
              <Text style={[styles.stateText, { color: subtleColor }]}>
                {t('categories.loading')}
              </Text>
            </View>
          ) : categoriesError && categories.length === 0 ? (
            <View style={styles.centerState}>
              <Text style={[styles.errorTitle, { color: colors.text }]}>
                {t('categories.unableToLoadTitle')}
              </Text>
              <Text style={[styles.stateText, { color: subtleColor }]}>
                {categoriesError}
              </Text>
              <Pressable
                onPress={() => loadCategories(false)}
                accessibilityRole="button"
                accessibilityLabel={t('common.tryAgain')}
                style={[
                  styles.retryBtn,
                  { backgroundColor: colors.primaryBg },
                ]}
              >
                <Text
                  style={[styles.primaryBtnText, { color: colors.primaryText }]}
                >
                  {t('common.tryAgain')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={categories}
              keyExtractor={item => item.id}
              refreshing={categoriesRefreshing}
              onRefresh={() => loadCategories(true)}
              showsVerticalScrollIndicator={false}
              accessibilityLabel="Post categories list"
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: Math.max(24, insets.bottom + 14) },
              ]}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleSelectCategory(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Select category ${item.name}`}
                  style={({ pressed }) => [
                    styles.catRow,
                    {
                      borderBottomColor: dividerColor,
                      opacity: pressed ? 0.72 : 1,
                    },
                  ]}
                >
                  <View style={[styles.catThumbWrap, { borderColor: cardBorder }]}>
                    <SmartImage
                      source={item.image}
                      fallbackSource={item.fallbackImage}
                      resizeMode="cover"
                      style={styles.catThumb}
                      accessibilityLabel={item.name}
                    />
                  </View>

                  <Text
                    style={[styles.catName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>

                  <Text style={[styles.catSubCount, { color: subtleColor }]}>
                    {t('post.subcategoriesCount', {
                      count: item.subcategoriesCount,
                    })}
                  </Text>

                  <View style={rtlFlipStyle}>
                    <ChevronRightIcon color={subtleColor} size={16} />
                  </View>
                </Pressable>
              )}
            />
          )}
        </View>
      )}

      {step === 'subcategory' && selectedCategory && (
        <View style={styles.flex}>
          <View style={styles.stepTitleBlock}>
            <Text style={[styles.stepTitle, { color: colors.text }]}>
              {t('post.step2Title')}
            </Text>
            <Text style={[styles.stepSubtitle, { color: subtleColor }]}>
              {t('post.step2Subtitle')}
            </Text>
          </View>

          <FlatList
            data={selectedCategory.subcategories}
            keyExtractor={item => item.id}
            showsVerticalScrollIndicator={false}
            accessibilityLabel="Post subcategories list"
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectSubcategory(item)}
                accessibilityRole="button"
                accessibilityLabel={`Select subcategory ${item.name}`}
                style={({ pressed }) => [
                  styles.catRow,
                  {
                    borderBottomColor: dividerColor,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <View style={[styles.catThumbWrap, { borderColor: cardBorder }]}>
                  <SmartImage
                    source={item.image}
                    fallbackSource={item.fallbackImage}
                    resizeMode="cover"
                    style={styles.catThumb}
                    accessibilityLabel={item.name}
                  />
                </View>

                <Text
                  style={[styles.catName, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>

                <View style={rtlFlipStyle}>
                  <ChevronRightIcon color={subtleColor} size={16} />
                </View>
              </Pressable>
            )}
          />

          <View
            style={[
              styles.bottomActionBar,
              { paddingBottom: Math.max(20, insets.bottom + 12) },
            ]}
          >
            <Pressable
              onPress={handleGoBackStep}
              accessibilityRole="button"
              accessibilityLabel={t('post.back')}
              style={({ pressed }) => [
                styles.outlineBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {t('post.back')}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {step === 'photos' && (
        <View style={styles.flex}>
          <ScrollView
            style={styles.flex}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <View style={styles.stepTitleBlockInline}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t('post.step3Title')}
              </Text>
              <Text style={[styles.stepSubtitle, { color: subtleColor }]}>
                {photos.length === 0 && !video
                  ? t('post.step3EmptySubtitle')
                  : t('post.step3ReorderSubtitle')}
              </Text>
            </View>

            {!!mediaError && (
              <View style={styles.inlineErrorBanner}>
                <Text style={styles.inlineErrorText}>{mediaError}</Text>
              </View>
            )}

            {photos.length === 0 && !video ? (
              <View style={styles.emptyUploadSection}>
                <View
                  style={[
                    styles.uploadDashedCard,
                    { borderColor: dashedBorder },
                  ]}
                >
                  <View
                    style={[
                      styles.uploadIconCircle,
                      { backgroundColor: glowBg },
                    ]}
                  >
                    <PhotoGalleryIcon
                      color={glowStroke}
                      accentColor={palette.gold}
                      size={32}
                    />
                  </View>
                  <Text
                    style={[styles.uploadCardTitle, { color: colors.text }]}
                  >
                    {t('post.addFirstPhotoTitle')}
                  </Text>
                  <Text
                    style={[styles.uploadCardSub, { color: subtleColor }]}
                  >
                    {t('post.addFirstPhotoSubtitle')}
                  </Text>
                  <Pressable
                    onPress={() => setMediaSheetMode('photo')}
                    accessibilityRole="button"
                    accessibilityLabel={t('post.upload')}
                    style={({ pressed }) => [
                      styles.uploadBtn,
                      {
                        backgroundColor: colors.primaryBg,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <PlusIcon color={colors.primaryText} size={18} />
                    <Text
                      style={[
                        styles.primaryBtnText,
                        { color: colors.primaryText },
                      ]}
                    >
                      {t('post.upload')}
                    </Text>
                  </Pressable>
                </View>

                <View
                  style={[
                    styles.safetyCard,
                    { backgroundColor: tipBg, borderColor: tipBorder },
                  ]}
                >
                  <ShieldCheckIcon color={colors.link} size={18} />
                  <Text style={[styles.safetyText, { color: colors.link }]}>
                    {t('post.photosTip')}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={styles.populatedPhotosSection}>
                <View style={styles.countsRow}>
                  <Text style={[styles.countText, { color: subtleColor }]}>
                    {t('post.photosCount', { count: photos.length })}
                  </Text>
                  <Text style={[styles.countText, { color: subtleColor }]}>
                    {t('post.videoCount', { count: video ? 1 : 0 })}
                  </Text>
                </View>

                <View style={[styles.photosGrid, { gap: photoGap }]}>
                  {photos.map((photo, idx) => (
                    <DraggablePhotoTile
                      key={photo.id}
                      photo={photo}
                      index={idx}
                      tileWidth={photoTileWidth}
                      tileHeight={photoTileHeight}
                      gap={photoGap}
                      isDragging={draggingPhotoIndex === idx}
                      onDragStart={setDraggingPhotoIndex}
                      onDragEnd={handleDragEnd}
                      onRemove={handleRemovePhoto}
                      onMakeCover={handleMakeCover}
                      coverLabel={t('post.cover')}
                      removeA11y={t('post.removePhotoA11y', { index: idx + 1 })}
                      setCoverA11y={t('post.setAsCover')}
                    />
                  ))}

                  {video && (
                    <View
                      style={[
                        styles.photoTile,
                        styles.videoTile,
                        {
                          width: photoTileWidth,
                          height: photoTileHeight,
                          borderColor: cardBorder,
                        },
                      ]}
                    >
                      <VideoCameraIcon color={palette.goldLight} size={24} />
                      <Text style={styles.videoTileLabel} numberOfLines={1}>
                        {t('post.videoSelected')}
                      </Text>
                      <Pressable
                        onPress={() => setVideo(null)}
                        accessibilityRole="button"
                        accessibilityLabel={t('post.removeVideoA11y')}
                        hitSlop={6}
                        style={styles.removePhotoBtn}
                      >
                        <CloseIcon color={palette.white} size={11} />
                      </Pressable>
                    </View>
                  )}

                  {photos.length < MAX_PHOTOS && (
                    <Pressable
                      onPress={() => setMediaSheetMode('photo')}
                      accessibilityRole="button"
                      accessibilityLabel={t('post.add')}
                      style={({ pressed }) => [
                        styles.addMediaTile,
                        {
                          width: photoTileWidth,
                          height: photoTileHeight,
                          borderColor: dashedBorder,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <PlusIcon color={colors.text} size={20} />
                      <Text style={[styles.addTileText, { color: colors.text }]}>
                        {t('post.add')}
                      </Text>
                    </Pressable>
                  )}

                  {!video && (
                    <Pressable
                      onPress={() => setMediaSheetMode('video')}
                      accessibilityRole="button"
                      accessibilityLabel={t('post.addVideo')}
                      style={({ pressed }) => [
                        styles.addMediaTile,
                        {
                          width: photoTileWidth,
                          height: photoTileHeight,
                          borderColor: dashedBorder,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <VideoCameraIcon color={colors.text} size={20} />
                      <Text style={[styles.addTileText, { color: colors.text }]}>
                        {t('post.addVideo')}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}
          </ScrollView>

          <View
            style={[
              styles.bottomActionBar,
              { paddingBottom: Math.max(20, insets.bottom + 12) },
            ]}
          >
            <Pressable
              onPress={() => setStep('details')}
              disabled={photos.length === 0}
              accessibilityRole="button"
              accessibilityLabel={t('post.next')}
              accessibilityState={{ disabled: photos.length === 0 }}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor:
                    photos.length === 0 ? disabledBtnBg : colors.primaryBg,
                  opacity: pressed && photos.length > 0 ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.primaryBtnText,
                  {
                    color:
                      photos.length === 0
                        ? disabledBtnText
                        : colors.primaryText,
                  },
                ]}
              >
                {t('post.next')}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleGoBackStep}
              accessibilityRole="button"
              accessibilityLabel={t('post.back')}
              style={({ pressed }) => [
                styles.outlineBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {t('post.back')}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {step === 'details' && (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.flex}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollBody,
              styles.detailsScrollContent,
            ]}
          >
            <View style={styles.stepTitleBlockInline}>
              <Text style={[styles.stepTitle, { color: colors.text }]}>
                {t('post.step4Title')}
              </Text>
              <Text style={[styles.stepSubtitle, { color: subtleColor }]}>
                {t('post.step4Subtitle')}
              </Text>
            </View>

            {selectedCategory && (
              <View
                style={[
                  styles.selectedCatCard,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <View
                  style={[styles.selectedCatThumbWrap, { borderColor: cardBorder }]}
                >
                  <SmartImage
                    source={
                      selectedSubcategory?.image || selectedCategory.image
                    }
                    fallbackSource={
                      selectedSubcategory?.fallbackImage ||
                      selectedCategory.fallbackImage
                    }
                    resizeMode="cover"
                    style={styles.catThumb}
                    accessibilityLabel={selectedCategory.name}
                  />
                </View>
                <View style={styles.selectedCatInfo}>
                  <Text
                    style={[styles.selectedCatTitle, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {selectedCategory.name}
                  </Text>
                  {!!selectedSubcategory && (
                    <Text
                      style={[styles.selectedCatSub, { color: subtleColor }]}
                      numberOfLines={1}
                    >
                      {selectedSubcategory.name}
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => setStep('category')}
                  accessibilityRole="button"
                  accessibilityLabel={t('post.change')}
                  hitSlop={8}
                >
                  <Text style={[styles.changeLink, { color: colors.link }]}>
                    {t('post.change')}
                  </Text>
                </Pressable>
              </View>
            )}

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {t('post.titleLabel')}
                <Text style={styles.requiredMark}> *</Text>
              </Text>
              <View
                style={[
                  styles.inputBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  value={title}
                  onChangeText={val => {
                    setDetailsError(null);
                    setTitle(val);
                  }}
                  placeholder={t('post.titlePlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  accessibilityLabel={t('post.titleLabel')}
                  style={[styles.input, { color: colors.inputText }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {t('post.conditionLabel')}
                <Text style={styles.requiredMark}> *</Text>
              </Text>
              <View style={styles.conditionRow}>
                {[
                  { key: 'used', label: t('post.conditionUsed') },
                  { key: 'new', label: t('post.conditionNew') },
                ].map(item => {
                  const active = condition === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => setCondition(item.key)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={item.label}
                      style={[
                        styles.conditionPill,
                        active
                          ? {
                              backgroundColor: selectedGold,
                              borderColor: selectedGold,
                            }
                          : [
                              styles.pillTransparent,
                              {
                                borderColor: outlineBorder,
                              },
                            ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.conditionText,
                          { color: active ? palette.ink : colors.text },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.twoColRow}>
              <View style={styles.halfCol}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {t('post.priceLabel')}
                  <Text style={styles.requiredMark}> *</Text>
                </Text>
                <View
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                    },
                  ]}
                >
                  <Text style={[styles.currencyPrefix, { color: colors.inputText }]}>
                    {t('common.currency')}
                  </Text>
                  <TextInput
                    value={price}
                    onChangeText={val => {
                      setDetailsError(null);
                      const cleaned = val.replace(/[^0-9.]/g, '');
                      setPrice(cleaned);
                    }}
                    placeholder={t('post.pricePlaceholder')}
                    placeholderTextColor={colors.placeholder}
                    keyboardType="numeric"
                    accessibilityLabel={t('post.priceLabel')}
                    style={[styles.input, { color: colors.inputText }]}
                  />
                </View>
              </View>

              <View style={styles.halfCol}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {t('post.locationLabel')}
                  <Text style={styles.requiredMark}> *</Text>
                </Text>
                <Pressable
                  onPress={() => setLocationSheetVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('post.locationLabel')}
                  style={[
                    styles.inputBox,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.inputBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.locationFieldText,
                      {
                        color: locationDisplayName
                          ? colors.inputText
                          : colors.placeholder,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {locationDisplayName || t('post.locationPlaceholder')}
                  </Text>
                  <LocationPinIcon color={colors.placeholder} size={15} />
                </Pressable>
              </View>
            </View>

            {attributesLoading ? (
              <View style={styles.attrLoadingRow}>
                <ActivityIndicator size="small" color={colors.link} />
                <Text style={[styles.attrLoadingText, { color: subtleColor }]}>
                  {t('post.loadingAttributes')}
                </Text>
              </View>
            ) : attributesError ? (
              <View
                style={[
                  styles.attrErrorBox,
                  { backgroundColor: cardBg, borderColor: cardBorder },
                ]}
              >
                <Text style={[styles.attrErrorText, { color: colors.text }]}>
                  {attributesError}
                </Text>
                <Pressable
                  onPress={loadCategoryAttributes}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.tryAgain')}
                >
                  <Text style={[styles.changeLink, { color: colors.link }]}>
                    {t('common.tryAgain')}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <DynamicAttributeFields
                attributes={attributes}
                values={attributeValues}
                onChangeValue={handleAttributeChange}
                mode={mode}
                colors={colors}
              />
            )}

            <View style={styles.field}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {t('post.descriptionLabel')}
              </Text>
              <View
                style={[
                  styles.textAreaBox,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.inputBorder,
                  },
                ]}
              >
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder={t('post.descriptionPlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  multiline
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  textAlignVertical="top"
                  accessibilityLabel={t('post.descriptionLabel')}
                  style={[styles.textArea, { color: colors.inputText }]}
                />
                <Text style={[styles.charCounter, { color: colors.placeholder }]}>
                  {`${description.length}/${DESCRIPTION_MAX_LENGTH}`}
                </Text>
              </View>
            </View>

            {!!detailsError && (
              <View style={styles.inlineErrorBanner}>
                <Text style={styles.inlineErrorText}>{detailsError}</Text>
              </View>
            )}

            <View style={styles.detailsActionButtons}>
              <Pressable
                onPress={handleContinueToPreview}
                accessibilityRole="button"
                accessibilityLabel={t('post.next')}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.primaryBtnText, { color: colors.primaryText }]}
                >
                  {t('post.next')}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleGoBackStep}
                accessibilityRole="button"
                accessibilityLabel={t('post.back')}
                style={({ pressed }) => [
                  styles.outlineBtn,
                  {
                    borderColor: outlineBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                  {t('post.back')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {step === 'preview' && (
        <View style={styles.flex}>
          <ScrollView
            style={styles.flex}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            <View style={[styles.previewCard, { borderColor: cardBorder }]}>
              <View style={styles.previewMediaBox}>
                <ListingMediaCarousel
                  item={previewListingItem}
                  width={previewCardWidth}
                  height={360}
                  title={title.trim()}
                  dotsBottom={10}
                  imageResizeMode="contain"
                  videoResizeMode="contain"
                  onMediaStateChange={handlePreviewMediaChange}
                />

                <View pointerEvents="none" style={styles.previewBadge}>
                  <Text style={styles.previewBadgeText}>
                    {t('post.previewCounter', {
                      count: Math.max(
                        photos.length + (video ? 1 : 0),
                        previewMediaProgress.total,
                      ),
                    }).replace(
                      '1/',
                      `${previewMediaProgress.index + 1}/`,
                    )}
                  </Text>
                </View>
              </View>

              <View style={styles.previewBottomCopy}>
                <Text style={styles.previewTitle} numberOfLines={2}>
                  {title.trim()}
                </Text>
                <Text
                  style={[styles.previewPrice, { color: palette.goldLight }]}
                >
                  {`${t('common.currency')} ${formatPriceDisplay(price)}`}
                </Text>
              </View>
            </View>

            {!!description.trim() && (
              <Text style={[styles.previewDescription, { color: colors.text }]}>
                {description.trim()}
              </Text>
            )}

            <View style={styles.summaryList}>
              <View
                style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
              >
                <Text style={[styles.summaryKey, { color: subtleColor }]}>
                  {t('post.summaryCategory')}
                </Text>
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {selectedSubcategory
                    ? `${selectedCategory?.name} · ${selectedSubcategory.name}`
                    : selectedCategory?.name}
                </Text>
              </View>

              <View
                style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
              >
                <Text style={[styles.summaryKey, { color: subtleColor }]}>
                  {t('post.summaryMedia')}
                </Text>
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {video
                    ? `${t('post.photosSummary', {
                        count: photos.length,
                      })} - ${t('post.videoSummary', { count: 1 })}`
                    : t('post.photosSummary', { count: photos.length })}
                </Text>
              </View>

              <View
                style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
              >
                <Text style={[styles.summaryKey, { color: subtleColor }]}>
                  {t('post.summaryCondition')}
                </Text>
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {condition === 'new'
                    ? t('post.conditionNew')
                    : t('post.conditionUsed')}
                </Text>
              </View>

              <View
                style={[styles.summaryRow, { borderBottomColor: dividerColor }]}
              >
                <Text style={[styles.summaryKey, { color: subtleColor }]}>
                  {t('post.summaryLocation')}
                </Text>
                <Text style={[styles.summaryVal, { color: colors.text }]}>
                  {locationDisplayName}
                </Text>
              </View>

              {populatedAttributeRows.map(row => (
                <View
                  key={row.key}
                  style={[
                    styles.summaryRow,
                    { borderBottomColor: dividerColor },
                  ]}
                >
                  <Text style={[styles.summaryKey, { color: subtleColor }]}>
                    {row.label}
                  </Text>
                  <Text style={[styles.summaryVal, { color: colors.text }]}>
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>

            <View
              style={[
                styles.safetyCard,
                { backgroundColor: tipBg, borderColor: tipBorder },
              ]}
            >
              <ShieldCheckIcon color={colors.link} size={18} />
              <Text style={[styles.safetyText, { color: colors.link }]}>
                {t('post.safetyNotice')}
              </Text>
            </View>

            {!!publishError && (
              <View style={styles.inlineErrorBanner}>
                <Text style={styles.inlineErrorText}>{publishError}</Text>
              </View>
            )}
          </ScrollView>

          <View
            style={[
              styles.bottomActionBar,
              { paddingBottom: Math.max(20, insets.bottom + 12) },
            ]}
          >
            <Pressable
              onPress={handlePublishListing}
              disabled={publishing || imagesUploading}
              accessibilityRole="button"
              accessibilityLabel={t('post.postButton')}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.primaryBg,
                  opacity:
                    publishing || imagesUploading ? 0.65 : pressed ? 0.85 : 1,
                },
              ]}
            >
              {publishing ? (
                <ActivityIndicator color={colors.primaryText} />
              ) : (
                <Text
                  style={[styles.primaryBtnText, { color: colors.primaryText }]}
                >
                  {t('post.postButton')}
                </Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleGoBackStep}
              accessibilityRole="button"
              accessibilityLabel={t('post.back')}
              style={({ pressed }) => [
                styles.outlineBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {t('post.back')}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      <LocationBottomSheet
        visible={locationSheetVisible}
        initialStep="select"
        currentLocation={listingLocation || selectedLocation}
        recentLocations={recentLocations}
        mode={mode}
        colors={colors}
        onConfirmLocation={loc => {
          setDetailsError(null);
          setListingLocation(loc);
          setLocationSheetVisible(false);
        }}
        onDismiss={() => setLocationSheetVisible(false)}
      />

      <Modal
        visible={!!mediaSheetMode}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setMediaSheetMode(null)}
      >
        <View style={[styles.sheetBackdrop, getDirectionStyle(isRtl)]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMediaSheetMode(null)}
            accessibilityLabel={t('common.cancel')}
          />
          <View
            style={[
              styles.mediaSheetCard,
              {
                backgroundColor: modalBg,
                borderColor: cardBorder,
                paddingBottom: Math.max(22, insets.bottom + 12),
              },
            ]}
          >
            <Text style={[styles.mediaSheetTitle, { color: colors.text }]}>
              {mediaSheetMode === 'video'
                ? t('post.chooseVideoSource')
                : t('post.choosePhotoSource')}
            </Text>

            <Pressable
              onPress={() =>
                handlePickMedia(
                  mediaSheetMode === 'video' ? 'video' : 'photo',
                  'gallery',
                )
              }
              accessibilityRole="button"
              accessibilityLabel={t('post.chooseFromGallery')}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.primaryBg,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[styles.primaryBtnText, { color: colors.primaryText }]}
              >
                {t('post.chooseFromGallery')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                handlePickMedia(
                  mediaSheetMode === 'video' ? 'video' : 'photo',
                  'camera',
                )
              }
              accessibilityRole="button"
              accessibilityLabel={
                mediaSheetMode === 'video'
                  ? t('post.recordVideo')
                  : t('post.takePhoto')
              }
              style={({ pressed }) => [
                styles.outlineBtn,
                {
                  borderColor: outlineBorder,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {mediaSheetMode === 'video'
                  ? t('post.recordVideo')
                  : t('post.takePhoto')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMediaSheetMode(null)}
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              style={styles.sheetCancelWrap}
            >
              <Text style={[styles.sheetCancelText, { color: subtleColor }]}>
                {t('common.cancel')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        visible={leaveModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLeaveModalVisible(false)}
      >
        <View style={[styles.leaveBackdrop, getDirectionStyle(isRtl)]}>
          <View
            style={[
              styles.leaveCard,
              { backgroundColor: modalBg, borderColor: cardBorder },
            ]}
          >
            <View style={styles.leaveIconStage}>
              <View style={[styles.leaveGlow, { backgroundColor: glowBg }]} />
              <EmptyBoxIcon
                strokeColor={glowStroke}
                badgeBgColor={modalBg}
                size={68}
              />
            </View>

            <Text style={[styles.leaveTitle, { color: colors.text }]}>
              {t('post.leaveTitle')}
            </Text>
            <Text style={[styles.leaveBody, { color: subtleColor }]}>
              {t('post.leaveBody')}
            </Text>

            <View style={styles.leaveActions}>
              <Pressable
                onPress={() => {
                  setLeaveModalVisible(false);
                  onClose?.();
                }}
                accessibilityRole="button"
                accessibilityLabel={t('post.yesLeave')}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  {
                    backgroundColor: colors.primaryBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.primaryBtnText, { color: colors.primaryText }]}
                >
                  {t('post.yesLeave')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setLeaveModalVisible(false)}
                accessibilityRole="button"
                accessibilityLabel={t('common.cancel')}
                style={({ pressed }) => [
                  styles.outlineBtn,
                  {
                    borderColor: outlineBorder,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}
              >
                <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                  {t('common.cancel')}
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
  headerWrap: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  closeCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: fonts.heading,
    fontSize: 23,
    lineHeight: 29,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressSegment: {
    flex: 1,
    height: 2.5,
    borderRadius: 2,
  },
  stepLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12.5,
    marginTop: -6,
  },
  stepTitleBlock: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    gap: 4,
  },
  stepTitleBlockInline: {
    gap: 4,
  },
  stepTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
  },
  stepSubtitle: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 20,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  errorTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    textAlign: 'center',
  },
  stateText: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 8,
    height: 46,
    paddingHorizontal: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 16,
  },
  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  catThumbWrap: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
  },
  catThumb: {
    width: '100%',
    height: '100%',
  },
  catName: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 15.5,
    lineHeight: 21,
  },
  catSubCount: {
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  scrollBody: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 16,
  },
  detailsScrollContent: {
    gap: 14,
    paddingBottom: 28,
  },
  emptyUploadSection: {
    gap: 16,
    marginTop: 4,
  },
  uploadDashedCard: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 20,
    paddingVertical: 30,
    alignItems: 'center',
    gap: 8,
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  uploadCardTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    textAlign: 'center',
  },
  uploadCardSub: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 8,
  },
  uploadBtn: {
    width: '100%',
    height: 46,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  safetyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  safetyText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  populatedPhotosSection: {
    gap: 12,
  },
  countsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  photosGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  photoTile: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
    justifyContent: 'space-between',
  },
  photoTileIdle: {
    zIndex: 1,
  },
  photoTileDragging: {
    zIndex: 20,
  },
  pillTransparent: {
    backgroundColor: 'transparent',
  },
  photoTileOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },
  removePhotoBtn: {
    alignSelf: 'flex-end',
    margin: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(12,12,12,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
  },
  gripBtn: {
    width: 22,
    height: 22,
    borderRadius: 6,
    backgroundColor: 'rgba(12,12,12,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverBadge: {
    backgroundColor: palette.goldLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  coverBadgeText: {
    fontFamily: fonts.heading,
    fontSize: 10.5,
    color: palette.ink,
  },
  videoTile: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  videoTileLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11.5,
    color: palette.white,
    paddingHorizontal: 4,
  },
  addMediaTile: {
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 4,
  },
  addTileText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    textAlign: 'center',
  },
  selectedCatCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectedCatThumbWrap: {
    width: 44,
    height: 44,
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
  },
  selectedCatInfo: {
    flex: 1,
    gap: 2,
  },
  selectedCatTitle: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  selectedCatSub: {
    fontFamily: fonts.body,
    fontSize: 13,
  },
  changeLink: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 20,
  },
  requiredMark: {
    color: '#E55353',
  },
  inputBox: {
    height: 46,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  currencyPrefix: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
  },
  locationFieldText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  conditionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  conditionPill: {
    minWidth: 82,
    height: 36,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCol: {
    flex: 1,
    gap: 6,
  },
  attrLoadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  attrLoadingText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  attrErrorBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  attrErrorText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13.5,
  },
  textAreaBox: {
    minHeight: 132,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  textArea: {
    minHeight: 90,
    padding: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  charCounter: {
    alignSelf: 'flex-end',
    fontFamily: fonts.body,
    fontSize: 12,
  },
  inlineErrorBanner: {
    backgroundColor: 'rgba(229,83,83,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(229,83,83,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inlineErrorText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    color: '#E55353',
  },
  detailsActionButtons: {
    gap: 10,
    marginTop: 4,
  },
  bottomActionBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 10,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  outlineBtn: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  outlineBtnText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  previewCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#1B1919',
  },
  previewMediaBox: {
    position: 'relative',
    height: 360,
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
  previewDescription: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
  },
  summaryList: {
    marginTop: 2,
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
  successWrap: {
    flex: 1,
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  successCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 10,
  },
  successTitle: {
    fontFamily: fonts.heading,
    fontSize: 26,
    lineHeight: 32,
    textAlign: 'center',
    marginTop: 8,
  },
  successSubtitle: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 280,
  },
  footerButtons: {
    gap: 10,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  mediaSheetCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 10,
  },
  mediaSheetTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 6,
  },
  sheetCancelWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  sheetCancelText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  leaveBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.74)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  leaveCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: 'center',
  },
  leaveIconStage: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  leaveGlow: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    top: 10,
    left: 10,
  },
  leaveTitle: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
    marginBottom: 8,
  },
  leaveBody: {
    fontFamily: fonts.body,
    fontSize: 14.5,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 20,
    maxWidth: 260,
  },
  leaveActions: {
    alignSelf: 'stretch',
    gap: 10,
  },
});
