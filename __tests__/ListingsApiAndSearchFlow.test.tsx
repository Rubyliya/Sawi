import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/check-dark.svg', () => 'SvgMock');

const mockGetApi = jest.fn();
const mockPostApi = jest.fn();
const mockPutApi = jest.fn();
const mockDeleteApi = jest.fn();
const mockPostFormApi = jest.fn();
const mockLaunchImageLibrary = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: (url: string, data?: unknown, config?: unknown) =>
    mockPostApi(url, data, config),
  putApi: (url: string, data?: unknown, config?: unknown) =>
    mockPutApi(url, data, config),
  patchApi: jest.fn(),
  deleteApi: (url: string, config?: unknown) => mockDeleteApi(url, config),
  postFormApi: (url: string, formData?: unknown, config?: unknown) =>
    mockPostFormApi(url, formData, config),
  setAuthToken: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockLaunchImageLibrary(...args),
  launchCamera: jest.fn(),
}));

import HomeScreen from '../src/screens/HomeScreen';
import CreatePostScreen from '../src/screens/CreatePostScreen';
import { clearListingMediaCache } from '../src/components/ListingMediaCarousel';
import {
  CATEGORY_CHIP,
  CREATE_POST,
  DELETE_LISTING,
  FILTER_AND_SORT,
  GET_ATTRIBUTES,
  GET_CATEGORIES,
  GET_LISTING,
  GET_LISTING_DETAILS,
  SEARCH,
  UPDATE_LISTING,
  UPDATE_LISTING_IMAGE,
} from '../src/services/api/EndPoint';
import { setAppLanguage } from '../src/i18n';
import { createAppStore } from '../src/store';
import {
  dismissLocationPrompt,
  setAuthSession,
  setSelectedLocation,
  setUserProfile,
} from '../src/store/authSlice';
import { authColors } from '../src/theme';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const FEED_LISTINGS_RESPONSE = {
  listings: [
    {
      id: 101,
      user_id: 24,
      category_id: 635,
      subcategory_id: 636,
      title: 'iPhone 14 Pro Max 256GB',
      description: 'Like new, with box and warranty',
      price: '3800.00',
      currency: 'AED',
      item_condition: 'used',
      status: 'active',
      emirate: 'Dubai',
      city: 'Dubai',
      area_name: 'Downtown Dubai',
      created_at: '2026-12-10T09:02:23.000Z',
      distance_km: 0,
      primary_image: '/uploads/listings/iphone-14.webp',
      seller_id: 'ahmed-k',
      seller_name: 'Ahmed K.',
      likes_count: 42,
      attributes: { brand: 'Apple', storage: '256 GB' },
    },
  ],
  pagination: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
  },
};

const LISTING_DETAILS_RESPONSE = {
  success: true,
  data: {
    id: 101,
    title: 'iPhone 14 Pro Max 256GB',
    description:
      'Well-maintained iPhone 14 Pro Max, single owner, box included.',
    price: 3800,
    currency: 'AED',
    item_condition: 'used',
    location: 'Downtown Dubai',
    seller_id: 'ahmed-k',
    seller_name: 'Ahmed K.',
    seller_rating: '4.8',
    seller_reviews_count: 32,
    images: ['/uploads/listings/iphone-14.webp'],
    attributes: { brand: 'Apple', storage: '256 GB' },
  },
};

function setupStore() {
  const store = createAppStore();
  store.dispatch(dismissLocationPrompt());
  store.dispatch(
    setAuthSession({
      user: {
        id: 24,
        name: 'Ahmed K.',
        email: 'ahmed@sawi.ae',
        phone: '+971501234567',
        avatar_url: null,
        auth_provider: 'local',
        status: 'active',
        profile_completed: true,
      },
      accessToken: 'jwt-api-token',
      refreshToken: 'refresh-api-token',
    }),
  );
  store.dispatch(
    setUserProfile({
      id: 24,
      display_name: 'Ahmed K.',
      date_of_birth: '1995-03-10',
      emirate: 'Dubai',
      city: 'Dubai',
      area_name: 'Downtown',
      lat: 25.1972,
      lng: 55.2744,
      address_line1: 'Boulevard Plaza',
    }),
  );
  store.dispatch(
    setSelectedLocation({
      id: 'downtown-dubai',
      name: 'Downtown Dubai',
      city: 'Dubai',
      emirate: 'Dubai',
      country: 'United Arab Emirates',
      lat: 25.1972,
      lng: 55.2744,
    }),
  );
  return store;
}

