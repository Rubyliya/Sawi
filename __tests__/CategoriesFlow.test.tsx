import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');

const mockGetApi = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: jest.fn(),
  putApi: jest.fn(),
  patchApi: jest.fn(),
  postFormApi: jest.fn(),
  setAuthToken: jest.fn(),
}));

import HomeScreen from '../src/screens/HomeScreen';
import {
  CATEGORY_CHIP,
  GET_CATEGORIES,
} from '../src/services/api/EndPoint';
import { resolveCategoryImageUri } from '../src/services/api/CategoryApi';
import { createAppStore } from '../src/store';
import { dismissLocationPrompt, setAuthSession } from '../src/store/authSlice';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const SAMPLE_USER_CATEGORIES_RESPONSE = {
  success: true,
  data: {
    language: 'en',
    total_categories: 2,
    categories: [
      {
        id: 635,
        name_en: 'Phones&Tablets',
        name_ar: 'الهواتف والأجهزة اللوحية',
        name: 'Phones&Tablets',
        slug: 'phones-tablets',
        image_url: '/uploads/categories/categorie-69468a7780af8acde080.webp',
        listings_count: 0,
        subcategories_count: 3,
        subcategories: [
          {
            id: 636,
            name_en: 'iPhone',
            name_ar: 'ايفون',
            name: 'iPhone',
            slug: 'iphone',
            image_url: '/uploads/categories/categorie-69468a7780af8acde080.webp',
            listings_count: 0,
          },
          {
            id: 637,
            name_en: 'tablet',
            name_ar: 'قرص',
            name: 'tablet',
            slug: 'tablet',
            image_url: '/uploads/categories/categorie-9d2bcb204539507ffc1c.webp',
            listings_count: 0,
          },
          {
            id: 639,
            name_en: 'exampler',
            name_ar: 'المثال',
            name: 'exampler',
            slug: 'exampler',
            image_url: '/uploads/categories/categorie-5e32084cef66f7885a0c.webp',
            listings_count: 0,
          },
        ],
      },
      {
        id: 638,
        name_en: 'Electronics-1',
        name_ar: 'إلكترونيات-1',
        name: 'Electronics-1',
        slug: 'electronics-1',
        image_url: '/uploads/categories/categorie-69468a7780af8acde080.webp',
        listings_count: 0,
        subcategories_count: 0,
        subcategories: [],
      },
    ],
  },
  message: 'User categories retrieved successfully',
};

const POPULATED_CATEGORIES_RESPONSE = {
  success: true,
  data: {
    language: 'en',
    total_categories: 2,
    categories: [
      {
        id: 1,
        name: 'Electronics',
        slug: 'electronics',
        image_url: '/uploads/categories/electronics.webp',
        listings_count: 5832,
        subcategories_count: 2,
        subcategories: [
          {
            id: 11,
            name: 'Clocks & Lamps',
            slug: 'clocks-lamps',
            image_url: '/uploads/categories/clocks.webp',
            listings_count: 1204,
          },
          {
            id: 12,
            name: 'Cameras',
            slug: 'cameras',
            image_url: '/uploads/categories/cameras.webp',
            listings_count: 0,
          },
        ],
      },
      {
        id: 2,
        name: 'Cars',
        slug: 'cars',
        image_url: '/uploads/categories/cars.webp',
        listings_count: 2140,
        subcategories_count: 0,
        subcategories: [],
      },
    ],
  },
  message: 'User categories retrieved successfully',
};

function renderHome(store = createAppStore()) {
  store.dispatch(dismissLocationPrompt());
  return ReactTestRenderer.create(
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        <HomeScreen />
      </SafeAreaProvider>
    </Provider>,
  );
}

