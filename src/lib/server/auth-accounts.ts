const internalEmailSuffix = '@akun.sdit.invalid';

// Keep this mapping in sync with private.handle_internal_user in the migration.
export function internalAuthEmail(username: string): string {
  return `${Buffer.from(username.toLowerCase(), 'utf8').toString('hex')}${internalEmailSuffix}`;
}

export function isInternalAuthEmail(email: string): boolean {
  return email.toLowerCase().endsWith(internalEmailSuffix);
}

export function signupFailure(error: { code?: string; name?: string }) {
  if (error.code === 'over_request_rate_limit') {
    return {
      status: 429,
      message: 'Terlalu banyak percobaan pendaftaran. Tunggu beberapa saat sebelum mencoba lagi.'
    };
  }

  if (error.code && ['email_address_invalid', 'validation_failed', 'weak_password'].includes(error.code)) {
    return { status: 400, message: 'Periksa kembali alamat email dan kata sandi yang Anda masukkan.' };
  }

  if (error.name === 'AuthRetryableFetchError' || error.code === 'signup_disabled' || error.code === 'email_provider_disabled') {
    return { status: 503, message: 'Layanan pendaftaran sedang mengalami gangguan. Silakan coba lagi nanti.' };
  }

  // Delivery and account-specific errors share the same response as a normal signup.
  return null;
}
