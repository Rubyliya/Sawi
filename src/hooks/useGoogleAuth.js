import { useCallback, useState } from 'react';
import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { GOOGLE_CLIENT_ID } from '@env';
import i18n from '../i18n';
import { googleSignIn } from '../services/api/AuthApi';
import { checkNeedsProfileSetup } from '../services/api/ProfileApi';
import {
  clearRegistrationState,
  setAuthSession,
  setNeedsProfileSetup,
  setUserProfile,
} from '../store/authSlice';
import { useAppDispatch } from '../store';
export function useGoogleAuth({
  rememberMe = false,
  onSuccess,
  onProfileRequired,
  clearError,
  showError,
  showApiResponseError,
  showApiError,
}) {
  const dispatch = useAppDispatch();
  const [googleLoading, setGoogleLoading] = useState(false);
  const handleGoogleSignIn = useCallback(async () => {
    if (googleLoading) {
      return;
    }
    clearError();
    setGoogleLoading(true);
    try {
      if (!GOOGLE_CLIENT_ID) {
        showError(i18n.t('googleAuth.missingClientId'));
        return;
      }
      GoogleSignin.configure({
        webClientId: GOOGLE_CLIENT_ID,
      });
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      try {
        await GoogleSignin.signOut();
      } catch {
        // Ignore if no previous Google session exists.
      }
      const result = await GoogleSignin.signIn();
      if (isCancelledResponse(result)) {
        return;
      }
      if (!isSuccessResponse(result)) {
        return;
      }
      let idToken = result.data.idToken;
      if (!idToken) {
        const tokens = await GoogleSignin.getTokens();
        idToken = tokens.idToken;
      }
      if (!idToken) {
        showError(i18n.t('googleAuth.missingIdToken'));
        return;
      }
      const response = await googleSignIn({
        idToken,
        rememberMe,
      });
      if (response?.success === false) {
        showApiResponseError(response, i18n.t('googleAuth.unableSignIn'));
        return;
      }
      const sessionData = response?.data ?? response;
      if (sessionData?.accessToken && sessionData?.user) {
        dispatch(
          setAuthSession({
            user: sessionData.user,
            accessToken: sessionData.accessToken,
            refreshToken: sessionData.refreshToken,
            tokenType: sessionData.tokenType,
            expiresIn: sessionData.expiresIn,
          }),
        );
      }
      dispatch(clearRegistrationState());
      let needsProfile = false;
      if (typeof sessionData?.user?.profile_completed === 'boolean') {
        needsProfile = !sessionData.user.profile_completed;
        dispatch(setNeedsProfileSetup(needsProfile));
      } else if (sessionData?.accessToken) {
        const profileStatus = await checkNeedsProfileSetup(
          sessionData.accessToken,
        );
        needsProfile = profileStatus.needsProfile;
        dispatch(setNeedsProfileSetup(needsProfile));
        if (!needsProfile && profileStatus.profile) {
          dispatch(setUserProfile(profileStatus.profile));
        }
      }
      if (needsProfile && onProfileRequired) {
        onProfileRequired();
        return;
      }
      onSuccess?.();
    } catch (err) {
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) {
          return;
        }
        if (err.code === statusCodes.IN_PROGRESS) {
          showError(i18n.t('googleAuth.inProgress'));
          return;
        }
        if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          showError(i18n.t('googleAuth.playServicesUnavailable'));
          return;
        }
      }
      showApiError(err, i18n.t('googleAuth.unableSignIn'));
    } finally {
      setGoogleLoading(false);
    }
  }, [
    clearError,
    dispatch,
    googleLoading,
    onProfileRequired,
    onSuccess,
    rememberMe,
    showApiError,
    showApiResponseError,
    showError,
  ]);
  return {
    googleLoading,
    handleGoogleSignIn,
  };
}
