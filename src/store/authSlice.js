import { createSlice } from '@reduxjs/toolkit';
import { QUICK_CONFIRM_LOCATIONS } from '../constants/locations';
import { normalizeAppLanguage } from '../i18n';
import { setAuthToken } from '../services/api/Client';
import { isProfileIncomplete } from '../services/api/ProfileApi';
/** @type {{ signUpEmail: string, registrationToken: any, registrationTokenExpiresIn: any, resetEmail: string, resetToken: any, resetTokenExpiresIn: any, user: any, accessToken: any, refreshToken: any, tokenType: any, expiresIn: any, profile: any, needsProfileSetup: boolean, selectedLocation: any, recentLocations: any[], locationPromptDismissed: boolean, language: string, blockedUsers: any[] }} */
const initialState = {
  signUpEmail: '',
  registrationToken: null,
  registrationTokenExpiresIn: null,
  resetEmail: '',
  resetToken: null,
  resetTokenExpiresIn: null,
  user: null,
  accessToken: null,
  refreshToken: null,
  tokenType: null,
  expiresIn: null,
  profile: null,
  needsProfileSetup: false,
  selectedLocation: null,
  recentLocations: QUICK_CONFIRM_LOCATIONS,
  locationPromptDismissed: false,
  language: 'en',
  blockedUsers: [],
};
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSignUpEmail(state, action) {
      state.signUpEmail = action.payload;
    },
    setRegistrationToken(state, action) {
      state.registrationToken = action.payload.registrationToken;
      state.registrationTokenExpiresIn = action.payload.expiresIn ?? null;
    },
    clearRegistrationState(state) {
      state.signUpEmail = '';
      state.registrationToken = null;
      state.registrationTokenExpiresIn = null;
    },
    setResetEmail(state, action) {
      state.resetEmail = action.payload;
    },
    setResetToken(state, action) {
      state.resetToken = action.payload.resetToken;
      state.resetTokenExpiresIn = action.payload.expiresIn ?? null;
    },
    clearResetState(state) {
      state.resetEmail = '';
      state.resetToken = null;
      state.resetTokenExpiresIn = null;
    },
    setAuthSession(state, action) {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.tokenType = action.payload.tokenType ?? 'Bearer';
      state.expiresIn = action.payload.expiresIn ?? null;
      if (typeof action.payload.user.profile_completed === 'boolean') {
        state.needsProfileSetup = !action.payload.user.profile_completed;
      }
      setAuthToken(action.payload.accessToken);
    },
    setUserProfile(state, action) {
      state.profile = action.payload;
      state.needsProfileSetup = isProfileIncomplete(action.payload);
    },
    setNeedsProfileSetup(state, action) {
      state.needsProfileSetup = action.payload;
    },
    setSelectedLocation(state, action) {
      state.selectedLocation = action.payload;
      if (action.payload) {
        state.locationPromptDismissed = true;
        const chosen = action.payload;
        state.recentLocations = [
          chosen,
          ...state.recentLocations.filter(
            item => item.name.toLowerCase() !== chosen.name.toLowerCase(),
          ),
        ].slice(0, 3);
      }
    },
    dismissLocationPrompt(state) {
      state.locationPromptDismissed = true;
    },
    setLanguage(state, action) {
      state.language = normalizeAppLanguage(action.payload);
    },
    blockUser(state, action) {
      const seller = action.payload;
      if (!seller || !seller.id) {
        return;
      }
      const exists = state.blockedUsers.some(u => u.id === seller.id);
      if (!exists) {
        state.blockedUsers.push(seller);
      }
    },
    unblockUser(state, action) {
      const sellerId = action.payload;
      state.blockedUsers = state.blockedUsers.filter(u => u.id !== sellerId);
    },
    clearAuthSession(state) {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.tokenType = null;
      state.expiresIn = null;
      state.profile = null;
      state.needsProfileSetup = false;
      state.selectedLocation = null;
      state.recentLocations = QUICK_CONFIRM_LOCATIONS;
      state.locationPromptDismissed = false;
      state.blockedUsers = [];
      setAuthToken(null);
    },
  },
});
export const {
  setSignUpEmail,
  setRegistrationToken,
  clearRegistrationState,
  setResetEmail,
  setResetToken,
  clearResetState,
  setAuthSession,
  setUserProfile,
  setNeedsProfileSetup,
  setSelectedLocation,
  dismissLocationPrompt,
  setLanguage,
  blockUser,
  unblockUser,
  clearAuthSession,
} = authSlice.actions;
export default authSlice.reducer;
