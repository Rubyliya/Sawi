import { API_BASE_URL } from '@env';

export const baseURL = API_BASE_URL;

export const REGISTER_EMAIL_VALIDATION = baseURL + '/auth/register/send-otp';
export const VERIFY_OTP = baseURL + '/auth/register/verify-otp';
export const SIGNUP_COMPLETE = baseURL + '/auth/register/complete';
export const FORGOT_PASSWORD = baseURL + '/auth/forgot-password';
export const LOGIN = baseURL + '/auth/login';
export const VERIFY_RESET_OTP = baseURL + '/auth/verify-reset-otp';
export const RESET_PASSWORD = baseURL + '/auth/reset-password';
export const GOOGLE_SIGNIN = baseURL + '/auth/oauth/google';
export const CREATE_PROFILE = baseURL + '/me/profile';
export const CREATE_AVATAR = baseURL + '/me/avatar';
export const GET_PROFILE = baseURL + '/me/profile';
export const UPDATE_PROFILE = baseURL + '/me/profile';
export const GET_CATEGORIES = baseURL + '/categories/user';
export const GET_ATTRIBUTES = baseURL + '/listings/attributes';
export const CREATE_POST = baseURL + '/listings';
export const UPDATE_LISTING_IMAGE = baseURL + '/listings/upload-images';
export const UPDATE_LISTING = baseURL + '/listings';
export const GET_LISTING = baseURL + '/listings';
export const DELETE_LISTING = baseURL + '/listings';
export const GET_LISTING_DETAILS = baseURL + '/listings';
export const SEARCH = baseURL + '/listings';
export const CATEGORY_CHIP = baseURL + '/listings';
export const FILTER_AND_SORT = baseURL + '/listings';