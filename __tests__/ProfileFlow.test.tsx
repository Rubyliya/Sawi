import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import * as ReactNative from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import Geolocation from '@react-native-community/geolocation';
import { launchImageLibrary } from 'react-native-image-picker';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/mail.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/lock.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/user.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/call.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/eye.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/eye-slash.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-left-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-right-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-left-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/divider-right-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/google.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/apple-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/apple-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/reset-done-dark.svg', () => 'SvgMock');

jest.mock('../src/screens/OnboardingScreen', () => {
  const ReactActual = require('react');
  const { Pressable, Text } = require('react-native');
  return function MockOnboarding({ onFinish }: { onFinish?: () => void }) {
    return ReactActual.createElement(
      Pressable,
      { accessibilityLabel: 'Finish Onboarding', onPress: onFinish },
      ReactActual.createElement(Text, null, 'Get Started'),
    );
  };
});

const mockGetApi = jest.fn();
const mockPostApi = jest.fn();
const mockPostFormApi = jest.fn();
const mockSetAuthToken = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: (url: string, data?: unknown, config?: unknown) =>
    mockPostApi(url, data, config),
  patchApi: jest.fn(),
  postFormApi: (url: string, formData: unknown, config?: unknown) =>
    mockPostFormApi(url, formData, config),
  setAuthToken: (token: string | null) => mockSetAuthToken(token),
}));

const mockLogin = jest.fn();
const mockGoogleSignIn = jest.fn();

jest.mock('../src/services/api/AuthApi', () => ({
  registerEmailValidation: jest.fn(),
  verifyOtp: jest.fn(),
  signupComplete: jest.fn(),
  login: (params: unknown) => mockLogin(params),
  forgotPassword: jest.fn(),
  verifyResetOtp: jest.fn(),
  resetPassword: jest.fn(),
  googleSignIn: (params: unknown) => mockGoogleSignIn(params),
}));

import ProfileScreen from '../src/screens/ProfileScreen';
import HomeScreen from '../src/screens/HomeScreen';
import AppNavigator from '../src/navigation/AppNavigator';
import AppAlertModal from '../src/components/AppAlertModal';
import {
  checkNeedsProfileSetup,
  uploadAvatar,
} from '../src/services/api/ProfileApi';
import { CREATE_AVATAR, CREATE_PROFILE } from '../src/services/api/EndPoint';
import { createAppStore } from '../src/store';
import { setAuthSession } from '../src/store/authSlice';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const COMPLETED_PROFILE_RESPONSE = {
  success: true,
  data: {
    id: 14,
    account_name: 'kishores.techzar',
    email: 'kishores.techzar@gmail.com',
    phone: '+9566370347',
    status: 'active',
    profile_completed_at: '2026-12-07T04:51:42.000Z',
    display_name: 'Kishore',
    date_of_birth: '2000-05-14T18:30:00.000Z',
    avatar_url: '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
    emirate: 'Dubai',
    city: 'Dubai',
    area_name: 'Dubai Marina',
    lat: '25.08050000',
    lng: '55.14030000',
    address_line1: 'Marina Tower',
    address_line2: 'Apt 501',
    created_at: '2026-12-07T04:51:42.000Z',
    updated_at: '2026-12-07T04:51:42.000Z',
  },
  message: 'Profile retrieved successfully',
};

function renderWithProviders(
  element: React.ReactElement,
  store = createAppStore(),
) {
  return ReactTestRenderer.create(
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        {element}
      </SafeAreaProvider>
    </Provider>,
  );
}

