import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';
import { matchEmirate } from '../../constants/emirates';
import i18n from '../../i18n';
async function ensureLocationPermission() {
  if (Platform.OS === 'android') {
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: i18n.t('location.permissionTitle'),
        message: i18n.t('location.permissionMessage'),
        buttonPositive: i18n.t('location.allow'),
        buttonNegative: i18n.t('location.deny'),
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  }
  return new Promise(resolve => {
    Geolocation.requestAuthorization(
      () => resolve(true),
      () => resolve(false),
    );
  });
}
function requestPosition(enableHighAccuracy) {
  return new Promise((resolve, reject) => {
    Geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy,
      timeout: 15000,
      maximumAge: 10000,
    });
  });
}
export async function getCurrentCoordinates() {
  const hasPermission = await ensureLocationPermission();
  if (!hasPermission) {
    throw new Error(i18n.t('location.permissionDeniedError'));
  }
  try {
    const position = await requestPosition(true);
    return {
      lat: Number(position.coords.latitude.toFixed(6)),
      lng: Number(position.coords.longitude.toFixed(6)),
    };
  } catch (highAccuracyErr) {
    const errObj = highAccuracyErr;
    // Code 1 = PERMISSION_DENIED — don't retry if permission itself was rejected.
    if (errObj?.code === 1) {
      throw new Error(i18n.t('location.permissionDeniedShort'));
    }
    try {
      const fallbackPosition = await requestPosition(false);
      return {
        lat: Number(fallbackPosition.coords.latitude.toFixed(6)),
        lng: Number(fallbackPosition.coords.longitude.toFixed(6)),
      };
    } catch (fallbackErr) {
      const msg = fallbackErr?.message || i18n.t('location.unableGetLocation');
      throw new Error(msg);
    }
  }
}
export async function reverseGeocodeCoords(lat, lng) {
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        String(lat),
      )}&lon=${encodeURIComponent(String(lng))}`,
      {
        headers: {
          Accept: 'application/json',
          'Accept-Language': i18n.language === 'ar' ? 'ar' : 'en',
          'User-Agent': 'SawiApp/1.0',
        },
        ...(controller ? { signal: controller.signal } : {}),
      },
    );
    if (!res.ok) {
      return null;
    }
    const json = await res.json();
    const addr = json?.address;
    if (!addr) {
      return null;
    }
    const matchedEmirate = matchEmirate(
      addr.state || addr.province || addr.city,
    );
    const city =
      addr.city ||
      addr.town ||
      addr.municipality ||
      matchedEmirate?.defaultCity;
    const areaName =
      addr.suburb || addr.neighbourhood || addr.quarter || addr.district;
    const line1 = [addr.building, addr.house_number, addr.road]
      .filter(Boolean)
      .join(' ')
      .trim();
    return {
      emirate: matchedEmirate?.name ?? addr.state,
      city: city || undefined,
      area_name: areaName || undefined,
      address_line1: line1 || undefined,
    };
  } catch {
    return null;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