describe('Categories API & UI flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resolves relative category image paths against base origin', () => {
    expect(
      resolveCategoryImageUri(
        '/uploads/categories/categorie-69468a7780af8acde080.webp',
      ),
    ).toMatch(/\/uploads\/categories\/categorie-69468a7780af8acde080\.webp$/);
    expect(resolveCategoryImageUri('https://cdn.example.com/a.webp')).toBe(
      'https://cdn.example.com/a.webp',
    );
    expect(resolveCategoryImageUri(null)).toBeNull();
  });

  test('fetches categories from GET_CATEGORIES and handles subcategories + empty states from API response', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(SAMPLE_USER_CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: null });
    });

    const store = createAppStore();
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
        accessToken: 'jwt-cat-token',
        refreshToken: 'refresh-cat-token',
      }),
    );

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = renderHome(store);
    });

    try {
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(GET_CATEGORIES, {
        params: { lang: 'en' },
        headers: { Authorization: 'Bearer jwt-cat-token' },
      });

      expect(
        tree.root.findByProps({ children: 'Phones&Tablets' }),
      ).toBeTruthy();
      expect(
        tree.root.findByProps({ children: 'Electronics-1' }),
      ).toBeTruthy();
      expect(
        tree.root.findAll(
          node =>
            String(node.type) === 'Text' &&
            node.props.children === '0 listings',
        ).length,
      ).toBe(2);

      // Tap Phones&Tablets -> displays iPhone, tablet, exampler subcategories
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Category Phones&Tablets' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'iPhone' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'tablet' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'exampler' })).toBeTruthy();

      // Tap iPhone (listings_count: 0) -> displays empty state & returns to Phones&Tablets subcategories
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Subcategory iPhone' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'No Listings In iPhone Yet' }),
      ).toBeTruthy();
      expect(
        tree.root.findByProps({
          children:
            'Be the first to post here, or check out other Phones&Tablets categories.',
        }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Browse Other Categories' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'tablet' })).toBeTruthy();

      // Back to root Categories grid -> tap Electronics-1 (0 subcategories) -> empty state -> Browse returns to root
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Back to categories' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Category Electronics-1' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'No Listings In Electronics-1 Yet' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Browse Other Categories' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ accessibilityLabel: 'Categories grid' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('renders populated listings grid and supports search filtering when listings_count > 0', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(POPULATED_CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: null });
    });

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = renderHome();
    });

    try {
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: '5,832 listings' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Category Electronics' })
          .props.onPress();
      });

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Subcategory Clocks & Lamps' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'Wall Shelves' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'AED 400' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'Desk Lamp' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Toggle category search' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Search category listings' })
          .props.onChangeText('Lamp');
      });

      expect(tree.root.findByProps({ children: 'Desk Lamp' })).toBeTruthy();
      expect(tree.root.findAllByProps({ children: 'Wall Shelves' })).toHaveLength(
        0,
      );

      // Re-tap Categories tab resets back to root grid
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ accessibilityLabel: 'Categories grid' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('shows error state and retries fetching categories when API fails', async () => {
    let shouldFailCategories = false;
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        if (shouldFailCategories) {
          shouldFailCategories = false;
          return Promise.reject(new Error('Network Error'));
        }
        return Promise.resolve(SAMPLE_USER_CATEGORIES_RESPONSE);
      }
      return Promise.resolve({ success: true, data: null });
    });

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = renderHome();
    });

    try {
      shouldFailCategories = true;
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Unable to Load Categories' }),
      ).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Retry loading categories' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({ children: 'Phones&Tablets' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('shows loader while fetching listings in categories -> subcategories -> listing flow', async () => {
    let resolveListings!: (val: unknown) => void;
    const pendingListingsPromise = new Promise(resolve => {
      resolveListings = resolve;
    });

    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(SAMPLE_USER_CATEGORIES_RESPONSE);
      }
      if (url === CATEGORY_CHIP) {
        return pendingListingsPromise;
      }
      return Promise.resolve({ success: true, data: null });
    });

    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = renderHome();
    });

    try {
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Category Phones&Tablets' })
          .props.onPress();
      });
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Subcategory iPhone' })
          .props.onPress();
      });

      // Loader shown while category listings request is pending
      expect(tree.root.findAllByType(ActivityIndicator).length).toBeGreaterThan(
        0,
      );
      expect(
        tree.root.findAllByProps({ children: 'No Listings In iPhone Yet' }),
      ).toHaveLength(0);

      await ReactTestRenderer.act(async () => {
        resolveListings({ listings: [] });
        await pendingListingsPromise;
      });

      expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(0);
      expect(
        tree.root.findByProps({ children: 'No Listings In iPhone Yet' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
