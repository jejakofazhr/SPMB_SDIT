import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$app/env/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$app/env/private';
import type { Database, UserRole } from '#lib/types/database.types';

export const ADMIN_PANEL_ROLES: readonly UserRole[] = ['admin', 'editor', 'verifier'];
export const CMS_STAFF_ROLES: readonly UserRole[] = ['admin', 'editor'];
export const SPMB_STAFF_ROLES: readonly UserRole[] = ['admin', 'verifier'];

export function isSupabaseConfigured(): boolean {
  return Boolean(PUBLIC_SUPABASE_URL && PUBLIC_SUPABASE_ANON_KEY);
}

// Service role client bypasses RLS; use only in verified server-only workflows.
export function createAdminClient(): SupabaseClient<Database> | null {
  if (!PUBLIC_SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }

  return createClient<Database>(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
}

export function isStaffRole(role: UserRole | null | undefined): boolean {
  return Boolean(role && ADMIN_PANEL_ROLES.includes(role));
}

export function canAccessAdminPath(pathname: string, role: UserRole): boolean {
  if (!ADMIN_PANEL_ROLES.includes(role)) {
    return false;
  }
  if (pathname === '/admin/settings' || pathname.startsWith('/admin/settings/')) {
    return role === 'admin';
  }
  if (pathname === '/admin/spmb' || pathname.startsWith('/admin/spmb/')) {
    return SPMB_STAFF_ROLES.includes(role);
  }
  if (pathname === '/admin/cms' || pathname.startsWith('/admin/cms/')) {
    return CMS_STAFF_ROLES.includes(role);
  }
  return true;
}

// Reject protocol-relative or external URLs so post-auth redirects stay on this origin.
export function sanitizeRedirectPath(rawPath: string | null | undefined, fallback: string): string {
  if (!rawPath) return fallback;
  if (!rawPath.startsWith('/') || rawPath.startsWith('//') || /[\\\r\n\t]/.test(rawPath)) return fallback;
  return rawPath;
}

export function postgrestContains(search: string): string {
  const literal = search.replace(/[\\%_*]/g, '\\$&');
  return `"%${literal.replace(/[\\"]/g, '\\$&')}%"`;
}
