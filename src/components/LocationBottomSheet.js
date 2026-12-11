import React, { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  getLocalizedLocationCity,
  getLocalizedLocationCountry,
  getLocalizedLocationName,
  POPULAR_AREAS,
  QUICK_CONFIRM_LOCATIONS,
} from '../constants/locations';
import { getDirectionStyle } from '../i18n';
import {
  getCurrentCoordinates,
  reverseGeocodeCoords,
} from '../services/location/geolocationService';
import { fonts } from '../theme';
import {
  ChevronRightIcon,
  CrosshairIcon,
  SearchEmptyIcon,
  SearchIcon,
  WarningTriangleIcon,
} from './HomeIcons';
import { LocationPinIcon } from './ProfileIcons';
function buildCandidateList(primary, recents) {
  const list = [];
  if (primary) {
    list.push(primary);
  }
  for (const item of [...recents, ...QUICK_CONFIRM_LOCATIONS]) {
    if (
      !list.some(
        existing => existing.name.toLowerCase() === item.name.toLowerCase(),
      )
    ) {
      list.push(item);
    }
  }
  return list.slice(0, 3);
}
export default function LocationBottomSheet({
  visible,
  initialStep,
  currentLocation,
  recentLocations,
  mode,
  colors,
  onConfirmLocation,
  onDismiss,
}) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isRtl = i18n.language === 'ar';
  const [step, setStep] = useState(initialStep);
  const [search, setSearch] = useState('');
  const [detectedLocation, setDetectedLocation] = useState(null);
  const [pendingSelection, setPendingSelection] = useState(currentLocation);
  const [locationAccessDenied, setLocationAccessDenied] = useState(false);
  useEffect(() => {
    if (visible) {
      setStep(initialStep);
      setSearch('');
      setLocationAccessDenied(false);
      setPendingSelection(
        currentLocation ?? recentLocations[0] ?? QUICK_CONFIRM_LOCATIONS[0],
      );
    }
  }, [visible, initialStep, currentLocation, recentLocations]);
  const query = search.trim().toLowerCase();
  const filteredRecent = useMemo(() => {
    if (!query) {
      return recentLocations;
    }
    return recentLocations.filter(
      area =>
        area.name.toLowerCase().includes(query) ||
        (area.nameAr ?? '').includes(search.trim()) ||
        area.city.toLowerCase().includes(query) ||
        (area.cityAr ?? '').includes(search.trim()) ||
        area.emirate.toLowerCase().includes(query) ||
        (area.emirateAr ?? '').includes(search.trim()),
    );
  }, [query, recentLocations, search]);
  const filteredPopular = useMemo(() => {
    if (!query) {
      return POPULAR_AREAS;
    }
    return POPULAR_AREAS.filter(
      area =>
        area.name.toLowerCase().includes(query) ||
        (area.nameAr ?? '').includes(search.trim()) ||
        area.city.toLowerCase().includes(query) ||
        (area.cityAr ?? '').includes(search.trim()) ||
        area.emirate.toLowerCase().includes(query) ||
        (area.emirateAr ?? '').includes(search.trim()),
    );
  }, [query, search]);
  const hasSearchResults =
    filteredRecent.length > 0 || filteredPopular.length > 0;
  const confirmOptions = useMemo(() => {
    if (step === 'confirm-detected') {
      return buildCandidateList(
        locationAccessDenied ? null : detectedLocation,
        recentLocations,
      );
    }
    return buildCandidateList(
      currentLocation ?? recentLocations[0] ?? QUICK_CONFIRM_LOCATIONS[0],
      recentLocations,
    );
  }, [
    step,
    locationAccessDenied,
    detectedLocation,
    recentLocations,
    currentLocation,
  ]);
  const findingOptions = useMemo(
    () => buildCandidateList(currentLocation, recentLocations).slice(0, 2),
    [currentLocation, recentLocations],
  );
  const handleDetectCurrentLocation = async () => {
    setLocationAccessDenied(false);
    setStep('finding');
    try {
      const coords = await getCurrentCoordinates();
      const geo = await reverseGeocodeCoords(coords.lat, coords.lng);
      const areaName =
        geo?.area_name || geo?.city || geo?.emirate || 'Business Bay';
      const city = geo?.city || geo?.emirate || 'Dubai';
      const emirate = geo?.emirate || city;
      const resolved = {
        id: `detected-${coords.lat}-${coords.lng}`,
        name: areaName,
        city,
        emirate,
        country: 'UAE',
        lat: coords.lat,
        lng: coords.lng,
        detected: true,
      };
      setDetectedLocation(resolved);
      setPendingSelection(resolved);
      setStep('confirm-detected');
    } catch {
      setLocationAccessDenied(true);
      setPendingSelection(recentLocations[0] ?? QUICK_CONFIRM_LOCATIONS[0]);
      setStep('confirm-detected');
    }
  };
  const sheetBg = mode === 'dark' ? '#121111' : colors.background;
  const handleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.85)' : 'rgba(12,13,13,0.28)';
  const subtleColor =
    mode === 'dark' ? 'rgba(255,255,255,0.72)' : 'rgba(80,80,80,0.85)';
  const searchBg =
    mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(12,13,13,0.05)';
  const cardBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(12,13,13,0.14)';
  const dividerColor =
    mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(12,13,13,0.08)';
  const outlineBorder =
    mode === 'dark' ? 'rgba(255,255,255,0.55)' : 'rgba(12,13,13,0.35)';
  const disabledBtnBg =
    mode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(12,13,13,0.12)';
  const crosshairBg =
    mode === 'dark' ? 'rgba(234,194,113,0.14)' : 'rgba(234,194,113,0.2)';
  const selectedOptionStyle = {
    borderColor: colors.link,
    backgroundColor:
      mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(234,194,113,0.08)',
  };
  const unselectedOptionStyle = {
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  };
  const badgeBg =
    mode === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(12,13,13,0.08)';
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
          onPress={step === 'finding' ? undefined : onDismiss}
          accessibilityLabel={t('location.dismissSheet')}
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

          {step === 'where-are-you' && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: colors.text }]}>
                {t('location.whereAreYou')}
              </Text>
              <Text style={[styles.subtitle, { color: subtleColor }]}>
                {t('location.whereAreYouSubtitle')}
              </Text>

              <View style={styles.buttonStack}>
                <Pressable
                  onPress={handleDetectCurrentLocation}
                  accessibilityRole="button"
                  accessibilityLabel={t('location.useMyCurrentLocation')}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.primaryBg,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: colors.primaryText },
                    ]}
                  >
                    {t('location.useMyCurrentLocation')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep('select')}
                  accessibilityRole="button"
                  accessibilityLabel={t('location.selectLocation')}
                  style={({ pressed }) => [
                    styles.outlineBtn,
                    {
                      borderColor: outlineBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                    {t('location.selectLocation')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {step === 'finding' && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: colors.text }]}>
                {t('location.findingLocation')}
              </Text>
              <Text style={[styles.subtitle, { color: subtleColor }]}>
                {t('location.findingSubtitle')}
              </Text>

              <View style={styles.optionsList}>
                {findingOptions.map((option, idx) => {
                  const isFirst = idx === 0;
                  return (
                    <View
                      key={option.id}
                      style={[
                        styles.optionCard,
                        isFirst ? selectedOptionStyle : unselectedOptionStyle,
                      ]}
                    >
                      <View
                        style={[
                          styles.radioOuter,
                          {
                            borderColor: isFirst ? colors.link : subtleColor,
                          },
                        ]}
                      >
                        {isFirst && (
                          <View
                            style={[
                              styles.radioInner,
                              { backgroundColor: colors.link },
                            ]}
                          />
                        )}
                      </View>
                      <View style={styles.optionCopy}>
                        <Text
                          style={[styles.areaTitle, { color: colors.text }]}
                        >
                          {getLocalizedLocationName(option, i18n.language)}
                        </Text>
                        <Text style={[styles.areaSub, { color: subtleColor }]}>
                          {`${getLocalizedLocationCity(
                            option,
                            i18n.language,
                          )}, ${getLocalizedLocationCountry(
                            option,
                            i18n.language,
                          )}`}
                        </Text>
                      </View>
                      {isFirst && (
                        <View
                          style={[
                            styles.badgePill,
                            { backgroundColor: badgeBg },
                          ]}
                        >
                          <Text
                            style={[styles.badgeText, { color: colors.link }]}
                          >
                            {t('location.lastUsed')}
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })}

                <View style={styles.locatingRow}>
                  <View
                    style={[
                      styles.crosshairBadge,
                      { backgroundColor: crosshairBg },
                    ]}
                  >
                    <CrosshairIcon color={colors.link} size={18} />
                  </View>
                  <View style={styles.currentRowCopy}>
                    <Text style={[styles.areaTitle, { color: colors.text }]}>
                      {t('location.useMyCurrentLocation')}
                    </Text>
                    <Text style={[styles.areaSub, { color: subtleColor }]}>
                      {t('location.locating')}
                    </Text>
                  </View>
                  <View
                    style={[styles.radioOuter, { borderColor: subtleColor }]}
                  />
                </View>
              </View>

              <View style={styles.buttonStack}>
                <View
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: disabledBtnBg },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryBtnText,
                      styles.mutedText,
                      { color: colors.text },
                    ]}
                  >
                    {t('location.confirmLocation')}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {step === 'select' && (
            <View style={styles.selectSection}>
              <Text style={[styles.title, { color: colors.text }]}>
                {query && !hasSearchResults
                  ? t('location.changeLocation')
                  : t('location.selectLocation')}
              </Text>

              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: searchBg, borderColor: cardBorder },
                ]}
              >
                <SearchIcon color={subtleColor} size={17} />
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder={t('location.searchLocation')}
                  placeholderTextColor={subtleColor}
                  autoCapitalize="words"
                  accessibilityLabel={t('location.searchLocation')}
                  style={[styles.searchInput, { color: colors.text }]}
                />
              </View>

              {!hasSearchResults ? (
                <View style={styles.emptySearchState}>
                  <View style={styles.emptySearchIconCircle}>
                    <SearchEmptyIcon color="#E57373" size={26} />
                  </View>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    {t('location.noAreasFound')}
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: subtleColor }]}>
                    {t('location.noAreasFoundSubtitle')}
                  </Text>
                </View>
              ) : (
                <ScrollView
                  style={styles.areasList}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {!query && (
                    <Pressable
                      onPress={handleDetectCurrentLocation}
                      accessibilityRole="button"
                      accessibilityLabel={t('location.useMyCurrentLocation')}
                      style={({ pressed }) => [
                        styles.currentRow,
                        {
                          borderBottomColor: dividerColor,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.crosshairBadge,
                          { backgroundColor: crosshairBg },
                        ]}
                      >
                        <CrosshairIcon color={colors.link} size={18} />
                      </View>
                      <View style={styles.currentRowCopy}>
                        <Text
                          style={[styles.areaTitle, { color: colors.text }]}
                        >
                          {t('location.useMyCurrentLocation')}
                        </Text>
                        <Text style={[styles.areaSub, { color: subtleColor }]}>
                          {t('location.detectWhereIAm')}
                        </Text>
                      </View>
                      <ChevronRightIcon color={subtleColor} size={16} />
                    </Pressable>
                  )}

                  {filteredRecent.length > 0 && (
                    <>
                      <Text
                        style={[styles.popularHeading, { color: subtleColor }]}
                      >
                        {t('location.recent')}
                      </Text>
                      {filteredRecent.map(item => (
                        <Pressable
                          key={`recent-${item.id}`}
                          onPress={() => onConfirmLocation(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Recent ${item.name}`}
                          style={({ pressed }) => [
                            styles.areaRow,
                            {
                              borderBottomColor: dividerColor,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <LocationPinIcon color={subtleColor} size={18} />
                          <View style={styles.areaCopy}>
                            <Text
                              style={[styles.areaTitle, { color: colors.text }]}
                            >
                              {getLocalizedLocationName(item, i18n.language)}
                            </Text>
                            <Text
                              style={[styles.areaSub, { color: subtleColor }]}
                            >
                              {getLocalizedLocationCity(item, i18n.language)}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </>
                  )}

                  {filteredPopular.length > 0 && (
                    <>
                      <Text
                        style={[styles.popularHeading, { color: subtleColor }]}
                      >
                        {t('location.popularAreas')}
                      </Text>
                      {filteredPopular.map(item => (
                        <Pressable
                          key={item.id}
                          onPress={() => onConfirmLocation(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Select ${item.name}`}
                          style={({ pressed }) => [
                            styles.areaRow,
                            {
                              borderBottomColor: dividerColor,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <LocationPinIcon color={subtleColor} size={18} />
                          <View style={styles.areaCopy}>
                            <Text
                              style={[styles.areaTitle, { color: colors.text }]}
                            >
                              {getLocalizedLocationName(item, i18n.language)}
                            </Text>
                            <Text
                              style={[styles.areaSub, { color: subtleColor }]}
                            >
                              {getLocalizedLocationCity(item, i18n.language)}
                            </Text>
                          </View>
                        </Pressable>
                      ))}
                    </>
                  )}
                </ScrollView>
              )}
            </View>
          )}

          {(step === 'confirm-detected' || step === 'current') && (
            <View style={styles.section}>
              <Text style={[styles.title, { color: colors.text }]}>
                {step === 'confirm-detected'
                  ? t('location.confirmYourLocation')
                  : t('location.currentLocation')}
              </Text>
              <Text style={[styles.subtitle, { color: subtleColor }]}>
                {t('location.weUseItSubtitle')}
              </Text>

              {step === 'confirm-detected' && locationAccessDenied && (
                <View style={styles.accessOffBox}>
                  <View style={styles.accessOffHeader}>
                    <WarningTriangleIcon color="#E57373" size={16} />
                    <Text style={styles.accessOffTitle}>
                      {t('location.locationAccessOff')}
                    </Text>
                  </View>
                  <Text style={styles.accessOffBody}>
                    {t('location.locationAccessOffBody')}
                  </Text>
                  <Pressable
                    onPress={() => Linking.openSettings()}
                    accessibilityRole="button"
                    accessibilityLabel={t('location.openSettings')}
                    hitSlop={6}
                  >
                    <Text
                      style={[styles.openSettingsText, { color: colors.text }]}
                    >
                      {t('location.openSettings')}
                    </Text>
                  </Pressable>
                </View>
              )}

              <View style={styles.optionsList}>
                {confirmOptions.map((option, idx) => {
                  const isSelected =
                    pendingSelection?.id === option.id ||
                    pendingSelection?.name.toLowerCase() ===
                      option.name.toLowerCase();
                  const showBadge =
                    idx === 0 &&
                    ((step === 'confirm-detected' &&
                      !locationAccessDenied &&
                      option.detected) ||
                      (step === 'current' &&
                        currentLocation?.name.toLowerCase() ===
                          option.name.toLowerCase()));
                  const badgeLabel =
                    step === 'confirm-detected'
                      ? t('location.detected')
                      : t('location.selected');
                  return (
                    <Pressable
                      key={option.id}
                      onPress={() => setPendingSelection(option)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${option.name}, ${option.city}`}
                      style={[
                        styles.optionCard,
                        isSelected
                          ? selectedOptionStyle
                          : unselectedOptionStyle,
                      ]}
                    >
                      <View
                        style={[
                          styles.radioOuter,
                          {
                            borderColor: isSelected ? colors.link : subtleColor,
                          },
                        ]}
                      >
                        {isSelected && (
                          <View
                            style={[
                              styles.radioInner,
                              { backgroundColor: colors.link },
                            ]}
                          />
                        )}
                      </View>

                      <View style={styles.optionCopy}>
                        <Text
                          style={[styles.areaTitle, { color: colors.text }]}
                        >
                          {getLocalizedLocationName(option, i18n.language)}
                        </Text>
                        <Text style={[styles.areaSub, { color: subtleColor }]}>
                          {`${getLocalizedLocationCity(
                            option,
                            i18n.language,
                          )}, ${getLocalizedLocationCountry(
                            option,
                            i18n.language,
                          )}`}
                        </Text>
                      </View>

                      {showBadge && (
                        <View
                          style={[
                            styles.badgePill,
                            { backgroundColor: badgeBg },
                          ]}
                        >
                          <Text
                            style={[styles.badgeText, { color: colors.link }]}
                          >
                            {badgeLabel}
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}

                {step === 'confirm-detected' && locationAccessDenied && (
                  <Pressable
                    onPress={handleDetectCurrentLocation}
                    accessibilityRole="button"
                    accessibilityLabel={t('location.useMyCurrentLocation')}
                    style={({ pressed }) => [
                      styles.locatingRow,
                      { opacity: pressed ? 0.75 : 1 },
                    ]}
                  >
                    <View
                      style={[
                        styles.crosshairBadge,
                        { backgroundColor: crosshairBg },
                      ]}
                    >
                      <CrosshairIcon color={colors.link} size={18} />
                    </View>
                    <View style={styles.currentRowCopy}>
                      <Text style={[styles.areaTitle, { color: colors.text }]}>
                        {t('location.useMyCurrentLocation')}
                      </Text>
                      <Text style={[styles.areaSub, { color: subtleColor }]}>
                        {t('location.detectWhereIAm')}
                      </Text>
                    </View>
                    <ChevronRightIcon color={subtleColor} size={16} />
                  </Pressable>
                )}
              </View>

              <View style={styles.buttonStack}>
                <Pressable
                  onPress={() =>
                    onConfirmLocation(pendingSelection ?? confirmOptions[0])
                  }
                  accessibilityRole="button"
                  accessibilityLabel={t('location.confirmLocation')}
                  style={({ pressed }) => [
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.primaryBg,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.primaryBtnText,
                      { color: colors.primaryText },
                    ]}
                  >
                    {t('location.confirmLocation')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setStep('select')}
                  accessibilityRole="button"
                  accessibilityLabel={t('location.selectDifferentLocation')}
                  style={({ pressed }) => [
                    styles.outlineBtn,
                    {
                      borderColor: outlineBorder,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.outlineBtnText, { color: colors.text }]}>
                    {t('location.selectDifferentLocation')}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
}
const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 16,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
  },
  section: {
    gap: 8,
  },
  selectSection: {
    gap: 12,
    maxHeight: 500,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
  buttonStack: {
    marginTop: 14,
    gap: 10,
  },
  primaryBtn: {
    height: 46,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  outlineBtn: {
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  outlineBtnText: {
    fontFamily: fonts.heading,
    fontSize: 15,
  },
  searchBox: {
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
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: 0,
  },
  currentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  locatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  crosshairBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentRowCopy: {
    flex: 1,
    gap: 2,
  },
  popularHeading: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    letterSpacing: 0.7,
    marginTop: 14,
    marginBottom: 4,
  },
  areasList: {
    maxHeight: 330,
  },
  areaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  areaCopy: {
    flex: 1,
    gap: 2,
  },
  areaTitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  areaSub: {
    fontFamily: fonts.body,
    fontSize: 13,
  },
  optionsList: {
    marginTop: 8,
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  mutedText: {
    opacity: 0.7,
  },
  accessOffBox: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(229,115,115,0.55)',
    backgroundColor: 'rgba(229,115,115,0.08)',
    borderRadius: 10,
    padding: 12,
    gap: 6,
  },
  accessOffHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  accessOffTitle: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    color: '#E57373',
  },
  accessOffBody: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: '#E57373',
  },
  openSettingsText: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    marginTop: 2,
  },
  emptySearchState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 34,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptySearchIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(229,115,115,0.45)',
    backgroundColor: 'rgba(70,5,13,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
  },
  emptySubtitle: {
    fontFamily: fonts.body,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
