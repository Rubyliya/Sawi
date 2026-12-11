import i18n from '../i18n';
const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^\+\d{7,15}$/;
export function validateEmailAddress(email) {
  const trimmed = email.trim();
  if (!trimmed) {
    return i18n.t('validation.enterEmail');
  }
  if (trimmed.length > 255 || !EMAIL_REGEX.test(trimmed)) {
    return i18n.t('validation.validEmail');
  }
  return null;
}
export function validateName(name) {
  const trimmed = name.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.length < 2 || trimmed.length > 120) {
    return i18n.t('validation.nameLength');
  }
  return null;
}
export function validatePhone(phone, country) {
  const trimmed = phone.trim();
  if (!trimmed) {
    return i18n.t('validation.enterPhone');
  }
  if (country) {
    const cleanDial = `+${country.dialCode.replace(/\D/g, '')}`;
    const localDigits = trimmed.startsWith(cleanDial)
      ? trimmed.slice(cleanDial.length).replace(/\D/g, '')
      : trimmed.replace(/\D/g, '');
    if (!localDigits) {
      return i18n.t('validation.enterPhone');
    }
    if (
      localDigits.length < country.minLength ||
      localDigits.length > country.maxLength
    ) {
      return country.minLength === country.maxLength
        ? i18n.t('validation.phoneExactLength', {
            country: country.name,
            length: country.minLength,
          })
        : i18n.t('validation.phoneRangeLength', {
            country: country.name,
            min: country.minLength,
            max: country.maxLength,
          });
    }
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return i18n.t('validation.validPhone');
  }
  return null;
}

export function getPasswordRequirements(password = '') {
  const value = String(password);
  const rules = [
    {
      key: 'length',
      label: i18n.t('auth.passwordRuleLength'),
      met: value.length >= 8 && value.length <= 72,
    },
    {
      key: 'number',
      label: i18n.t('auth.passwordRuleNumber'),
      met: /[0-9]/.test(value),
    },
    {
      key: 'upper',
      label: i18n.t('auth.passwordRuleUpper'),
      met: /[A-Z]/.test(value),
    },
    {
      key: 'lower',
      label: i18n.t('auth.passwordRuleLower'),
      met: /[a-z]/.test(value),
    },
    {
      key: 'special',
      label: i18n.t('auth.passwordRuleSpecial'),
      met: /[^A-Za-z0-9]/.test(value),
    },
  ];
  const metCount = rules.filter(r => r.met).length;
  return { rules, metCount };
}
export function validatePassword(password) {
  if (!password) {
    return i18n.t('validation.enterPassword');
  }
  if (password.length < 8 || password.length > 72) {
    return i18n.t('validation.passwordLength');
  }
  if (!/[A-Z]/.test(password)) {
    return i18n.t('validation.passwordUpper');
  }
  if (!/[a-z]/.test(password)) {
    return i18n.t('validation.passwordLower');
  }
  if (!/[0-9]/.test(password)) {
    return i18n.t('validation.passwordNumber');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return i18n.t('validation.passwordSpecial');
  }
  return null;
}
const DOB_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export function validateDisplayName(displayName) {
  const trimmed = displayName.trim();
  if (!trimmed) {
    return i18n.t('validation.enterDisplayName');
  }
  if (trimmed.length < 2 || trimmed.length > 100) {
    return i18n.t('validation.displayNameLength');
  }
  return null;
}
export function validateDateOfBirth(dob) {
  const trimmed = dob.trim();
  if (!trimmed) {
    return i18n.t('validation.selectDob');
  }
  if (!DOB_REGEX.test(trimmed)) {
    return i18n.t('validation.dobFormat');
  }
  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return i18n.t('validation.validDob');
  }
  const today = new Date();
  const todayUtc = Date.UTC(
    today.getUTCFullYear(),
    today.getUTCMonth(),
    today.getUTCDate(),
  );
  if (parsed.getTime() >= todayUtc) {
    return i18n.t('validation.dobPast');
  }
  return null;
}
export function validateRequiredText(value, fieldLabel) {
  if (!value.trim()) {
    return i18n.t('validation.requiredField', { field: fieldLabel });
  }
  return null;
}
export function validateCoordinates(latRaw, lngRaw) {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (
    !latRaw.trim() ||
    !lngRaw.trim() ||
    Number.isNaN(lat) ||
    Number.isNaN(lng)
  ) {
    return i18n.t('validation.validCoordinates');
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return i18n.t('validation.coordinatesRange');
  }
  return null;
}
