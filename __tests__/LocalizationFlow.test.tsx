import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

jest.mock('../src/assets/auth/waves-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/waves-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-light.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/logo-dark.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/mail.svg', () => 'SvgMock');
jest.mock('../src/assets/auth/lock.svg', () => 'SvgMock');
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

const mockGetApi = jest.fn();

jest.mock('../src/services/api/Client', () => ({
  getApi: (url: string, config?: unknown) => mockGetApi(url, config),
  postApi: jest.fn(),
  putApi: jest.fn(),
  patchApi: jest.fn(),
  postFormApi: jest.fn(),
  setAuthToken: jest.fn(),
}));

import LoginScreen from '../src/screens/LoginScreen';
import HomeScreen from '../src/screens/HomeScreen';
import { setAppLanguage } from '../src/i18n';
import { GET_CATEGORIES } from '../src/services/api/EndPoint';
import { createAppStore } from '../src/store';
import { dismissLocationPrompt } from '../src/store/authSlice';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

const SAMPLE_CATEGORIES_API = {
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

function renderWithStore(element: React.ReactElement, store = createAppStore()) {
  return ReactTestRenderer.create(
    <Provider store={store}>
      <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
        {element}
      </SafeAreaProvider>
    </Provider>,
  );
}

describe('Arabic & English localization flow', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    await setAppLanguage('en');
  });

  afterEach(async () => {
    await setAppLanguage('en');
  });

  test('switches LoginScreen static copy and validation messages to Arabic', async () => {
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithStore(<LoginScreen />, store);
    });

    try {
      expect(tree.root.findByProps({ children: 'Welcome Back' })).toBeTruthy();
      expect(tree.root.findByProps({ label: 'Login' })).toBeTruthy();

      // Switch to Arabic
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Switch language to Arabic' })
          .props.onPress();
      });

      expect(store.getState().auth.language).toBe('ar');
      expect(tree.root.findByProps({ children: 'مرحباً بعودتك' })).toBeTruthy();
      expect(tree.root.findByProps({ label: 'تسجيل الدخول' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'تذكرني' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'نسيت كلمة المرور' })).toBeTruthy();
      expect(
        tree.root.findByProps({ label: 'المتابعة باستخدام Google' }),
      ).toBeTruthy();

      // Trigger validation in Arabic
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ label: 'تسجيل الدخول' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({
          children: 'يرجى إدخال عنوان بريدك الإلكتروني.',
        }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });

  test('switches HomeScreen and API Categories dynamic fields (name_ar) to Arabic and back to English', async () => {
    mockGetApi.mockImplementation(url => {
      if (url === GET_CATEGORIES) {
        return Promise.resolve(SAMPLE_CATEGORIES_API);
      }
      return Promise.resolve({ success: true, data: null });
    });

    const store = createAppStore();
    store.dispatch(dismissLocationPrompt());
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = renderWithStore(<HomeScreen />, store);
    });

    try {
      // Switch to Profile tab, open Settings, and choose Arabic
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

      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Switch language to Arabic' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'الإعدادات' })).toBeTruthy();
      expect(tree.root.findByProps({ label: 'تسجيل الخروج' })).toBeTruthy();

      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'رجوع' })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'الرئيسية' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'الفئات' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'الرسائل' })).toBeTruthy();

      // Switch to Home tab -> feed items localized in Arabic
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Home tab' })
          .props.onPress();
      });
      expect(
        tree.root.findByProps({ children: 'ساعة كلاسيكية 1984' }),
      ).toBeTruthy();
      expect(
        tree.root.findAllByProps({ children: 'اضغط للتفاصيل' }).length,
      ).toBeGreaterThan(0);

      // Open Categories tab -> dynamic API names rendered in Arabic
      await ReactTestRenderer.act(async () => {
        await tree.root
          .findByProps({ accessibilityLabel: 'Categories tab' })
          .props.onPress();
      });

      expect(mockGetApi).toHaveBeenCalledWith(GET_CATEGORIES, {
        params: { lang: 'ar' },
      });
      expect(
        tree.root.findByProps({ children: 'الهواتف والأجهزة اللوحية' }),
      ).toBeTruthy();
      expect(tree.root.findByProps({ children: 'إلكترونيات-1' })).toBeTruthy();

      // Open Phones&Tablets in Arabic -> Arabic subcategory names
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({
            accessibilityLabel: 'Category الهواتف والأجهزة اللوحية',
          })
          .props.onPress();
      });

      expect(tree.root.findByProps({ children: 'ايفون' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'قرص' })).toBeTruthy();
      expect(tree.root.findByProps({ children: 'المثال' })).toBeTruthy();

      // Open iPhone -> Arabic empty state copy
      await ReactTestRenderer.act(async () => {
        tree.root
          .findByProps({ accessibilityLabel: 'Subcategory ايفون' })
          .props.onPress();
      });

      expect(
        tree.root.findByProps({
          children: 'لا توجد إعلانات في ايفون بعد',
        }),
      ).toBeTruthy();
      expect(
        tree.root.findByProps({ children: 'تصفح فئات أخرى' }),
      ).toBeTruthy();
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
