import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { readdir, readFile } from 'node:fs/promises';

// No network or persistent DB. Emulate just the Supabase primitives used by the migrations.
export async function setupDb({ beforeMigration } = {}) {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role bypassrls;
      create schema auth;
      create schema storage;
      create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}',
        raw_app_meta_data jsonb default '{}');
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create function auth.role() returns text language sql stable as $$ select current_user::text $$;
      create table storage.buckets(id text primary key, name text, public boolean,
        file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text,
        name text, owner_id text, metadata jsonb, unique(bucket_id, name));
      alter table storage.objects enable row level security;
      create function storage.foldername(text) returns text[] language sql immutable as $$
        select (string_to_array($1, '/'))[1:array_length(string_to_array($1, '/'), 1)-1]
      $$;
      grant usage on schema auth, storage to anon, authenticated, service_role;
      grant all on storage.objects to authenticated, service_role;
      alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant usage on sequences to authenticated, service_role;
    `);
    const dir = new URL('../../supabase/migrations/', import.meta.url);
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) {
      await beforeMigration?.(db, file);
      await db.exec(await readFile(new URL(file, dir), 'utf8'));
    }
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
