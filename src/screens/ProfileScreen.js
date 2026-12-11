import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AuthWaves } from '../components/AuthLayout';
import { PrimaryButton } from '../components/AuthControls';
import DateOfBirthModal from '../components/DateOfBirthModal';
import EmiratePickerModal from '../components/EmiratePickerModal';
import LanguageToggle from '../components/LanguageToggle';
import { getLocalizedEmirateName } from '../constants/emirates';
import { getDirectionStyle } from '../i18n';
import {
  AvatarPlaceholderIcon,
  BackChevronIcon,
  CalendarIcon,
  CameraBadgeIcon,
  LocationPinIcon,
} from '../components/ProfileIcons';
import { useScreenError } from '../hooks/useScreenError';
import {
  createProfile,
  resolveAvatarUri,
  uploadAvatar,
} from '../services/api/ProfileApi';
import {
  getCurrentCoordinates,
  reverseGeocodeCoords,
} from '../services/location/geolocationService';
import { useAppDispatch, useAppSelector } from '../store';
import { setUserProfile } from '../store/authSlice';
import { authColors, fonts, palette } from '../theme';
import {
  validateCoordinates,
  validateDateOfBirth,
  validateDisplayName,
  validateRequiredText,
} from '../utils/validation';
function formatInitialDob(raw) {
  if (!raw) {
    return '';
  }
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  return match ? match[1] : '';
}
function RequiredLabel({ label, required = true, color }) {
  return (
    <Text style={[styles.label, { color }]}>
      {label}
      {required && <Text style={styles.requiredMark}> *</Text>}
    </Text>
  );
}
/** @param {{ onBack?: () => void, onComplete?: (profile?: any) => void }} props */
export default function ProfileScreen({ onBack, onComplete }) {
  const { t, i18n } = useTranslation();
  const mode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = authColors[mode];
  const isRtl = i18n.language === 'ar';
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const accessToken = useAppSelector(state => state.auth.accessToken);
  const user = useAppSelector(state => state.auth.user);
  const existingProfile = useAppSelector(state => state.auth.profile);
  const [displayName, setDisplayName] = useState(
    existingProfile?.display_name ?? user?.name ?? '',
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    formatInitialDob(existingProfile?.date_of_birth),
  );
  const [uploadedAvatarUrl, setUploadedAvatarUrl] = useState(
    existingProfile?.avatar_url ?? user?.avatar_url ?? '',
  );
  const [localAvatarUri, setLocalAvatarUri] = useState(null);
  const [emirate, setEmirate] = useState(existingProfile?.emirate ?? '');
  const [city, setCity] = useState(existingProfile?.city ?? '');
  const [areaName, setAreaName] = useState(existingProfile?.area_name ?? '');
  const [addressLine1, setAddressLine1] = useState(
    existingProfile?.address_line1 ?? '',
  );
  const [addressLine2, setAddressLine2] = useState(
    existingProfile?.address_line2 ?? '',
  );
  const [latText, setLatText] = useState(
    existingProfile?.lat != null ? String(existingProfile.lat) : '',
  );
  const [lngText, setLngText] = useState(
    existingProfile?.lng != null ? String(existingProfile.lng) : '',
  );
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoSheetOpen, setPhotoSheetOpen] = useState(false);
  const [dobModalOpen, setDobModalOpen] = useState(false);
  const [emirateModalOpen, setEmirateModalOpen] = useState(false);
  const { error, clearError, showError, showApiResponseError, showApiError } =
    useScreenError(t('profile.errorTitle'));
  const isBusy = saving || avatarUploading;
  const previewAvatarUri = useMemo(() => {
    if (localAvatarUri) {
      return localAvatarUri;
    }
    return resolveAvatarUri(uploadedAvatarUrl);
  }, [localAvatarUri, uploadedAvatarUrl]);
  const handleImagePick = async source => {
    setPhotoSheetOpen(false);
    if (isBusy) {
      return;
    }
    clearError();
    const commonOptions = {
      mediaType: 'photo',
      quality: 0.8,
      maxWidth: 1024,
      maxHeight: 1024,
      selectionLimit: 1,
    };
    try {
      const result =
        source === 'camera'
          ? await launchCamera(commonOptions)
          : await launchImageLibrary(commonOptions);
      if (result.didCancel) {
        return;
      }
      if (result.errorCode) {
        showError(
          result.errorMessage ||
            (result.errorCode === 'permission'
              ? t('profile.photoPermissionDenied')
              : t('profile.unableSelectImage')),
        );
        return;
      }
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        showError(t('profile.noImageSelected'));
        return;
      }
      const previousLocalUri = localAvatarUri;
      setLocalAvatarUri(asset.uri);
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
        setUploadedAvatarUrl(uploaded.avatarUrl);
      } catch (uploadErr) {
        setLocalAvatarUri(previousLocalUri);
        showApiError(uploadErr, t('profile.unableUploadPhoto'));
      } finally {
        setAvatarUploading(false);
      }
    } catch (pickerErr) {
      showApiError(pickerErr, t('profile.unableOpenPicker'));
    }
  };
  const handleUseCurrentLocation = async () => {
    if (locating || saving) {
      return;
    }
    clearError();
    setLocating(true);
    try {
      const coords = await getCurrentCoordinates();
      setLatText(String(coords.lat));
      setLngText(String(coords.lng));
      const geo = await reverseGeocodeCoords(coords.lat, coords.lng);
      if (geo) {
        if (geo.emirate && !emirate.trim()) {
          setEmirate(geo.emirate);
        }
        if (geo.city && !city.trim()) {
          setCity(geo.city);
        }
        if (geo.area_name && !areaName.trim()) {
          setAreaName(geo.area_name);
        }
        if (geo.address_line1 && !addressLine1.trim()) {
          setAddressLine1(geo.address_line1);
        }
      }
    } catch (locErr) {
      const message =
        locErr instanceof Error
          ? locErr.message
          : t('profile.unableFetchLocation');
      showError(message, { title: t('profile.locationErrorTitle') });
    } finally {
      setLocating(false);
    }
  };
  const handleSaveProfile = async () => {
    if (isBusy) {
      return;
    }
    const displayNameError = validateDisplayName(displayName);
    if (displayNameError) {
      showError(displayNameError);
      return;
    }
    const dobError = validateDateOfBirth(dateOfBirth);
    if (dobError) {
      showError(dobError);
      return;
    }
    const emirateError = validateRequiredText(
      emirate,
      t('validation.fields.emirate'),
    );
    if (emirateError) {
      showError(emirateError);
      return;
    }
    const cityError = validateRequiredText(city, t('validation.fields.city'));
    if (cityError) {
      showError(cityError);
      return;
    }
    const areaError = validateRequiredText(
      areaName,
      t('validation.fields.areaName'),
    );
    if (areaError) {
      showError(areaError);
      return;
    }
    const addressError = validateRequiredText(
      addressLine1,
      t('validation.fields.addressLine1'),
    );
    if (addressError) {
      showError(addressError);
      return;
    }
    const coordsError = validateCoordinates(latText, lngText);
    if (coordsError) {
      showError(coordsError);
      return;
    }
    clearError();
    setSaving(true);
    try {
      const payload = {
        display_name: displayName.trim(),
        date_of_birth: dateOfBirth.trim(),
        emirate: emirate.trim(),
        city: city.trim(),
        area_name: areaName.trim(),
        lat: Number(latText.trim()),
        lng: Number(lngText.trim()),
        address_line1: addressLine1.trim(),
      };
      if (uploadedAvatarUrl.trim()) {
        payload.avatar_url = uploadedAvatarUrl.trim();
      }
      if (addressLine2.trim()) {
        payload.address_line2 = addressLine2.trim();
      }
      const response = await createProfile(payload, accessToken);
      if (response?.success === false) {
        showApiResponseError(response, t('profile.unableSaveProfile'));
        return;
      }
      const savedProfile = response?.data ?? {
        id: user?.id ?? 0,
        email: user?.email,
        phone: user?.phone ?? null,
        status: user?.status ?? 'active',
        profile_completed_at: new Date().toISOString(),
        display_name: payload.display_name,
        date_of_birth: payload.date_of_birth,
        avatar_url: payload.avatar_url ?? null,
        emirate: payload.emirate,
        city: payload.city,
        area_name: payload.area_name,
        lat: payload.lat,
        lng: payload.lng,
        address_line1: payload.address_line1,
        address_line2: payload.address_line2 ?? null,
      };
      dispatch(setUserProfile(savedProfile));
      onComplete?.(savedProfile);
    } catch (err) {
      showApiError(err, t('profile.unableSaveProfile'));
    } finally {
      setSaving(false);
    }
  };
  const backButtonBg =
    mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(12,13,13,0.06)';
  const backButtonBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(12,13,13,0.12)';
  const subtleTextColor =
    mode === 'dark' ? 'rgba(255,255,255,0.68)' : 'rgba(80,80,80,0.85)';
  return (
    <View
      style={[
        styles.container,
        getDirectionStyle(isRtl),
        { backgroundColor: colors.background },
      ]}
    >
      <StatusBar
        barStyle={mode === 'dark' ? 'light-content' : 'dark-content'}
      />
      <AuthWaves mode={mode} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            {
              paddingTop: insets.top + 10,
              paddingBottom: Math.max(28, insets.bottom + 16),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={onBack}
              disabled={!onBack || isBusy}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={t('profile.goBack')}
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: backButtonBg,
                  borderColor: backButtonBorder,
                  opacity: !onBack ? 0.4 : pressed ? 0.75 : 1,
                },
              ]}
            >
              <BackChevronIcon color={colors.text} size={18} />
            </Pressable>

            <Text style={[styles.headerTitle, { color: colors.text }]}>
              {t('profile.title')}
            </Text>

            <LanguageToggle mode={mode} colors={colors} />
          </View>

          <View style={styles.avatarSection}>
            <Pressable
              onPress={() => setPhotoSheetOpen(true)}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel={t('profile.selectPhoto')}
              style={styles.avatarTouchable}
            >
              <View style={[styles.avatarRing, { borderColor: colors.link }]}>
                {previewAvatarUri ? (
                  <Image
                    source={{ uri: previewAvatarUri }}
                    style={styles.avatarImage}
                    accessibilityLabel={t('profile.photoPreview')}
                  />
                ) : (
                  <AvatarPlaceholderIcon color={colors.link} size={56} />
                )}

                {avatarUploading && (
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      styles.avatarLoadingOverlay,
                    ]}
                  >
                    <ActivityIndicator color={colors.link} />
                  </View>
                )}
              </View>

              <View
                style={[styles.cameraBadge, { backgroundColor: colors.link }]}
              >
                <CameraBadgeIcon color={palette.ink} size={16} />
              </View>
            </Pressable>

            <Pressable
              onPress={() => setPhotoSheetOpen(true)}
              disabled={isBusy}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('profile.changePhoto')}
            >
              <Text style={[styles.changePhotoText, { color: colors.link }]}>
                {avatarUploading
                  ? t('profile.uploadingPhoto')
                  : t('profile.changePhoto')}
              </Text>
            </Pressable>
          </View>

          <View style={styles.form}>
            <View style={styles.field}>
              <RequiredLabel
                label={t('profile.displayName')}
                color={colors.text}
              />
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
                  onChangeText={text => {
                    setDisplayName(text);
                    clearError();
                  }}
                  placeholder={t('profile.displayNamePlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="words"
                  editable={!isBusy}
                  accessibilityLabel={t('profile.displayName')}
                  style={[styles.input, { color: colors.inputText }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <RequiredLabel
                label={t('profile.dateOfBirth')}
                color={colors.text}
              />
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
                  value={dateOfBirth}
                  onChangeText={text => {
                    setDateOfBirth(text);
                    clearError();
                  }}
                  placeholder={t('profile.dobPlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  editable={!isBusy}
                  accessibilityLabel={t('profile.dateOfBirth')}
                  style={[styles.input, { color: colors.inputText }]}
                />
                <Pressable
                  onPress={() => setDobModalOpen(true)}
                  disabled={isBusy}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={t('profile.openDatePicker')}
                >
                  <CalendarIcon color={colors.placeholder} size={18} />
                </Pressable>
              </View>
            </View>

            <View style={styles.locationHeaderRow}>
              <RequiredLabel
                label={t('profile.location')}
                color={colors.text}
              />
              <Pressable
                onPress={handleUseCurrentLocation}
                disabled={locating || isBusy}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityLabel={t('profile.useCurrentLocation')}
                style={({ pressed }) => [
                  styles.locateBtn,
                  {
                    borderColor: colors.link,
                    opacity: locating || isBusy ? 0.7 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                {locating ? (
                  <ActivityIndicator size="small" color={colors.link} />
                ) : (
                  <LocationPinIcon color={colors.link} size={15} />
                )}
                <Text style={[styles.locateBtnText, { color: colors.link }]}>
                  {locating
                    ? t('profile.locating')
                    : t('profile.useCurrentLocation')}
                </Text>
              </Pressable>
            </View>

            <View style={styles.rowFields}>
              <View style={[styles.field, styles.halfField]}>
                <RequiredLabel
                  label={t('profile.emirate')}
                  color={colors.text}
                />
                <Pressable
                  onPress={() => {
                    if (!isBusy) {
                      setEmirateModalOpen(true);
                    }
                  }}
                  disabled={isBusy}
                  accessibilityRole="button"
                  accessibilityLabel={t('profile.emirate')}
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
                      styles.selectorText,
                      {
                        color: emirate ? colors.inputText : colors.placeholder,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {emirate
                      ? getLocalizedEmirateName(emirate, i18n.language)
                      : t('profile.emiratePlaceholder')}
                  </Text>
                  <Text style={[styles.chevron, { color: colors.placeholder }]}>
                    ▾
                  </Text>
                </Pressable>
              </View>

              <View style={[styles.field, styles.halfField]}>
                <RequiredLabel label={t('profile.city')} color={colors.text} />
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
                    value={city}
                    onChangeText={text => {
                      setCity(text);
                      clearError();
                    }}
                    placeholder={t('profile.cityPlaceholder')}
                    placeholderTextColor={colors.placeholder}
                    autoCapitalize="words"
                    editable={!isBusy}
                    accessibilityLabel={t('profile.city')}
                    style={[styles.input, { color: colors.inputText }]}
                  />
                </View>
              </View>
            </View>

            <View style={styles.field}>
              <RequiredLabel
                label={t('profile.areaName')}
                color={colors.text}
              />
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
                  value={areaName}
                  onChangeText={text => {
                    setAreaName(text);
                    clearError();
                  }}
                  placeholder={t('profile.areaNamePlaceholder')}
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="words"
                  editable={!isBusy}
                  accessibilityLabel={t('profile.areaName')}
                  style={[styles.input, { color: colors.inputText }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <RequiredLabel
                label={t('profile.addressLine1')}
                color={colors.text}
              />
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
                  value={addressLine1}
                  onChangeText={text => {
                    setAddressLine1(text);
                    clearError();
                  }}
                  placeholder={t('profile.addressLine1Placeholder')}
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="words"
                  editable={!isBusy}
                  accessibilityLabel={t('profile.addressLine1')}
                  style={[styles.input, { color: colors.inputText }]}
                />
              </View>
            </View>

            <View style={styles.field}>
              <RequiredLabel
                label={t('profile.addressLine2')}
                required={false}
                color={colors.text}
              />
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
                  value={addressLine2}
                  onChangeText={text => {
                    setAddressLine2(text);
                    clearError();
                  }}
                  placeholder={t('profile.addressLine2Placeholder')}
                  placeholderTextColor={colors.placeholder}
                  editable={!isBusy}
                  accessibilityLabel={t('profile.addressLine2')}
                  style={[styles.input, { color: colors.inputText }]}
                />
              </View>
            </View>

            <View style={styles.rowFields}>
              <View style={[styles.field, styles.halfField]}>
                <RequiredLabel
                  label={t('profile.latitude')}
                  color={colors.text}
                />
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
                    value={latText}
                    onChangeText={text => {
                      setLatText(text);
                      clearError();
                    }}
                    placeholder={t('profile.latitudePlaceholder')}
                    placeholderTextColor={colors.placeholder}
                    keyboardType="numeric"
                    editable={!isBusy}
                    accessibilityLabel={t('profile.latitude')}
                    style={[styles.input, { color: colors.inputText }]}
                  />
                </View>
              </View>

              <View style={[styles.field, styles.halfField]}>
                <RequiredLabel
                  label={t('profile.longitude')}
                  color={colors.text}
                />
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
                    value={lngText}
                    onChangeText={text => {
                      setLngText(text);
                      clearError();
                    }}
                    placeholder={t('profile.longitudePlaceholder')}
                    placeholderTextColor={colors.placeholder}
                    keyboardType="numeric"
                    editable={!isBusy}
                    accessibilityLabel={t('profile.longitude')}
                    style={[styles.input, { color: colors.inputText }]}
                  />
                </View>
              </View>
            </View>

            <Text style={[styles.helperNote, { color: subtleTextColor }]}>
              {t('profile.helperNote')}
            </Text>

            {!!error && <Text style={styles.error}>{error}</Text>}
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              label={t('profile.saveChanges')}
              colors={colors}
              loading={saving}
              disabled={isBusy}
              onPress={handleSaveProfile}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={photoSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoSheetOpen(false)}
      >
        <View style={[styles.modalBackdrop, getDirectionStyle(isRtl)]}>
          <Pressable
            style={styles.modalDismiss}
            onPress={() => setPhotoSheetOpen(false)}
          />
          <View
            style={[
              styles.photoSheet,
              {
                backgroundColor: colors.background,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {t('profile.profilePhoto')}
            </Text>

            <Pressable
              onPress={() => handleImagePick('library')}
              accessibilityRole="button"
              accessibilityLabel={t('profile.chooseFromGallery')}
              style={({ pressed }) => [
                styles.sheetOption,
                {
                  backgroundColor: colors.inputBg,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[styles.sheetOptionText, { color: colors.inputText }]}
              >
                {t('profile.chooseFromGallery')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleImagePick('camera')}
              accessibilityRole="button"
              accessibilityLabel={t('profile.takePhoto')}
              style={({ pressed }) => [
                styles.sheetOption,
                {
                  backgroundColor: colors.inputBg,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[styles.sheetOptionText, { color: colors.inputText }]}
              >
                {t('profile.takePhoto')}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPhotoSheetOpen(false)}
              accessibilityRole="button"
              accessibilityLabel={t('profile.cancelPhotoSelection')}
              style={styles.cancelOption}
            >
              <Text style={[styles.cancelText, { color: colors.link }]}>
                {t('common.cancel')}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <DateOfBirthModal
        visible={dobModalOpen}
        value={dateOfBirth}
        colors={colors}
        onSelect={selected => {
          setDateOfBirth(selected);
          clearError();
        }}
        onClose={() => setDobModalOpen(false)}
      />

      <EmiratePickerModal
        visible={emirateModalOpen}
        selectedEmirate={emirate}
        colors={colors}
        onSelect={option => {
          setEmirate(option.name);
          if (!city.trim()) {
            setCity(option.defaultCity);
          }
          clearError();
        }}
        onClose={() => setEmirateModalOpen(false)}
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
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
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
    fontSize: 22,
    lineHeight: 28,
  },
  headerSpacer: {
    width: 38,
  },
  avatarSection: {
    alignItems: 'center',
    marginVertical: 8,
    gap: 10,
  },
  avatarTouchable: {
    position: 'relative',
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarLoadingOverlay: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  form: {
    marginTop: 14,
    gap: 14,
  },
  field: {
    gap: 6,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 19,
  },
  requiredMark: {
    color: '#E57373',
  },
  inputBox: {
    height: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  selectorText: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 14,
  },
  chevron: {
    fontSize: 12,
  },
  locationHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  locateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  locateBtnText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 13,
  },
  helperNote: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
  },
  error: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: '#E57373',
  },
  actions: {
    marginTop: 22,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  photoSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 10,
  },
  sheetTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    marginBottom: 4,
  },
  sheetOption: {
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetOptionText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  cancelOption: {
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  cancelText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
});
