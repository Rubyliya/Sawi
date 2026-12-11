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
const mockLaunchImageLibrary = jest.fn();
const mockLaunchCamera = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: jest.fn(),
  putApi: jest.fn(),
  patchApi: jest.fn(),
  postFormApi: jest.fn(),
  setAuthToken: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockLaunchImageLibrary(...args),
  launchCamera: (...args: unknown[]) => mockLaunchCamera(...args),
}));

import HomeScreen from '../src/screens/HomeScreen';
import CreatePostScreen from '../src/screens/CreatePostScreen';
import {
  GET_ATTRIBUTES,
  GET_CATEGORIES,
} from '../src/services/api/EndPoint';
import { getCategoryAttributes } from '../src/services/api/CategoryApi';
import { setAppLanguage } from '../src/i18n';
import { createAppStore } from '../src/store';
import {
  dismissLocationPrompt,
  setAuthSession,
  setSelectedLocation,
} from '../src/store/authSlice';
import { authColors } from '../src/theme';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const CATEGORIES_RESPONSE = {
  success: true,
  data: {
    language: 'en',
    total_categories: 2,
    categories: [
      {
        id: 635,
        name_en: 'Phones & Tablets',
        name_ar: 'الهواتف والأجهزة اللوحية',
        name: 'Phones & Tablets',
        slug: 'phones-tablets',
        image_url: '/uploads/categories/phones.webp',
        listings_count: 12,
        subcategories_count: 2,
        subcategories: [
          {
            id: 636,
            name_en: 'iPhone',
            name_ar: 'ايفون',
            name: 'iPhone',
            slug: 'iphone',
            image_url: '/uploads/categories/iphone.webp',
            listings_count: 8,
          },
          {
            id: 637,
            name_en: 'Tablet',
            name_ar: 'تابلت',
            name: 'Tablet',
            slug: 'tablet',
            image_url: '/uploads/categories/tablet.webp',
            listings_count: 4,
          },
        ],
      },
      {
        id: 638,
        name_en: 'Accessories',
        name_ar: 'إكسسوارات',
        name: 'Accessories',
        slug: 'accessories',
        image_url: '/uploads/categories/acc.webp',
        listings_count: 0,
        subcategories_count: 0,
        subcategories: [],
      },
    ],
  },
  message: 'User categories retrieved successfully',
};

const ALL_TYPES_ATTRIBUTES_RESPONSE = {
  success: true,
  data: [
    {
      id: 18,
      category_id: 636,
      field_name: 'brand',
      label: 'Brand',
      label_en: 'Brand',
      label_ar: 'العلامة التجارية',
      field_type: 'select',
      is_required: true,
      placeholder: null,
      unit: null,
      options: [
        { id: 28, value_en: 'Apple', value_ar: 'أبل', value: 'Apple' },
        { id: 29, value_en: 'Samsung', value_ar: 'سامسونج', value: 'Samsung' },
      ],
    },
    {
      id: 19,
      category_id: 636,
      field_name: 'model',
      label: 'Model',
      label_en: 'Model',
      label_ar: 'الموديل',
      field_type: 'text',
      is_required: true,
      placeholder: 'iPhone 15',
      unit: null,
      options: [],
    },
    {
      id: 20,
      category_id: 636,
      field_name: 'mileage',
      label: 'Mileage',
      label_en: 'Mileage',
      label_ar: 'المسافة المقطوعة',
      field_type: 'number',
      is_required: true,
      placeholder: '45000',
      unit: 'km',
      options: [],
    },
    {
      id: 21,
      category_id: 636,
      field_name: 'transmission',
      label: 'Transmission',
      label_en: 'Transmission',
      label_ar: 'ناقل الحركة',
      field_type: 'radio',
      is_required: true,
      placeholder: null,
      unit: null,
      options: [
        {
          id: 30,
          value_en: 'Automatic',
          value_ar: 'أوتوماتيك',
          value: 'Automatic',
        },
        { id: 31, value_en: 'Manual', value_ar: 'يدوي', value: 'Manual' },
      ],
    },
    {
      id: 22,
      category_id: 636,
      field_name: 'warranty',
      label: 'Warranty',
      label_en: 'Warranty',
      label_ar: 'الضمان',
      field_type: 'boolean',
      is_required: false,
      placeholder: null,
      unit: null,
      options: [],
    },
    {
      id: 23,
      category_id: 636,
      field_name: 'features',
      label: 'Features',
      label_en: 'Features',
      label_ar: 'المميزات',
      field_type: 'multiselect',
      is_required: false,
      placeholder: null,
      unit: null,
      options: [
        { id: 40, value_en: 'GPS', value_ar: 'جي بي اس', value: 'GPS' },
        { id: 41, value_en: 'ABS', value_ar: 'مانع انغلاق', value: 'ABS' },
      ],
    },
  ],
  message: 'Category attributes retrieved successfully',
};