describe('Profile creation, avatar FormData upload, geolocation, and first-time login routing', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    jest
      .spyOn(ReactNative.PermissionsAndroid, 'request')
      .mockResolvedValue('granted');
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        address: {
          state: 'Dubai',
          city: 'Dubai',
          suburb: 'Dubai Marina',
          road: 'Marina Tower',
        },
      }),
    }) as unknown as typeof fetch;
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('checkNeedsProfileSetup detects first-time users on 404 or incomplete profile and completed users on 200', async () => {
    mockGetApi.mockRejectedValueOnce({ response: { status: 404 } });
    const firstTimeResult = await checkNeedsProfileSetup('jwt-token');
    expect(mockGetApi).toHaveBeenCalledWith(CREATE_PROFILE, {
      headers: { Authorization: 'Bearer jwt-token' },
    });
    expect(firstTimeResult).toEqual({ needsProfile: true, profile: null });

    mockGetApi.mockResolvedValueOnce({
      success: true,
      data: {
        id: 14,
        profile_completed_at: null,
        display_name: null,
      },
    });
    const incompleteResult = await checkNeedsProfileSetup('jwt-token');
    expect(incompleteResult.needsProfile).toBe(true);

    mockGetApi.mockResolvedValueOnce(COMPLETED_PROFILE_RESPONSE);
    const completedResult = await checkNeedsProfileSetup('jwt-token');
    expect(completedResult.needsProfile).toBe(false);
    expect(completedResult.profile?.display_name).toBe('Kishore');
  });

  test('uploadAvatar sends FormData under "image" key to CREATE_AVATAR and returns avatar_url', async () => {
    mockPostFormApi.mockResolvedValueOnce({
      success: true,
      data: {
        avatar_url:
          '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
      },
    });

    const result = await uploadAvatar(
      {
        uri: 'file:///tmp/avatar.webp',
        fileName: 'avatar.webp',
        type: 'image/webp',
      },
      'jwt-token',
    );

    expect(mockPostFormApi).toHaveBeenCalledTimes(1);
    const [url, formData, config] = mockPostFormApi.mock.calls[0];
    expect(url).toBe(CREATE_AVATAR);
    expect(formData).toBeInstanceOf(FormData);
    expect(config).toEqual({ headers: { Authorization: 'Bearer jwt-token' } });
    expect(result.avatarUrl).toBe(
      '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
    );
  });

  test('AppNavigator routes first-time user after login to ProfileScreen, uploads avatar, uses geolocation, and creates profile', async () => {
    mockLogin.mockResolvedValueOnce({
      success: true,
      data: {
        user: {
          id: 14,
          name: 'Kishore',
          email: 'kishores.techzar@gmail.com',
          phone: '+9566370347',
          avatar_url: null,
          auth_provider: 'local',
          status: 'active',
        },
        accessToken: 'jwt-access-token',
        refreshToken: 'jwt-refresh-token',
        tokenType: 'Bearer',
        expiresIn: '15m',
      },
    });
    mockGetApi.mockRejectedValueOnce({ response: { status: 404 } });
    mockPostFormApi.mockResolvedValueOnce({
      success: true,
      data: {
        avatar_url:
          '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
      },
    });
    mockPostApi.mockResolvedValueOnce(COMPLETED_PROFILE_RESPONSE);

    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppNavigator />, store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1800);
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Finish Onboarding' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Email' })
          .props.onChangeText('kishores.techzar@gmail.com');
        tree.root
          .findByProps({ accessibilityLabel: 'Password' })
          .props.onChangeText('Secret@123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Login' }).props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(CREATE_PROFILE, {
        headers: { Authorization: 'Bearer jwt-access-token' },
      });
      expect(tree.root.findByProps({ children: 'Profile' })).toBeTruthy();

      // Pick and upload avatar photo
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Change photo' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Choose from Gallery' })
          .props.onPress();
      });
      expect(launchImageLibrary).toHaveBeenCalledTimes(1);
      expect(mockPostFormApi).toHaveBeenCalledTimes(1);

      // Use current location via Geolocation
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Use Current Location' })
          .props.onPress();
      });
      expect(Geolocation.getCurrentPosition).toHaveBeenCalledTimes(1);
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Latitude' }).props.value,
      ).toBe('25.0805');
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Longitude' }).props.value,
      ).toBe('55.1403');

      // Fill remaining profile fields
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Date of birth' })
          .props.onChangeText('2000-05-15');
        tree.root
          .findByProps({ accessibilityLabel: 'City' })
          .props.onChangeText('Dubai');
        tree.root
          .findByProps({ accessibilityLabel: 'Area name' })
          .props.onChangeText('Dubai Marina');
        tree.root
          .findByProps({ accessibilityLabel: 'Address line 1' })
          .props.onChangeText('Marina Tower');
        tree.root
          .findByProps({ accessibilityLabel: 'Address line 2' })
          .props.onChangeText('Apt 501');
      });

      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Save Changes' }).props.onPress();
      });

      expect(mockPostApi).toHaveBeenCalledWith(
        CREATE_PROFILE,
        {
          display_name: 'Kishore',
          date_of_birth: '2000-05-15',
          avatar_url:
            '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
          emirate: 'Dubai',
          city: 'Dubai',
          area_name: 'Dubai Marina',
          lat: 25.0805,
          lng: 55.1403,
          address_line1: 'Marina Tower',
          address_line2: 'Apt 501',
        },
        { headers: { Authorization: 'Bearer jwt-access-token' } },
      );

      expect(store.getState().auth.profile?.display_name).toBe('Kishore');
      expect(store.getState().auth.needsProfileSetup).toBe(false);
      expect(store.getState().alert).toEqual({
        visible: true,
        variant: 'success',
        title: 'Profile Saved',
        message: 'Your profile has been created successfully.',
        code: null,
        confirmLabel: 'OK',
      });
      expect(tree.root.findByProps({ children: 'Home' })).toBeTruthy();
      expect(
        tree.root.findByProps({ children: '1984 Vintage Clock' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Where Are You?' })).toBeTruthy();
      expect(() => tree.root.findByProps({ children: '24' })).toThrow();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Kishore' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('ProfileScreen validates required fields and shows error modal when incomplete', async () => {
    const store = createAppStore();
    store.dispatch(
      setAuthSession({
        user: {
          id: 14,
          name: null,
          email: 'kishores.techzar@gmail.com',
          phone: null,
          avatar_url: null,
          auth_provider: 'local',
          status: 'active',
        },
        accessToken: 'jwt-access-token',
        refreshToken: 'jwt-refresh-token',
      }),
    );

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(
        <>
          <ProfileScreen />
          <AppAlertModal />
        </>,
        store,
      );
    });

    await ReactTestRenderer.act(async () => {
      await tree.root.findByProps({ label: 'Save Changes' }).props.onPress();
    });

    expect(mockPostApi).not.toHaveBeenCalled();
    expect(store.getState().alert.visible).toBe(true);
    expect(store.getState().alert.variant).toBe('error');
    expect(store.getState().alert.message).toBe(
      'Please enter your display name.',
    );
  });

  test('AppNavigator routes returning user with completed profile directly to HomeScreen', async () => {
    mockLogin.mockResolvedValueOnce({
      success: true,
      data: {
        user: {
          id: 14,
          name: 'Kishore',
          email: 'kishores.techzar@gmail.com',
          phone: '+9566370347',
          avatar_url:
            '/uploads/avatars/avatar-user-4-1795600146512-e43a8ef4465a.webp',
          auth_provider: 'local',
          status: 'active',
        },
        accessToken: 'jwt-access-token',
        refreshToken: 'jwt-refresh-token',
      },
    });
    mockGetApi.mockResolvedValueOnce(COMPLETED_PROFILE_RESPONSE);

    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppNavigator />, store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1800);
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Finish Onboarding' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Email' })
          .props.onChangeText('kishores.techzar@gmail.com');
        tree.root
          .findByProps({ accessibilityLabel: 'Password' })
          .props.onChangeText('Secret@123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Login' }).props.onPress();
      });

      expect(store.getState().auth.needsProfileSetup).toBe(false);
      expect(store.getState().alert).toEqual({
        visible: true,
        variant: 'success',
        title: 'Login Successful',
        message: 'You are now logged in.',
        code: null,
        confirmLabel: 'OK',
      });
      expect(() =>
        tree.root.findByProps({ accessibilityLabel: 'Use Current Location' }),
      ).toThrow();
      expect(tree.root.findByProps({ children: 'Home' })).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Kishore' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('AppNavigator routes login response with profile_completed=true directly to HomeScreen and profile_completed=false to ProfileScreen', async () => {
    // 1. profile_completed: true -> HomeScreen
    mockLogin.mockResolvedValueOnce({
      success: true,
      data: {
        user: {
          id: 12,
          name: 'Ruby',
          email: 'ruby.techzar@gmail.com',
          phone: '+918973131805',
          avatar_url: null,
          auth_provider: 'local',
          status: 'active',
          profile_completed: true,
        },
        accessToken: 'jwt-ruby-token',
        refreshToken: 'refresh-ruby-token',
        tokenType: 'Bearer',
        expiresIn: '15m',
      },
    });
    mockGetApi.mockResolvedValueOnce({ success: true, data: null });

    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<AppNavigator />, store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(1800);
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Finish Onboarding' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Email' })
          .props.onChangeText('ruby.techzar@gmail.com');
        tree.root
          .findByProps({ accessibilityLabel: 'Password' })
          .props.onChangeText('Secret@123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Login' }).props.onPress();
      });

      expect(store.getState().auth.needsProfileSetup).toBe(false);
      expect(tree.root.findByProps({ children: 'Home' })).toBeTruthy();

      // Verify Instagram-style paging feed
      const feedList = tree.root.findByProps({
        accessibilityLabel: 'Listings feed',
      });
      expect(feedList.props.pagingEnabled).toBe(true);
      expect(feedList.props.data.length).toBeGreaterThan(1);

      // First-time location prompt ("Where Are You?") -> Use my current location -> Confirm Your Location -> Location set
      expect(tree.root.findByProps({ children: 'Where Are You?' })).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Use my current location' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Confirm Your Location' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Detected' })).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Confirm location' })
          .props.onPress();
      });
      expect(store.getState().auth.selectedLocation?.name).toBe('Dubai Marina');
      expect(
        tree.root.findByProps({
          accessibilityLabel: 'Location set to Dubai Marina',
        }),
      ).toBeTruthy();

      // Re-open location sheet from Home top bar -> Current Location -> Select a different location -> No Areas Found -> Search Deira
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Open location picker' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Current Location' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Selected' })).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select a different location' })
          .props.onPress();
      });
      expect(tree.root.findByProps({ children: 'RECENT' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'POPULAR AREAS' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search location' })
          .props.onChangeText('UnknownPlaceXYZ');
      });
      expect(tree.root.findByProps({ children: 'No Areas Found' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search location' })
          .props.onChangeText('Deira');
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select Deira' })
          .props.onPress();
      });
      expect(store.getState().auth.selectedLocation?.name).toBe('Deira');

      // Switch to Profile tab, open Settings, and Logout -> Login again with profile_completed: false -> ProfileScreen
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Ruby' }),
      ).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Open settings' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ label: 'Logout' }).props.onPress();
      });

      mockLogin.mockResolvedValueOnce({
        success: true,
        data: {
          user: {
            id: 15,
            name: 'New User',
            email: 'newuser@gmail.com',
            phone: '+971501234567',
            avatar_url: null,
            auth_provider: 'local',
            status: 'active',
            profile_completed: false,
          },
          accessToken: 'jwt-new-token',
          refreshToken: 'refresh-new-token',
          tokenType: 'Bearer',
          expiresIn: '15m',
        },
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Email' })
          .props.onChangeText('newuser@gmail.com');
        tree.root
          .findByProps({ accessibilityLabel: 'Password' })
          .props.onChangeText('Secret@123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root.findByProps({ label: 'Login' }).props.onPress();
      });

      expect(store.getState().auth.needsProfileSetup).toBe(true);
      expect(tree.root.findByProps({ children: 'Profile' })).toBeTruthy();
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Use Current Location' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('HomeScreen shows Location Access Is Off banner with Open Settings when permission is denied', async () => {
    jest
      .spyOn(ReactNative.PermissionsAndroid, 'request')
      .mockResolvedValueOnce('denied');
    (Geolocation.requestAuthorization as jest.Mock).mockImplementationOnce(
      (_success?: () => void, error?: () => void) => error?.(),
    );
    const openSettingsSpy = jest
      .spyOn(ReactNative.Linking, 'openSettings')
      .mockResolvedValueOnce(undefined);

    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithProviders(<HomeScreen />, store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Use my current location' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Location Access Is Off' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Open Settings' })
          .props.onPress();
      });
      expect(openSettingsSpy).toHaveBeenCalledTimes(1);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
