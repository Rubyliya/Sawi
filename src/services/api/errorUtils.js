import i18n from '../../i18n';
const ARABIC_API_CODE_MESSAGES = {
  EMAIL_EXISTS: 'البريد الإلكتروني مسجل بالفعل.',
  INVALID_OTP: 'رمز التحقق غير صحيح.',
  INVALID_CREDENTIALS: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  ACCOUNT_CONFLICT:
    'يوجد حساب بكلمة مرور لهذا البريد الإلكتروني بالفعل: استخدم تسجيل الدخول بالبريد.',
  PROFILE_NOT_FOUND: 'لم يتم العثور على الملف الشخصي.',
  NOT_FOUND: 'لم يتم العثور على البيانات المطلوبة.',
  UNAUTHORIZED: 'انتهت الجلسة أو غير مصرح بها. يرجى تسجيل الدخول مرة أخرى.',
  VALIDATION_ERROR: 'يرجى التحقق من البيانات المدخلة والمحاولة مرة أخرى.',
  TOKEN_EXPIRED: 'انتهت صلاحية الجلسة. يرجى المحاولة مرة أخرى.',
};
function localizeServerErrorMessage(code, rawMessage) {
  if (i18n.language !== 'ar') {
    return rawMessage;
  }
  if (code && ARABIC_API_CODE_MESSAGES[code]) {
    return ARABIC_API_CODE_MESSAGES[code];
  }
  if (rawMessage === 'Network Error') {
    return 'خطأ في الشبكة. يرجى التحقق من الاتصال بالإنترنت.';
  }
  return rawMessage;
}
export function parseApiResponseError(body, fallback) {
  if (body && typeof body === 'object') {
    if (body.error && typeof body.error === 'object') {
      const code = typeof body.error.code === 'string' ? body.error.code : null;
      const nestedMessage =
        body.error.message || body.error.details?.[0]?.message;
      const resolved =
        typeof nestedMessage === 'string' && nestedMessage.trim()
          ? nestedMessage.trim()
          : fallback;
      return {
        code,
        message: localizeServerErrorMessage(code, resolved),
      };
    }
    const code = typeof body.code === 'string' ? body.code : null;
    const flatMessage =
      typeof body.message === 'string' && body.message.trim()
        ? body.message.trim()
        : typeof body.error === 'string' && body.error.trim()
        ? body.error.trim()
        : null;
    return {
      code,
      message: localizeServerErrorMessage(code, flatMessage ?? fallback),
    };
  }
  return { code: null, message: fallback };
}
export function parseApiError(err, fallback) {
  if (err && typeof err === 'object') {
    const maybeAxios = err;
    if (maybeAxios.response?.data) {
      console.log(
        'API Error Response>>>',
        maybeAxios.response.status,
        maybeAxios.response.data,
      );
      return parseApiResponseError(maybeAxios.response.data, fallback);
    }
    if (typeof maybeAxios.message === 'string' && maybeAxios.message.trim()) {
      console.log('API Error>>>', maybeAxios.message);
      return {
        code: null,
        message: localizeServerErrorMessage(null, maybeAxios.message.trim()),
      };
    }
  }
  console.log('API Error>>>', err);
  return { code: null, message: fallback };
}
export function getApiErrorMessage(err, fallback) {
  return parseApiError(err, fallback).message;
}
