import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database, Profile } from '#lib/types/database.types';

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient<Database> | null;
      supabaseConfigured: boolean;
      hasAuthCookie: boolean;
      user: User | null;
      profile: Profile | null;
    }

    interface PageData {
      user: User | null;
      profile: Profile | null;
      supabaseConfigured: boolean;
    }
  }
}

export {};
