import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');

const mockGetApi = jest.fn();
const mockPostApi = jest.fn();
const mockPatchApi = jest.fn();
const mockPostFormApi = jest.fn();
const mockLaunchImageLibrary = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: (url: string, data?: unknown, config?: unknown) =>
    mockPostApi(url, data, config),
  patchApi: (url: string, data?: unknown, config?: unknown) =>
    mockPatchApi(url, data, config),
  putApi: jest.fn(),
  postFormApi: (url: string, formData?: unknown, config?: unknown) =>
    mockPostFormApi(url, formData, config),
  setAuthToken: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockLaunchImageLibrary(...args),
  launchCamera: jest.fn(),
}));

import HomeScreen from '../src/screens/HomeScreen';
import EditProfileView from '../src/components/EditProfileView';
import {
  CREATE_AVATAR,
  GET_PROFILE,
  UPDATE_PROFILE,
} from '../src/services/api/EndPoint';
import { authColors } from '../src/theme';
import { setAppLanguage } from '../src/i18n';
import { createAppStore } from '../src/store';
import {
  dismissLocationPrompt,
  setAuthSession,
  setSelectedLocation,
  setUserProfile,
} from '../src/store/authSlice';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function setupStore() {
  const store = createAppStore();
  store.dispatch(dismissLocationPrompt());
  store.dispatch(
    setAuthSession({
      user: {
        id: 1,
        name: 'Ahmed K.',
        email: 'ahmed@sawi.ae',
        phone: '+971501234567',
        avatar_url: null,
        auth_provider: 'local',
        status: 'active',
        profile_completed: true,
      },
      accessToken: 'jwt-profile-token',
      refreshToken: 'refresh-profile-token',
    }),
  );
  store.dispatch(
    setUserProfile({
      id: 1,
      display_name: 'Ahmed K.',
      date_of_birth: '1995-03-10',
      emirate: 'Dubai',
      city: 'Dubai',
      area_name: 'Downtown Dubai',
      lat: 25.1972,
      lng: 55.2744,
      address_line1: 'Boulevard Plaza',
      avatar_url: null,
    }),
  );
  store.dispatch(
    setSelectedLocation({
      id: 'downtown-dubai',
      name: 'Downtown Dubai',
      city: 'Dubai',
      emirate: 'Dubai',
      country: 'UAE',
      lat: 25.1972,
      lng: 55.2744,
    }),
  );
  return store;
}