function setupStore() {
  const store = createAppStore();
  store.dispatch(dismissLocationPrompt());
  store.dispatch(
    setAuthSession({
      user: {
        id: 1,
        name: 'Test User',
        email: 'test@sawi.ae',
        phone: null,
        avatar_url: null,
        auth_provider: 'local',
        status: 'active',
        profile_completed: true,
      },
      accessToken: 'jwt-post-token',
      refreshToken: 'refresh-post-token',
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

describe('Create Post flow & Category Attributes API', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await setAppLanguage('en');
  });

  test('getCategoryAttributes calls /listings/attributes/:categoryId with optional subcategory_id', async () => {
    mockGetApi.mockResolvedValue(ALL_TYPES_ATTRIBUTES_RESPONSE);

    await getCategoryAttributes(615, 616, 'tok-123');
    expect(mockGetApi).toHaveBeenCalledWith(`${GET_ATTRIBUTES}/615`, {
      params: { subcategory_id: 616 },
      headers: { Authorization: 'Bearer tok-123' },
    });

    await getCategoryAttributes(638, null, 'tok-123');
    expect(mockGetApi).toHaveBeenCalledWith(`${GET_ATTRIBUTES}/638`, {
      headers: { Authorization: 'Bearer tok-123' },
    });
  });

  test('launches Create Post flow from HomeScreen + button and handles leave confirmation modal', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: [] });
    });

    const store = setupStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <HomeScreen />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Create listing' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'What Are You Selling?' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Step 1 of 4' })).toBeTruthy();
      expect(
        tree.root.findByProps({ children: '2 subcategories' }),
      ).toBeTruthy();

      // Select category -> Step 2
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Phones & Tablets' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Choose A Subcategory' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Step 2 of 4' })).toBeTruthy();

      // Press close (X) -> shows Leave Without Posting? modal
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Close new post' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Leave Without Posting?' }),
      ).toBeTruthy();

      // Cancel keeps user in flow
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Cancel' }).props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Choose A Subcategory' }),
      ).toBeTruthy();

      // Press close (X) -> Yes returns to HomeScreen
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Close new post' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Yes' }).props.onPress();
      });

      expect(
        tree.root.findByProps({ accessibilityLabel: 'Create listing' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('completes full posting flow with all dynamic attribute field types, validation, and payload formatting', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(CATEGORIES_RESPONSE);
      }
      if (url === `${GET_ATTRIBUTES}/635`) {
        return Promise.resolve(ALL_TYPES_ATTRIBUTES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: [] });
    });

    mockLaunchImageLibrary.mockResolvedValueOnce({
      assets: [
        {
          uri: 'file:///tmp/photo-1.jpg',
          fileName: 'photo-1.jpg',
          type: 'image/jpeg',
        },
      ],
    });

    const onSubmitListing = jest.fn();
    const onClose = jest.fn();
    const store = setupStore();

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <CreatePostScreen
              mode="dark"
              colors={authColors.dark}
              accessToken="jwt-post-token"
              selectedLocation={store.getState().auth.selectedLocation}
              onClose={onClose}
              onSubmitListing={onSubmitListing}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      // Step 1 -> Step 2 -> Step 3
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Phones & Tablets' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select subcategory iPhone' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(`${GET_ATTRIBUTES}/635`, {
        params: { subcategory_id: '636' },
        headers: { Authorization: 'Bearer jwt-post-token' },
      });

      expect(tree.root.findByProps({ children: 'Add Photos' })).toBeTruthy();
      expect(
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.disabled,
      ).toBe(true);

      // Upload photo
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Upload' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Choose from Gallery' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: '1 of 15 photos' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Cover' })).toBeTruthy();

      // Advance to Step 4 (Item Details)
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Item Details' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'km' })).toBeTruthy();

      // Fill core fields
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Title' })
          .props.onChangeText('iPhone 15 Pro');
        tree.root
          .findByProps({ accessibilityLabel: 'Price' })
          .props.onChangeText('4200');
        tree.root
          .findByProps({ accessibilityLabel: 'Description' })
          .props.onChangeText('Mint condition, boxed.');
      });

      // Attempt submit with missing required dynamic attributes -> blocks!
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'Please provide Brand.' }),
      ).toBeTruthy();

      // Fill all dynamic attributes
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Brand' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select Apple' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Model' })
          .props.onChangeText('iPhone 15');
        tree.root
          .findByProps({ accessibilityLabel: 'Mileage' })
          .props.onChangeText('45000');
        tree.root
          .findByProps({ accessibilityLabel: 'Transmission Automatic' })
          .props.onPress();
        tree.root
          .findByProps({ accessibilityLabel: 'Warranty' })
          .props.onValueChange(true);
        tree.root
          .findByProps({
            accessibilityRole: 'checkbox',
            accessibilityLabel: 'Features GPS',
          })
          .props.onPress();
        tree.root
          .findByProps({
            accessibilityRole: 'checkbox',
            accessibilityLabel: 'Features ABS',
          })
          .props.onPress();
      });

      // Advance to Preview
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Preview · 1/1' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'iPhone 15 Pro' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'AED 4,200' })).toBeTruthy();
      expect(tree.root.findByProps({ children: '45000 km' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'GPS, ABS' })).toBeTruthy();

      // Publish listing
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Post' }).props.onPress();
      });

      expect(onSubmitListing).toHaveBeenCalledTimes(1);
      expect(onSubmitListing).toHaveBeenCalledWith(
        expect.objectContaining({
          category_id: 635,
          subcategory_id: 636,
          title: 'iPhone 15 Pro',
          condition: 'used',
          price: 4200,
          attributes: {
            brand: 'Apple',
            model: 'iPhone 15',
            mileage: 45000,
            transmission: 'Automatic',
            warranty: true,
            features: ['GPS', 'ABS'],
          },
        }),
      );

      expect(
        tree.root.findByProps({ children: 'Your Listing Is Live!' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Add Another Post' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'What Are You Selling?' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Step 1 of 4' })).toBeTruthy();

      // Test category with 0 subcategories and empty attributes []
      mockGetApi.mockImplementation(url => {
        if (url === GET_CATEGORIES) {
          return Promise.resolve(CATEGORIES_RESPONSE);
        }
        return Promise.resolve({ success: true, data: [] });
      });
      mockLaunchImageLibrary.mockResolvedValueOnce({
        assets: [{ uri: 'file:///tmp/photo-empty.jpg' }],
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Accessories' })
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
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Title' })
          .props.onChangeText('Phone Case');
        tree.root
          .findByProps({ accessibilityLabel: 'Price' })
          .props.onChangeText('50');
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Post' }).props.onPress();
      });

      expect(onSubmitListing).toHaveBeenLastCalledWith(
        expect.objectContaining({
          category_id: 638,
          subcategory_id: null,
          title: 'Phone Case',
          price: 50,
          attributes: {},
        }),
      );

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Back to Home' })
          .props.onPress();
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('post preview screen allows horizontal swipe across multiple uploaded images', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: [] });
    });

    mockLaunchImageLibrary.mockResolvedValueOnce({
      assets: [
        {
          uri: 'file:///tmp/preview-1.jpg',
          fileName: 'preview-1.jpg',
          type: 'image/jpeg',
        },
        {
          uri: 'file:///tmp/preview-2.jpg',
          fileName: 'preview-2.jpg',
          type: 'image/jpeg',
        },
      ],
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
              accessToken="jwt-post-token"
              selectedLocation={store.getState().auth.selectedLocation}
              onClose={jest.fn()}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Accessories' })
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
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Title' })
          .props.onChangeText('Multi Photo Item');
        tree.root
          .findByProps({ accessibilityLabel: 'Price' })
          .props.onChangeText('250');
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Preview · 1/2' })).toBeTruthy();
      const firstPreviewImg = tree.root.findByProps({
        accessibilityLabel: 'Multi Photo Item (1/2)',
      });
      expect(firstPreviewImg.props.resizeMode).toBe('contain');
      const gallery = tree.root.findByProps({
        accessibilityLabel: 'Multi Photo Item media gallery',
      });
      expect(gallery.props.horizontal).toBe(true);
      expect(gallery.props.data).toHaveLength(2);

      const secondSlideOffset = gallery.props.getItemLayout(null, 1).offset;
      await ReactTestRenderer.act(async () => {
        gallery.props.onMomentumScrollEnd({
          nativeEvent: { contentOffset: { x: secondSlideOffset } },
        });
      });
      expect(tree.root.findByProps({ children: 'Preview · 2/2' })).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('post preview plays uploaded video inline when swiped into view', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: [] });
    });

    mockLaunchImageLibrary
      .mockResolvedValueOnce({
        assets: [
          {
            uri: 'file:///tmp/preview-cover.jpg',
            fileName: 'preview-cover.jpg',
            type: 'image/jpeg',
          },
        ],
      })
      .mockResolvedValueOnce({
        assets: [
          {
            uri: 'file:///tmp/preview-clip.mp4',
            fileName: 'preview-clip.mp4',
            type: 'video/mp4',
          },
        ],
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
              accessToken="jwt-post-token"
              selectedLocation={store.getState().auth.selectedLocation}
              onClose={jest.fn()}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category Accessories' })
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
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Add video' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Choose from Gallery' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Title' })
          .props.onChangeText('Video Item');
        tree.root
          .findByProps({ accessibilityLabel: 'Price' })
          .props.onChangeText('400');
      });
      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'Next' }).props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Preview · 1/2' })).toBeTruthy();
      const gallery = tree.root.findByProps({
        accessibilityLabel: 'Video Item media gallery',
      });
      expect(gallery.props.data).toHaveLength(2);

      const videoBeforeSwipe = tree.root.findByProps({
        testID: 'listing-media-video',
      });
      expect(videoBeforeSwipe.props.accessibilityLabel).toBe(
        'Video Item video (2/2)',
      );
      expect(videoBeforeSwipe.props.source).toEqual({
        uri: 'file:///tmp/preview-clip.mp4',
      });
      expect(videoBeforeSwipe.props.resizeMode).toBe('contain');
      expect(videoBeforeSwipe.props.controls).toBe(false);
      expect(videoBeforeSwipe.props.repeat).toBe(true);
      expect(videoBeforeSwipe.props.paused).toBe(true);

      const videoOffset = gallery.props.getItemLayout(null, 1).offset;
      await ReactTestRenderer.act(async () => {
        gallery.props.onMomentumScrollEnd({
          nativeEvent: { contentOffset: { x: videoOffset } },
        });
      });
      expect(tree.root.findByProps({ children: 'Preview · 2/2' })).toBeTruthy();

      const videoAfterSwipe = tree.root.findByProps({
        testID: 'listing-media-video',
      });
      expect(videoAfterSwipe.props.paused).toBe(false);
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('skips subcategory when category has none, handles empty attributes [], and sends value_en when UI shows Arabic value', async () => {
    await setAppLanguage('ar');
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(CATEGORIES_RESPONSE);
      }
      if (url === `${GET_ATTRIBUTES}/638`) {
        return Promise.resolve({
          success: true,
          data: [
            {
              id: 50,
              category_id: 638,
              field_name: 'brand',
              label: 'العلامة التجارية',
              label_en: 'Brand',
              label_ar: 'العلامة التجارية',
              field_type: 'select',
              is_required: true,
              placeholder: null,
              unit: null,
              options: [
                { id: 28, value_en: 'Apple', value_ar: 'أبل', value: 'أبل' },
              ],
            },
          ],
          message: 'ok',
        });
      }
      return Promise.resolve({ success: true, data: [] });
    });

    mockLaunchImageLibrary.mockResolvedValueOnce({
      assets: [{ uri: 'file:///tmp/photo-ar.jpg' }],
    });

    const onSubmitListing = jest.fn();
    const store = setupStore();

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <CreatePostScreen
              mode="light"
              colors={authColors.light}
              accessToken="jwt-ar-token"
              selectedLocation={store.getState().auth.selectedLocation}
              onClose={jest.fn()}
              onSubmitListing={onSubmitListing}
            />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      // Category with 0 subcategories skips Step 2 -> Step 3
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select category إكسسوارات' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'إضافة الصور' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root.findByProps({ accessibilityLabel: 'رفع' }).props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'اختيار من المعرض' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'التالي' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ accessibilityLabel: 'العلامة التجارية' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'العنوان' })
          .props.onChangeText('شاحن أصلي');
        tree.root
          .findByProps({ accessibilityLabel: 'السعر' })
          .props.onChangeText('120');
      });

      // Select Arabic option "أبل" -> sends value_en "Apple"
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'العلامة التجارية' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Select أبل' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'التالي' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'نشر' })
          .props.onPress();
      });

      expect(onSubmitListing).toHaveBeenCalledWith(
        expect.objectContaining({
          category_id: 638,
          subcategory_id: null,
          attributes: {
            brand: 'Apple',
          },
        }),
      );
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
