import { postApi } from './Client';
import {
  FORGOT_PASSWORD,
  GOOGLE_SIGNIN,
  LOGIN,
  REGISTER_EMAIL_VALIDATION,
  RESET_PASSWORD,
  SIGNUP_COMPLETE,
  VERIFY_OTP,
  VERIFY_RESET_OTP,
} from './EndPoint';

function hiddenLoaderConfig(config = {}) {
  const target = config && typeof config === 'object' ? { ...config } : {};
  Object.defineProperty(target, 'showLoader', {
    value: false,
    enumerable: false,
    configurable: true,
  });
  return target;
}

export const registerEmailValidation = async params => {
  console.log('registerEmailValidation payload>>>', params);
  return postApi(REGISTER_EMAIL_VALIDATION, params);
};

export const verifyOtp = async params => {
  console.log('verifyOtp payload>>>', params);
  return postApi(VERIFY_OTP, params);
};

export const signupComplete = async params => {
  console.log('signupComplete payload>>>', params);
  return postApi(SIGNUP_COMPLETE, params);
};

export const forgotPassword = async params => {
  console.log('forgotPassword payload>>>', params);
  return postApi(FORGOT_PASSWORD, params);
};

export const login = async params => {
  console.log('login payload>>>', params);
  return postApi(LOGIN, params, hiddenLoaderConfig());
};

export const verifyResetOtp = async params => {
  console.log('verifyResetOtp payload>>>', params);
  return postApi(VERIFY_RESET_OTP, params);
};

export const resetPassword = async params => {
  console.log('resetPassword payload>>>', params);
  return postApi(RESET_PASSWORD, params);
};

export const googleSignIn = async params => {
  console.log('googleSignIn payload>>>', params);
  return postApi(GOOGLE_SIGNIN, params, hiddenLoaderConfig());
};

export { getProfile, updateProfile } from './ProfileApi';