describe('Own Profile, Seller Profile, and Settings flows', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await setAppLanguage('en');
    mockGetApi.mockResolvedValue({ success: true, data: null });
    mockPostApi.mockResolvedValue({ success: true, data: null });
    mockPatchApi.mockResolvedValue({ success: true, data: null });
    mockPostFormApi.mockResolvedValue({
      success: true,
      data: { avatar_url: '/uploads/avatars/avatar-updated.webp' },
    });
  });

  test('Own Profile displays stats, Active/Removed/Sold filters, action sheets, Post Details, Reviews, Favorites, and Edit Profile', async () => {
    const store = setupStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <HomeScreen onLogout={jest.fn()} />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      // Like a listing on Home feed so it appears in Profile -> Favorites
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Like 1984 Vintage Clock' })
          .props.onPress();
      });

      // Go to Own Profile
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Ahmed K.' })).toBeTruthy();
      expect(tree.root.findByProps({ children: '96%' })).toBeTruthy();
      expect(tree.root.findByProps({ children: '<1hr' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Wall Shelves' })).toBeTruthy();

      // Open action sheet on Active listing -> Mark as sold
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Listing options for Wall Shelves' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Mark as sold' })
          .props.onPress();
      });
      expect(
        tree.root.findAllByProps({ children: 'Wall Shelves' }),
      ).toHaveLength(0);

      // Switch to Sold pill -> Wall Shelves is now there
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Sold' }).props.onPress();
      });
      expect(tree.root.findByProps({ children: 'Wall Shelves' })).toBeTruthy();

      // Switch to Removed pill -> View Details shows admin removal banner
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Removed' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Toyota Camry SE 2019' }),
      ).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Listing options for Toyota Camry SE 2019',
          })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'View Details' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Post Details' })).toBeTruthy();
      expect(
        tree.root.findByProps({
          children:
            'This post was reported for "Scam and Fraud" and has been taken down by the admin.',
        }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Close' }).props.onPress();
      });

      // Delete removed listing -> shows No Removed Listings empty state
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Listing options for Toyota Camry SE 2019',
          })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Delete listing' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'No Removed Listings' }),
      ).toBeTruthy();

      // Switch to Reviews tab
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Reviews' })
          .props.onPress();
      });
      expect(tree.root.findByProps({ children: '4.8' })).toBeTruthy();
      expect(
        tree.root.findByProps({ children: 'Verified purchase · Desk Lamp' }),
      ).toBeTruthy();

      // Switch to Favorites tab -> shows liked listing, un-favorite empties it
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Favorites' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: '1984 Vintage Clock' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Remove 1984 Vintage Clock from favorites',
          })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Nothing Saved Yet' }),
      ).toBeTruthy();

      // Open Edit Profile -> update display name -> Save Changes
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Edit Profile' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({
          children: 'Email and phone are managed under Settings → Account.',
        }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Display name' })
          .props.onChangeText('Ahmed Updated');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Save Changes' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Ahmed Updated' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('Seller Profile shows Message & 2 tabs, blocks seller from ⋮ menu, and Settings manages Language & Blocked Users', async () => {
    const store = setupStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <HomeScreen onLogout={jest.fn()} />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      // Tap seller Sara M. on Home feed -> opens Seller Profile
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'View seller Sara M.' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Sara M.' })).toBeTruthy();
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Message' }),
      ).toBeTruthy();
      expect(
        tree.root.findAllByProps({ accessibilityLabel: 'Favorites' }),
      ).toHaveLength(0);

      // Seller Reviews tab
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Reviews' })
          .props.onPress();
      });
      expect(tree.root.findByProps({ children: '4.9' })).toBeTruthy();

      // Open ⋮ menu -> Block User -> confirm Block
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'More options' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Block User' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Block Sara M.?' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Block' }).props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Sara M. Has Been Blocked' }),
      ).toBeTruthy();
      expect(store.getState().auth.blockedUsers).toHaveLength(1);

      // Go back -> blocked seller's listing is hidden from feed
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Go back' })
          .props.onPress();
      });
      expect(
        tree.root.findAllByProps({ children: '2022 Range Rover Sport' }),
      ).toHaveLength(0);

      // Open Own Profile -> Settings -> Blocked Users -> Unblock Sara M.
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Open settings' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'ahmed@sawi.ae' })).toBeTruthy();
      expect(
        tree.root.findByProps({
          accessibilityLabel: 'Switch language to Arabic',
        }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Blocked Users' })
          .props.onPress();
      });
      expect(tree.root.findByProps({ children: 'Sara M.' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Unblock Sara M.' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'No Blocked Users' }),
      ).toBeTruthy();
      expect(store.getState().auth.blockedUsers).toHaveLength(0);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('EditProfileView fetches display name via GET_PROFILE, uploads avatar, and sends PATCH UPDATE_PROFILE payload', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_PROFILE) {
        return Promise.resolve({
          success: true,
          data: {
            id: 1,
            display_name: 'Kishore',
            avatar_url: '',
          },
        });
      }
      return Promise.resolve({ success: true, data: null });
    });
    mockLaunchImageLibrary.mockResolvedValueOnce({
      assets: [
        {
          uri: 'file:///tmp/kishore-avatar.jpg',
          fileName: 'kishore-avatar.jpg',
          type: 'image/jpeg',
        },
      ],
    });
    mockPostFormApi.mockResolvedValueOnce({
      success: true,
      data: {
        avatar_url: '/uploads/avatars/kishore-new.webp',
      },
    });
    mockPatchApi.mockResolvedValueOnce({
      success: true,
      data: {
        display_name: 'Kishore Kishore 123',
        avatar_url: '/uploads/avatars/kishore-new.webp',
      },
    });

    const onSaved = jest.fn();
    const store = setupStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <EditProfileView
              mode="dark"
              colors={authColors.dark}
              accessToken="jwt-profile-token"
              user={store.getState().auth.user}
              profile={null}
              selectedLocation={store.getState().auth.selectedLocation}
              onBack={jest.fn()}
              onSaved={onSaved}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      expect(mockGetApi).toHaveBeenCalledWith(GET_PROFILE, {
        headers: { Authorization: 'Bearer jwt-profile-token' },
      });
      const nameInput = tree.root.findByProps({
        accessibilityLabel: 'Display name',
      });
      expect(nameInput.props.value).toBe('Kishore');

      await ReactTestRenderer.act(async () => {
        tree.root
          .findAllByProps({ accessibilityLabel: 'Change photo' })[0]
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Choose from Gallery' })
          .props.onPress();
      });
      expect(mockPostFormApi).toHaveBeenCalledWith(
        CREATE_AVATAR,
        expect.anything(),
        { headers: { Authorization: 'Bearer jwt-profile-token' } },
      );

      await ReactTestRenderer.act(async () => {
        nameInput.props.onChangeText('Kishore Kishore 123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Save Changes' })
          .props.onPress();
      });

      expect(mockPatchApi).toHaveBeenCalledWith(
        UPDATE_PROFILE,
        {
          name: 'Kishore Kishore 123',
          avatar_url: '/uploads/avatars/kishore-new.webp',
        },
        { headers: { Authorization: 'Bearer jwt-profile-token' } },
      );
      expect(onSaved).toHaveBeenCalled();
      expect(store.getState().auth.profile?.display_name).toBe(
        'Kishore Kishore 123',
      );
      expect(store.getState().auth.profile?.avatar_url).toBe(
        '/uploads/avatars/kishore-new.webp',
      );
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
