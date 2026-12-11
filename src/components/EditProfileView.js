import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  getLocalizedLocationName,
  getLocalizedPlaceLabel,
} from '../constants/locations';
import { getDirectionStyle, normalizeAppLanguage } from '../i18n';
import {
  getProfile,
  resolveAvatarUri,
  updateProfile,
  uploadAvatar,
} from '../services/api/ProfileApi';
import {
  getApiErrorMessage,
  parseApiResponseError,
} from '../services/api/errorUtils';
import { useAppDispatch } from '../store';
import { setSelectedLocation, setUserProfile } from '../store/authSlice';
import { fonts, palette } from '../theme';
import { validateDisplayName } from '../utils/validation';
import { AuthWaves } from './AuthLayout';
import LocationBottomSheet from './LocationBottomSheet';
import {
  AvatarPlaceholderIcon,
  BackChevronIcon,
  CameraBadgeIcon,
} from './ProfileIcons';

export default function EditProfileView({
  mode,
  colors,
  accessToken,
  user,
  profile,
  selectedLocation,
  recentLocations = [],
  onBack,
  onSaved,
}) {
  const { t, i18n } = useTranslation();
  const activeLang = normalizeAppLanguage(i18n.language);
  const isRtl = activeLang === 'ar';
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();

  const [displayName, setDisplayName] = useState(
    profile?.display_name ?? user?.name ?? '',
  );
  const [uploadedAvatarUrl, setUploadedAvatarUrl] = useState(
    profile?.avatar_url ?? user?.avatar_url ?? '',
  );
  const [localAvatarUri, setLocalAvatarUri] = useState(null);
  const [locationObj, setLocationObj] = useState(() => {
    if (selectedLocation) {
      return selectedLocation;
    }
    if (profile?.area_name || profile?.city) {
      return {
        id: 'profile-loc',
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

  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const hasEditedNameRef = useRef(false);
  const hasEditedAvatarRef = useRef(false);
  const hasEditedLocationRef = useRef(false);

  useEffect(() => {
    if (!accessToken) {
      return undefined;
    }
    let active = true;
    getProfile(accessToken)
      .then(res => {
        if (!active || res?.success === false) {
          return;
        }
        const fetched =
          res?.data?.profile ?? res?.data?.user ?? res?.data ?? res ?? null;
        if (!fetched || typeof fetched !== 'object') {
          return;
        }
        if (!hasEditedNameRef.current) {
          const fetchedName = fetched.display_name ?? fetched.name ?? '';
          if (typeof fetchedName === 'string' && fetchedName.trim()) {
            setDisplayName(fetchedName);
          }
        }
        if (!hasEditedAvatarRef.current) {
          const fetchedAvatar = fetched.avatar_url ?? '';
          if (typeof fetchedAvatar === 'string') {
            setUploadedAvatarUrl(fetchedAvatar);
          }
        }
        if (
          !hasEditedLocationRef.current &&
          (fetched.area_name || fetched.city || fetched.emirate)
        ) {
          setLocationObj(prev =>
            prev || {
              id: 'profile-loc',
              name: fetched.area_name || fetched.city || fetched.emirate,
              city: fetched.city || fetched.emirate || 'Dubai',
              emirate: fetched.emirate || fetched.city || 'Dubai',
              country: fetched.country || 'UAE',
              lat: fetched.lat ?? 25.1972,
              lng: fetched.lng ?? 55.2744,
            },
          );
        }
        dispatch(setUserProfile(fetched));
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [accessToken, dispatch]);

  const previewAvatarUri = useMemo(() => {
    if (localAvatarUri) {
      return localAvatarUri;
    }
    return resolveAvatarUri(uploadedAvatarUrl);
  }, [localAvatarUri, uploadedAvatarUrl]);

  const locationDisplay = useMemo(() => {
    if (!locationObj) {
      return '';
    }
    return (
      getLocalizedLocationName(locationObj, activeLang) ||
      getLocalizedPlaceLabel(locationObj.name, activeLang) ||
      locationObj.name ||
      ''
    );
  }, [activeLang, locationObj]);

  const handleImagePick = async source => {
    setPhotoSheetOpen(false);
    if (saving || avatarUploading) {
      return;
    }
    setErrorMsg(null);
    const options = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      selectionLimit: 1,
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
        setErrorMsg(
          result.errorMessage ||
            (result.errorCode === 'permission'
              ? t('profile.photoPermissionDenied')
              : t('profile.unableSelectImage')),
        );
        return;
      }
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        return;
      }
      hasEditedAvatarRef.current = true;
      setLocalAvatarUri(asset.uri);
      if (accessToken) {
        setAvatarUploading(true);
        try {
          const uploaded = await uploadAvatar(
            {
              uri: asset.uri,
              fileName: asset.fileName,
              type: asset.type,
            },
            accessToken,
          );
          if (uploaded?.avatarUrl) {
            setUploadedAvatarUrl(uploaded.avatarUrl);
          }
        } catch (err) {
          setErrorMsg(getApiErrorMessage(err, t('profile.unableUploadPhoto')));
        } finally {
          setAvatarUploading(false);
        }
      }
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, t('profile.unableOpenPicker')));
    }
  };

  const handleSaveChanges = async () => {
    if (saving || avatarUploading) {
      return;
    }
    const nameError = validateDisplayName(displayName);
    if (nameError) {
      setErrorMsg(nameError);
      return;
    }
    setErrorMsg(null);
    setSaving(true);
    try {
      const trimmedName = displayName.trim();
      const resolvedAvatarUrl = uploadedAvatarUrl || '';
      const updatedProfile = {
        ...(profile || {}),
        display_name: trimmedName,
        name: trimmedName,
        avatar_url: resolvedAvatarUrl || profile?.avatar_url || null,
        ...(locationObj
          ? {
              emirate: locationObj.emirate || profile?.emirate || 'Dubai',
              city: locationObj.city || profile?.city || 'Dubai',
              area_name: locationObj.name || profile?.area_name || 'Downtown Dubai',
              lat: locationObj.lat ?? profile?.lat ?? 25.1972,
              lng: locationObj.lng ?? profile?.lng ?? 55.2744,
            }
          : {}),
      };

      if (accessToken) {
        const res = await updateProfile(
          {
            name: trimmedName,
            avatar_url: resolvedAvatarUrl,
          },
          accessToken,
        );
        if (res?.success === false) {
          const parsed = parseApiResponseError(
            res,
            t('profile.unableSaveProfile'),
          );
          setErrorMsg(parsed.message);
          return;
        }
        const serverProfile =
          res?.data?.profile ?? res?.data?.user ?? res?.data ?? null;
        if (serverProfile && typeof serverProfile === 'object') {
          dispatch(
            setUserProfile({
              ...updatedProfile,
              ...serverProfile,
              display_name:
                serverProfile.display_name ||
                serverProfile.name ||
                trimmedName,
              avatar_url:
                serverProfile.avatar_url !== undefined
                  ? serverProfile.avatar_url
                  : updatedProfile.avatar_url,
            }),
          );
        } else {
          dispatch(setUserProfile(updatedProfile));
        }
      } else {
        dispatch(setUserProfile(updatedProfile));
      }

      if (locationObj) {
        dispatch(setSelectedLocation(locationObj));
      }
      onSaved?.();
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err, t('profile.unableSaveProfile')));
    } finally {
      setSaving(false);
    }
  };

  const backBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  const outlineBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(12,13,13,0.35)';
  const ringColor = mode === 'dark' ? palette.goldLight : palette.gold;
  const modalBg = mode === 'dark' ? '#161414' : colors.background;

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
          {t('profileView.editProfileTitle')}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollBody}
        >
          <View style={styles.avatarSection}>
            <Pressable
              onPress={() => setPhotoSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('profile.changePhoto')}
              style={styles.avatarTouch}
            >
              <View style={[styles.avatarRing, { borderColor: ringColor }]}>
                {previewAvatarUri ? (
                  <Image
                    source={{ uri: previewAvatarUri }}
                    style={styles.avatarImg}
                    resizeMode="cover"
                  />
                ) : (
                  <AvatarPlaceholderIcon color={ringColor} size={46} />
                )}
                {avatarUploading && (
                  <View style={styles.avatarOverlay}>
                    <ActivityIndicator color={palette.white} />
                  </View>
                )}
              </View>
              <View style={[styles.cameraBadge, { backgroundColor: ringColor }]}>
                <CameraBadgeIcon color={palette.ink} size={15} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => setPhotoSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('profile.changePhoto')}
            >
              <Text style={[styles.changePhotoText, { color: ringColor }]}>
                {t('profile.changePhoto')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              {t('profile.displayName')}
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
                value={displayName}
                onChangeText={val => {
                  hasEditedNameRef.current = true;
                  setErrorMsg(null);
                  setDisplayName(val);
                }}
                placeholder={t('profile.displayNamePlaceholder')}
                placeholderTextColor={colors.placeholder}
                accessibilityLabel={t('profile.displayName')}
                style={[styles.input, { color: colors.inputText }]}
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.text }]}>
              {t('profileView.locationLabel')}
              <Text style={styles.requiredMark}> *</Text>
            </Text>
            <Pressable
              onPress={() => setLocationSheetOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={t('profileView.locationLabel')}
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
                  styles.locationText,
                  {
                    color: locationDisplay
                      ? colors.inputText
                      : colors.placeholder,
                  },
                ]}
                numberOfLines={1}
              >
                {locationDisplay || t('post.locationPlaceholder')}
              </Text>
            </Pressable>
          </View>

          <Text style={[styles.helperNote, { color: subtleColor }]}>
            {t('profileView.editProfileNote')}
          </Text>

          {!!errorMsg && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          )}
        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(20, insets.bottom + 12) },
          ]}
        >
          <Pressable
            onPress={handleSaveChanges}
            disabled={saving || avatarUploading}
            accessibilityRole="button"
            accessibilityLabel={t('profile.saveChanges')}
            style={({ pressed }) => [
              styles.saveBtn,
              {
                backgroundColor: colors.primaryBg,
                opacity: saving || avatarUploading ? 0.65 : pressed ? 0.85 : 1,
              },
            ]}
          >
            {saving ? (
              <ActivityIndicator color={colors.primaryText} />
            ) : (
              <Text style={[styles.saveBtnText, { color: colors.primaryText }]}>
                {t('profile.saveChanges')}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <LocationBottomSheet
        visible={locationSheetOpen}
        initialStep="select"
        currentLocation={locationObj}
        recentLocations={recentLocations}
        mode={mode}
        colors={colors}
        onConfirmLocation={loc => {
          setErrorMsg(null);
          setLocationObj(loc);
          setLocationSheetOpen(false);
        }}
        onDismiss={() => setLocationSheetOpen(false)}
      />

      <Modal
        visible={photoSheetOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setPhotoSheetOpen(false)}
      >
        <View style={[styles.sheetBackdrop, getDirectionStyle(isRtl)]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPhotoSheetOpen(false)}
            accessibilityLabel={t('common.cancel')}
          />
          <View
            style={[
              styles.sheetCard,
              {
                backgroundColor: modalBg,
                borderColor: cardBorder,
                paddingBottom: Math.max(22, insets.bottom + 12),
              },
            ]}
          >
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {t('profile.profilePhoto')}
            </Text>
            <Pressable
              onPress={() => handleImagePick('gallery')}
              accessibilityRole="button"
              accessibilityLabel={t('profile.chooseFromGallery')}
              style={[styles.saveBtn, { backgroundColor: colors.primaryBg }]}
            >
              <Text style={[styles.saveBtnText, { color: colors.primaryText }]}>
                {t('profile.chooseFromGallery')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => handleImagePick('camera')}
              accessibilityRole="button"
              accessibilityLabel={t('profile.takePhoto')}
              style={[styles.outlineBtn, { borderColor: outlineBorder }]}
            >
              <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                {t('profile.takePhoto')}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPhotoSheetOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('common.cancel')}
              style={styles.cancelWrap}
            >
              <Text style={[styles.cancelText, { color: subtleColor }]}>
                {t('common.cancel')}
              </Text>
            </Pressable>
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
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  avatarSection: {
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  avatarTouch: {
    position: 'relative',
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14.5,
  },
  field: {
    gap: 6,
  },
  label: {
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
    justifyContent: 'center',
  },
  input: {
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  locationText: {
    fontFamily: fonts.regular,
    fontSize: 14.5,
  },
  helperNote: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  errorBanner: {
    backgroundColor: 'rgba(229,83,83,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(229,83,83,0.45)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13.5,
    color: '#E55353',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  saveBtn: {
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  outlineBtn: {
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: {
    fontFamily: fonts.heading,
    fontSize: 16,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    gap: 10,
  },
  sheetTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 4,
  },
  cancelWrap: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  cancelText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
});
