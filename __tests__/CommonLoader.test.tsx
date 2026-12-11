import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Modal } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

const mockAxiosGet = jest.fn();
const mockAxiosPost = jest.fn();
const mockAxiosPatch = jest.fn();

jest.mock('axios', () => ({
  create: () => ({
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
    get: (...args: unknown[]) => mockAxiosGet(...args),
    post: (...args: unknown[]) => mockAxiosPost(...args),
    put: jest.fn(),
    patch: (...args: unknown[]) => mockAxiosPatch(...args),
    delete: jest.fn(),
  }),
}));

import '../src/i18n';
import AppLoaderModal from '../src/components/AppLoaderModal';
import { googleSignIn, login } from '../src/services/api/AuthApi';
import { getCategories, getCategoryAttributes } from '../src/services/api/CategoryApi';
import {
  createListing,
  getListingDetails,
  getListingsByCategory,
  uploadListingImages,
} from '../src/services/api/ListingApi';
import {
  checkNeedsProfileSetup,
  getProfile,
  updateProfile,
} from '../src/services/api/ProfileApi';
import { createAppStore } from '../src/store';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('Common API loader (AppLoaderModal + Client)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('shows common loader for category, create post, and profile APIs and hides when settled (even on error)', async () => {
    const store = createAppStore();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <Provider store={store}>
          <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
            <AppLoaderModal />
          </SafeAreaProvider>
        </Provider>,
      );
    });

    try {
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      // Concurrent Category APIs
      const catsReq = deferred<{ data: unknown }>();
      const attrsReq = deferred<{ data: unknown }>();
      mockAxiosGet
        .mockReturnValueOnce(catsReq.promise)
        .mockReturnValueOnce(attrsReq.promise);

      let pCats!: Promise<unknown>;
      let pAttrs!: Promise<unknown>;
      await ReactTestRenderer.act(async () => {
        pCats = getCategories({ lang: 'en' }, 'jwt-1');
        pAttrs = getCategoryAttributes(635, 636, 'jwt-1');
      });

      expect(store.getState().loader.activeCount).toBe(2);
      expect(tree.root.findByType(Modal).props.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        catsReq.resolve({ data: { success: true, data: { categories: [] } } });
        await pCats;
      });
      // Still 1 request running -> loader stays visible
      expect(store.getState().loader.activeCount).toBe(1);
      expect(tree.root.findByType(Modal).props.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        attrsReq.resolve({ data: { success: true, data: [] } });
        await pAttrs;
      });
      expect(store.getState().loader.activeCount).toBe(0);
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      // Create Post APIs (upload images + create listing, plus error recovery)
      const uploadReq = deferred<{ data: unknown }>();
      const postReq = deferred<{ data: unknown }>();
      mockAxiosPost
        .mockReturnValueOnce(uploadReq.promise)
        .mockReturnValueOnce(postReq.promise);

      let pUpload!: Promise<unknown>;
      await ReactTestRenderer.act(async () => {
        pUpload = uploadListingImages(
          [{ uri: 'file:///tmp/a.jpg', fileName: 'a.jpg', type: 'image/jpeg' }],
          'jwt-1',
        );
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        uploadReq.resolve({
          data: { success: true, data: { urls: ['/uploads/a.webp'] } },
        });
        await pUpload;
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      let pPost!: Promise<unknown>;
      await ReactTestRenderer.act(async () => {
        pPost = createListing({ title: 'Phone' }, 'jwt-1').catch(() => 'failed');
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(true);

      await ReactTestRenderer.act(async () => {
        postReq.reject(new Error('Network error'));
        await pPost;
      });
      expect(store.getState().loader.activeCount).toBe(0);
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      // Update Profile PATCH API triggers common loader
      const patchReq = deferred<{ data: unknown }>();
      mockAxiosPatch.mockReturnValueOnce(patchReq.promise);
      let pPatch!: Promise<unknown>;
      await ReactTestRenderer.act(async () => {
        pPatch = updateProfile({ name: 'Kishore', avatar_url: '' }, 'jwt-1');
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(true);
      await ReactTestRenderer.act(async () => {
        patchReq.resolve({ data: { success: true } });
        await pPatch;
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      // Category -> Subcategory -> Listings API triggers common loader
      const catListingsReq = deferred<{ data: unknown }>();
      mockAxiosGet.mockReturnValueOnce(catListingsReq.promise);
      let pCatListings!: Promise<unknown>;
      await ReactTestRenderer.act(async () => {
        pCatListings = getListingsByCategory(635, 636, { lang: 'en' }, 'jwt-1');
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(true);
      await ReactTestRenderer.act(async () => {
        catListingsReq.resolve({ data: { listings: [] } });
        await pCatListings;
      });
      expect(tree.root.findByType(Modal).props.visible).toBe(false);

      // Login screen APIs (login, googleSignIn, checkNeedsProfileSetup) do not trigger common modal loader
      const loginReq = deferred<{ data: unknown }>();
      const googleReq = deferred<{ data: unknown }>();
      const checkProfileReq = deferred<{ data: unknown }>();
      mockAxiosPost
        .mockReturnValueOnce(loginReq.promise)
        .mockReturnValueOnce(googleReq.promise);
      mockAxiosGet.mockReturnValueOnce(checkProfileReq.promise);
      await ReactTestRenderer.act(async () => {
        const pLogin = login({ email: 'a@b.com', password: '123' });
        const pGoogle = googleSignIn({ idToken: 'tok' });
        const pCheck = checkNeedsProfileSetup('jwt-1');
        expect(store.getState().loader.activeCount).toBe(0);
        expect(tree.root.findByType(Modal).props.visible).toBe(false);
        loginReq.resolve({ data: { success: true } });
        googleReq.resolve({ data: { success: true } });
        checkProfileReq.resolve({ data: { success: true, data: null } });
        await Promise.all([pLogin, pGoogle, pCheck]);
      });

      // Silent background calls pass { showLoader: false } and do not trigger modal
      const silentProfileReq = deferred<{ data: unknown }>();
      const silentDetailsReq = deferred<{ data: unknown }>();
      mockAxiosGet
        .mockReturnValueOnce(silentProfileReq.promise)
        .mockReturnValueOnce(silentDetailsReq.promise);
      await ReactTestRenderer.act(async () => {
        const a = getProfile('jwt-1', { showLoader: false });
        const b = getListingDetails(12, 'jwt-1', { showLoader: false });
        expect(store.getState().loader.activeCount).toBe(0);
        expect(tree.root.findByType(Modal).props.visible).toBe(false);
        silentProfileReq.resolve({ data: { success: true } });
        silentDetailsReq.resolve({ data: { success: true } });
        await Promise.all([a, b]);
      });
    } finally {
      await ReactTestRenderer.act(async () => {
        tree.unmount();
      });
    }
  });
});
