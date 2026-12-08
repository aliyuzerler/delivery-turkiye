import { ApiError, NETWORK_ERROR_STATUS } from '@/services/api';
import { t } from '@/i18n';

/**
 * The message under the sign-in form for a failed attempt (#34, #203, #252). Staff accounts are
 * invited with a verified email, so an unverified address is a support matter, not a flow.
 */
export function describeLoginError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === NETWORK_ERROR_STATUS) return t('You appear to be offline');
    if (error.statusCode === 401) return t('Email or password is incorrect. Check for typos, or create an account if you are new.');
    if (error.statusCode === 403 && error.error === 'EmailNotVerified') return t("Your email isn't verified yet. Ask an administrator, then try again.");
    if (error.statusCode === 429) return t('Too many sign-in attempts. Wait a minute, then try again.');
  }
  return t('Unable to sign in right now.');
}
