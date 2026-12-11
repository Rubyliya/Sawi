/* eslint-env jest */

jest.mock('@react-native-google-signin/google-signin', () => {
  const statusCodes = {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
    SIGN_IN_REQUIRED: 'SIGN_IN_REQUIRED',
    NULL_PRESENTER: 'NULL_PRESENTER',
  };

  return {
    GoogleSignin: {
      configure: jest.fn(),
      hasPlayServices: jest.fn().mockResolvedValue(true),
      signIn: jest.fn().mockResolvedValue({
        type: 'success',
        data: {
          idToken: 'eyJmockGoogleIdToken',
          serverAuthCode: null,
          scopes: ['email', 'profile'],
          user: {
            id: 'google-1',
            name: 'Google User',
            email: 'google@example.com',
            photo: null,
            familyName: 'User',
            givenName: 'Google',
          },
        },
      }),
      getTokens: jest.fn().mockResolvedValue({
        idToken: 'eyJmockGoogleIdToken',
        accessToken: 'ya29.mockAccessToken',
      }),
      signOut: jest.fn().mockResolvedValue(null),
      revokeAccess: jest.fn().mockResolvedValue(null),
      hasPreviousSignIn: jest.fn().mockReturnValue(false),
      getCurrentUser: jest.fn().mockReturnValue(null),
    },
    statusCodes,
    isSuccessResponse: response => response?.type === 'success',
    isCancelledResponse: response => response?.type === 'cancelled',
    isErrorWithCode: error =>
      Boolean(error && typeof error === 'object' && 'code' in error),
  };
});

jest.mock('@react-native-community/geolocation', () => ({
  requestAuthorization: jest.fn(success => success?.()),
  getCurrentPosition: jest.fn(success =>
    success?.({
      coords: {
        latitude: 25.0805,
        longitude: 55.1403,
        accuracy: 10,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: Date.now(),
    }),
  ),
  watchPosition: jest.fn(),
  clearWatch: jest.fn(),
  stopObserving: jest.fn(),
  setRNConfiguration: jest.fn(),
}));

jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn().mockResolvedValue({
    assets: [
      {
        uri: 'file:///tmp/avatar.webp',
        fileName: 'avatar.webp',
        type: 'image/webp',
      },
    ],
  }),
  launchCamera: jest.fn().mockResolvedValue({
    assets: [
      {
        uri: 'file:///tmp/camera-avatar.jpg',
        fileName: 'camera-avatar.jpg',
        type: 'image/jpeg',
      },
    ],
  }),
}));

jest.mock('react-native-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MockVideo = React.forwardRef((props, ref) =>
    React.createElement(View, { ...props, ref }),
  );
  MockVideo.displayName = 'Video';
  return {
    __esModule: true,
    default: MockVideo,
    ViewType: {
      TEXTURE: 0,
      SURFACE: 1,
      SURFACE_SECURE: 2,
    },
    ResizeMode: {
      NONE: 'none',
      CONTAIN: 'contain',
      COVER: 'cover',
      STRETCH: 'stretch',
    },
  };
});

const { UIManager: RNUIManager } = require('react-native');
if (RNUIManager) {
  const origHasViewManagerConfig = RNUIManager.hasViewManagerConfig;
  RNUIManager.hasViewManagerConfig = name =>
    name === 'RCTVideo'
      ? true
      : typeof origHasViewManagerConfig === 'function'
      ? origHasViewManagerConfig.call(RNUIManager, name)
      : false;
}