describe('Listings APIs, Details Sheet, Search, and Filter/Sort flows', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    clearListingMediaCache();
    await setAppLanguage('en');
  });

  test('HomeScreen loads GET_LISTING, opens GET_LISTING_DETAILS sheet, calls CATEGORY_CHIP, and calls DELETE_LISTING / UPDATE_LISTING', async () => {
    mockGetApi.mockImplementation((url, config) => {
      if (url === `${GET_LISTING_DETAILS}/101`) {
        return Promise.resolve(LISTING_DETAILS_RESPONSE);
      }
      if (url === GET_CATEGORIES) {
        return Promise.resolve({
          success: true,
          data: {
            categories: [
              { id: 700, name: 'Cars', name_en: 'Cars', subcategories: [] },
              {
                id: 635,
                name: 'Electronics',
                name_en: 'Electronics',
                subcategories: [],
              },
              {
                id: 800,
                name: 'Fashion',
                name_en: 'Fashion',
                subcategories: [],
              },
            ],
          },
        });
      }
      if (url === CATEGORY_CHIP && config?.params?.category_id === '800') {
        return Promise.resolve({ listings: [], pagination: { total: 0 } });
      }
      if (url === CATEGORY_CHIP && config?.params?.category_id === '700') {
        return Promise.resolve({
          success: true,
          data: [
            {
              id: 202,
              title: '2022 Porsche Taycan',
              price: 395000,
              item_condition: 'used',
              category_id: 700,
              category_name: 'Cars',
              seller_id: 'sara-m',
              seller_name: 'Sara M.',
              images: ['/uploads/listings/taycan.webp'],
            },
          ],
        });
      }
      if (url === GET_LISTING) {
        return Promise.resolve(FEED_LISTINGS_RESPONSE);
      }
      return Promise.resolve({ success: true, data: null });
    });
    mockPutApi.mockResolvedValue({ success: true });
    mockDeleteApi.mockResolvedValue({ success: true });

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
      expect(mockGetApi).toHaveBeenCalledWith(GET_LISTING, {
        params: { lang: 'en' },
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
      expect(
        tree.root.findByProps({ children: 'iPhone 14 Pro Max 256GB' }),
      ).toBeTruthy();
      const feedImage = tree.root.findByProps({
        accessibilityLabel: 'iPhone 14 Pro Max 256GB',
      });
      expect(feedImage.props.source?.uri).toMatch(
        /\/uploads\/listings\/iphone-14\.webp$/,
      );

      // Tap for details -> calls GET_LISTING_DETAILS
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({
            accessibilityLabel: 'Tap for details iPhone 14 Pro Max 256GB',
          })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(`${GET_LISTING_DETAILS}/101`, {
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
      expect(
        tree.root.findByProps({ children: 'Listing Details' }),
      ).toBeTruthy();
      expect(
        tree.root.findByProps({
          children:
            'Well-maintained iPhone 14 Pro Max, single owner, box included.',
        }),
      ).toBeTruthy();
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Message' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Close' }).props.onPress();
      });

      // Click "+1" chip to expand remaining API categories and click Category Cars -> calls CATEGORY_CHIP with category_id 700
      expect(tree.root.findByProps({ accessibilityLabel: 'Category +1' })).toBeTruthy();
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Category +1' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Category Fashion' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Category Cars' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(CATEGORY_CHIP, {
        params: { category_id: '700', lang: 'en' },
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
      expect(
        tree.root.findByProps({ children: '2022 Porsche Taycan' }),
      ).toBeTruthy();

      // Click Fashion category which has 0 listings -> shows No Listings Available (no dummy data)
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Category Fashion' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'No Listings Available' }),
      ).toBeTruthy();
      expect(
        tree.root.findAllByProps({ children: '1984 Vintage Clock' }),
      ).toHaveLength(0);
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Show All Listings' }),
      ).toBeTruthy();

      // Own Profile -> Mark as sold (UPDATE_LISTING) & Delete listing (DELETE_LISTING)
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Profile tab' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Listing options for Wall Shelves',
          })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Mark as sold' })
          .props.onPress();
      });

      expect(mockPutApi).toHaveBeenCalledWith(
        `${UPDATE_LISTING}/own-1`,
        { status: 'sold' },
        { headers: { Authorization: 'Bearer jwt-api-token' } },
      );

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Listing options for Desk Plants',
          })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Delete listing' })
          .props.onPress();
      });

      expect(mockDeleteApi).toHaveBeenCalledWith(`${DELETE_LISTING}/own-2`, {
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('Search screen calls SEARCH and Filter modal calls FILTER_AND_SORT with params', async () => {
    mockGetApi.mockImplementation((url, config) => {
      if (url === FILTER_AND_SORT && config?.params?.sort_by === 'price_asc') {
        return Promise.resolve({
          success: true,
          data: [
            {
              id: 302,
              title: 'Wall Shelves',
              price: 400,
              item_condition: 'used',
              images: ['/uploads/listings/shelves.webp'],
            },
          ],
        });
      }
      if (url === SEARCH && config?.params?.search === 'iphone') {
        return Promise.resolve({
          success: true,
          data: [
            {
              id: 301,
              title: 'iPhone 13 Mini',
              price: 1800,
              item_condition: 'used',
              images: ['/uploads/listings/ip13.webp'],
            },
          ],
        });
      }
      if (url === SEARCH && config?.params?.search === 'Xyz123') {
        return Promise.resolve({ success: true, data: [] });
      }
      return Promise.resolve({ success: true, data: [] });
    });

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
      // Open Search screen from Home top bar
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search listings' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'RECENT SEARCHES' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'TRENDING NOW' })).toBeTruthy();

      // Type "iphone" -> shows Search for "iphone"
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search for anything...' })
          .props.onChangeText('iphone');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Search for "iphone"' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(SEARCH, {
        params: {
          search: 'iphone',
          sort_by: 'newest',
          emirate: 'Dubai',
        },
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
      expect(
        tree.root.findByProps({ children: 'iPhone 13 Mini' }),
      ).toBeTruthy();

      // Open Filter & Sort modal -> set Min 100, Max 500, Used, Price: Low to High -> Apply
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Open filters and sort' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Min' }).props.onChangeText('100');
        tree.root.findByProps({ accessibilityLabel: 'Max' }).props.onChangeText('500');
        tree.root.findByProps({ accessibilityLabel: 'Used' }).props.onPress();
        tree.root
          .findByProps({ accessibilityLabel: 'Price: Low to High' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Show 1 Results' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(FILTER_AND_SORT, {
        params: {
          search: 'iphone',
          min_price: '100',
          max_price: '500',
          item_condition: 'used',
          sort_by: 'price_asc',
          emirate: 'Dubai',
        },
        headers: { Authorization: 'Bearer jwt-api-token' },
      });
      expect(tree.root.findByProps({ children: 'Price: 100–500' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Wall Shelves' })).toBeTruthy();

      // Clear filters and search non-existent keyword -> No Results For "Xyz123"
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Clear All' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search for anything...' })
          .props.onChangeText('Xyz123');
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Search for "Xyz123"' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'No Results For "Xyz123"' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('CreatePostScreen uploads images via UPDATE_LISTING_IMAGE and submits exact CREATE_POST payload', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve({
          success: true,
          data: {
            categories: [
              {
                id: 635,
                name: 'Electronics',
                subcategories_count: 1,
                subcategories: [{ id: 636, name: 'Phones' }],
              },
            ],
          },
        });
      }
      if (url === `${GET_ATTRIBUTES}/635`) {
        return Promise.resolve({
          success: true,
          data: [
            {
              id: 1,
              field_name: 'brand',
              label: 'Brand',
              field_type: 'text',
              is_required: true,
            },
          ],
        });
      }
      return Promise.resolve({ success: true, data: [] });
    });

    mockLaunchImageLibrary.mockResolvedValueOnce({
      assets: [
        {
          uri: 'file:///tmp/upload-0.jpg',
          fileName: 'upload-0.jpg',
          type: 'image/jpeg',
        },
      ],
    });
    mockPostFormApi.mockResolvedValueOnce({
      success: true,
      data: {
        images: [
          '/uploads/listings/listing-u24-1796893121651-0-5e32084cef66f788.webp',
        ],
      },
    });
    mockPostApi.mockResolvedValueOnce({
      success: true,
      data: { id: 999 },
    });

    const store = setupStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <CreatePostScreen
              mode="dark"
              colors={authColors.dark}
              accessToken="jwt-api-token"
              selectedLocation={store.getState().auth.selectedLocation}
              profile={store.getState().auth.profile}
              onClose={jest.fn()}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Electronics' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select subcategory Phones' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Upload' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Choose from Gallery' })
          .props.onPress();
      });

      expect(mockPostFormApi).toHaveBeenCalledWith(
        UPDATE_LISTING_IMAGE,
        expect.anything(),
        { headers: { Authorization: 'Bearer jwt-api-token' } },
      );

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Title' })
          .props.onChangeText('iPhone 14 Pro Max 256GB');
        tree.root
          .findByProps({ accessibilityLabel: 'Price' })
          .props.onChangeText('3800');
        tree.root
          .findByProps({ accessibilityLabel: 'Brand' })
          .props.onChangeText('Apple');
        tree.root
          .findByProps({ accessibilityLabel: 'Description' })
          .props.onChangeText('Like new, with box and warranty');
      });

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Post' })
          .props.onPress();
      });

      expect(mockPostApi).toHaveBeenCalledWith(
        CREATE_POST,
        {
          category_id: 635,
          subcategory_id: 636,
          title: 'iPhone 14 Pro Max 256GB',
          description: 'Like new, with box and warranty',
          price: 3800,
          currency: 'AED',
          item_condition: 'used',
          location: 'Downtown Dubai',
          country: 'United Arab Emirates',
          emirate: 'Dubai',
          city: 'Dubai',
          area_name: 'Downtown Dubai',
          address: 'Boulevard Plaza',
          lat: 25.1972,
          lng: 55.2744,
          attributes: { brand: 'Apple' },
          images: [
            '/uploads/listings/listing-u24-1796893121651-0-5e32084cef66f788.webp',
          ],
        },
        { headers: { Authorization: 'Bearer jwt-api-token' } },
      );
      expect(
        tree.root.findByProps({ children: 'Your Listing Is Live!' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('HomeScreen resolves multi-image gallery horizontally like Instagram when listing has multiple images', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_LISTING) {
        return Promise.resolve({
          listings: [
            {
              id: 9,
              user_id: 12,
              category_id: 635,
              subcategory_id: 636,
              title: 'Tabbbb',
              description: 'Test upload 3',
              price: '123.00',
              currency: 'AED',
              item_condition: 'used',
              status: 'active',
              emirate: 'Abu Dhabi',
              city: 'Abu Dhabi',
              area_name: 'Dubai',
              primary_image:
                '/uploads/listings/listing-u12-1796905436140-0-f2678a19d6c95986.webp',
              seller_name: 'Ruby',
              seller_display_name: 'Ruby',
              seller_avatar:
                '/uploads/avatars/avatar-user-12-1796634210770-74dd2c3ab3d0.webp',
              category_name: 'Phones&Tablets',
              subcategory_name: 'iPhone',
            },
          ],
        });
      }
      if (url === `${GET_LISTING_DETAILS}/9`) {
        return Promise.resolve({
          success: true,
          data: {
            id: 9,
            title: 'Tabbbb',
            images: [
              '/uploads/listings/listing-u12-1796905436140-0-f2678a19d6c95986.webp',
              '/uploads/listings/listing-u12-1796905444164-0-012feca14d53e531.webp',
            ],
          },
        });
      }
      return Promise.resolve({ success: true, data: null });
    });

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
      expect(tree.root.findByProps({ children: 'Ruby' })).toBeTruthy();
      expect(tree.root.findByProps({ children: '1/2' })).toBeTruthy();
      const firstFeedImage = tree.root.findByProps({
        accessibilityLabel: 'Tabbbb (1/2)',
      });
      expect(firstFeedImage.props.resizeMode).toBe('contain');
      const gallery = tree.root.findByProps({
        accessibilityLabel: 'Tabbbb media gallery',
      });
      expect(gallery.props.horizontal).toBe(true);
      expect(gallery.props.data).toHaveLength(2);

      // Swipe horizontally to second image -> counter updates to 2/2
      await ReactTestRenderer.act(async () => {
        gallery.props.onMomentumScrollEnd({
          nativeEvent: { contentOffset: { x: 390 } },
        });
      });
      expect(tree.root.findByProps({ children: '2/2' })).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('HomeScreen plays backend-returned video without controls and uses contain resizeMode', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_LISTING) {
        return Promise.resolve({
          listings: [
            {
              id: 12,
              user_id: 12,
              category_id: 635,
              subcategory_id: 639,
              title: 'Hello9',
              description: 'Testy',
              price: '122.00',
              currency: 'AED',
              item_condition: 'used',
              status: 'active',
              primary_image:
                '/uploads/listings/listing-u12-1796970555917-0-f8f28b2de5f90355.webp',
              video_url: '/uploads/listings/listing-u12-clip.mp4',
              seller_name: 'Ruby',
              category_name: 'Phones&Tablets',
              subcategory_name: 'exampler',
            },
          ],
        });
      }
      if (url === `${GET_LISTING_DETAILS}/12`) {
        return Promise.resolve({
          success: true,
          data: {
            id: 12,
            title: 'Hello9',
            images: [
              {
                id: 13,
                image_url:
                  '/uploads/listings/listing-u12-1796970555917-0-f8f28b2de5f90355.webp',
              },
            ],
            video_url: '/uploads/listings/listing-u12-clip.mp4',
          },
        });
      }
      return Promise.resolve({ success: true, data: null });
    });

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
      const feedImage = tree.root.findByProps({
        accessibilityLabel: 'Hello9 (1/2)',
      });
      expect(feedImage.props.resizeMode).toBe('contain');

      const gallery = tree.root.findByProps({
        accessibilityLabel: 'Hello9 media gallery',
      });
      await ReactTestRenderer.act(async () => {
        gallery.props.onMomentumScrollEnd({
          nativeEvent: { contentOffset: { x: 390 } },
        });
      });

      const feedVideo = tree.root.findByProps({
        testID: 'listing-media-video',
      });
      expect(feedVideo.props.controls).toBe(false);
      expect(feedVideo.props.resizeMode).toBe('contain');
      expect(feedVideo.props.paused).toBe(false);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('HomeScreen puts primary_image first and plays images & videos from GET_LISTING images array', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_LISTING) {
        return Promise.resolve({
          listings: [
            {
              id: 5,
              user_id: 24,
              category_id: 635,
              subcategory_id: 636,
              title: 'iPhone 15 Pro Max 256GB',
              description: 'Like new, with box and warranty',
              price: '3800.00',
              currency: 'AED',
              item_condition: 'used',
              status: 'active',
              primary_image:
                '/uploads/listings/listing-u24-primary.webp',
              seller_name: 'Kishore Kishore 123',
              category_name: 'Phones&Tablets',
              subcategory_name: 'iPhone',
              images: [
                {
                  id: 17,
                  image_url: '/uploads/listings/listing-u24-clip.mp4',
                  display_order: 3,
                  is_primary: 0,
                },
                {
                  id: 15,
                  image_url: '/uploads/listings/listing-u24-primary.webp',
                  display_order: 1,
                  is_primary: 1,
                },
                {
                  id: 16,
                  image_url: '/uploads/listings/listing-u24-second.webp',
                  display_order: 2,
                  is_primary: 0,
                },
              ],
            },
          ],
        });
      }
      return Promise.resolve({ success: true, data: null });
    });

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
      expect(tree.root.findByProps({ children: '1/3' })).toBeTruthy();
      const gallery = tree.root.findByProps({
        accessibilityLabel: 'iPhone 15 Pro Max 256GB media gallery',
      });
      expect(gallery.props.data).toHaveLength(3);
      expect(gallery.props.data[0].type).toBe('image');
      expect(gallery.props.data[0].uri).toContain('listing-u24-primary.webp');
      expect(gallery.props.data[1].type).toBe('image');
      expect(gallery.props.data[1].uri).toContain('listing-u24-second.webp');
      expect(gallery.props.data[2].type).toBe('video');
      expect(gallery.props.data[2].uri).toContain('listing-u24-clip.mp4');

      // Swipe to slide 3/3 (video) -> starts playing without controls
      const videoOffset = gallery.props.getItemLayout(null, 2).offset;
      await ReactTestRenderer.act(async () => {
        gallery.props.onMomentumScrollEnd({
          nativeEvent: { contentOffset: { x: videoOffset } },
        });
      });
      expect(tree.root.findByProps({ children: '3/3' })).toBeTruthy();
      const feedVideo = tree.root.findByProps({
        testID: 'listing-media-video',
      });
      expect(feedVideo.props.paused).toBe(false);
      expect(feedVideo.props.controls).toBe(false);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
