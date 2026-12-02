import { defineEnvVars } from '@sveltejs/kit/env';

const optionalString = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
};

export const variables = defineEnvVars({
  PUBLIC_SUPABASE_URL: {
    public: true,
    schema: optionalString
  },
  PUBLIC_SUPABASE_ANON_KEY: {
    public: true,
    schema: optionalString
  },
  PUBLIC_APP_URL: {
    public: true,
    schema: optionalString
  },
  SUPABASE_SERVICE_ROLE_KEY: {
    public: false,
    schema: optionalString
  },
  RESEND_API_KEY: {
    public: false,
    schema: optionalString
  },
  MAIL_FROM: {
    public: false,
    schema: optionalString
  }
});
