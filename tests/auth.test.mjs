import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test, { after, before } from 'node:test';
import { setupDb } from './support/pg.mjs';
import { internalAuthEmail, signupFailure } from '../src/lib/server/auth-accounts.ts';
import { loginSchema, usernameSchema } from '../src/lib/schemas/auth.schema.ts';

const legacy = randomUUID();
let db;

before(async () => {
  db = await setupDb({ beforeMigration: async (database, file) => {
    if (!file.endsWith('_internal_accounts.sql')) return;
    await database.query("insert into auth.users(id,email) values ($1,'legacy@example.test')", [legacy]);
    await database.query("update profiles set role='admin' where id=$1", [legacy]);
  }});
});
after(async () => db?.close());

async function createAccount(email, appMetadata = {}, userMetadata = {}) {
  const id = randomUUID();
  await db.query('insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values ($1,$2,$3,$4)',
    [id, email, appMetadata, userMetadata]);
  return id;
}

async function profile(id) {
  return (await db.query('select full_name,username,role from profiles where id=$1', [id])).rows[0];
}

test('normalizes supported usernames and accepts existing email login', () => {
  assert.equal(usernameSchema.parse(' Staff._-01 '), 'staff._-01');
  assert.equal(internalAuthEmail('staff._-01'), internalAuthEmail('STAFF._-01'));
  assert.equal(loginSchema.parse({ identifier: 'legacy@example.test', password: '123456' }).identifier,
    'legacy@example.test');
  for (const invalid of ['aa', 'a'.repeat(33), 'équipe', 'a/b', 'a b']) {
    assert.equal(usernameSchema.safeParse(invalid).success, false);
  }
});

test('internal account creation writes its profile atomically and rejects case-insensitive duplicates', async () => {
  const email = internalAuthEmail('petugas.01');
  const id = randomUUID();
  await db.transaction(async (transaction) => {
    await transaction.query('insert into auth.users(id,email,raw_app_meta_data,raw_user_meta_data) values ($1,$2,$3,$4)',
      [id, email, { provider: 'email' }, { full_name: 'Petugas Uji' }]);
    await transaction.query('update auth.users set raw_app_meta_data = raw_app_meta_data || $2::jsonb where id=$1',
      [id, { internal_username: 'petugas.01', internal_role: 'verifier' }]);
  });
  assert.deepEqual(await profile(id), { full_name: 'Petugas Uji', username: 'petugas.01', role: 'verifier' });
  await assert.rejects(createAccount(email, { internal_username: 'PETUGAS.01', internal_role: 'editor' }),
    /unique|duplicate/i);
  const { rows } = await db.query('select count(*)::int as total from auth.users where email=$1', [email]);
  assert.equal(rows[0].total, 1);
});

test('signup ignores user-controlled role and username; existing admins retain access', async () => {
  const student = await createAccount('somakaton25@gmail.com', {}, {
    full_name: 'Orang Tua', internal_username: 'someone', internal_role: 'admin', role: 'admin'
  });
  assert.deepEqual(await profile(student), { full_name: 'Orang Tua', username: null, role: 'student' });
  assert.equal((await profile(legacy)).role, 'admin');
  await assert.rejects(createAccount(internalAuthEmail('someone'), {}, { internal_username: 'someone' }),
    /internal/i);
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [student]);
  await db.exec('set role authenticated');
  try {
    await assert.rejects(db.query("update profiles set username='someone' where id=$1", [student]), /username/i);
    await assert.rejects(db.query("update profiles set role='admin' where id=$1", [student]), /admin/i);
  } finally {
    await db.exec("reset role; reset request.jwt.claim.sub;");
  }
});

test('signup reports validation, rate limits and outages without exposing duplicate email', () => {
  for (const code of ['user_already_exists', 'email_exists']) {
    assert.equal(signupFailure({ code }), null);
  }
  assert.equal(signupFailure({ code: 'email_address_invalid' })?.status, 400);
  assert.equal(signupFailure({ code: 'over_request_rate_limit' })?.status, 429);
  assert.equal(signupFailure({ code: 'over_email_send_rate_limit' })?.status, 429);
  assert.equal(signupFailure({ code: 'email_address_not_authorized' })?.status, 503);
  assert.equal(signupFailure({ code: 'unexpected_failure' })?.status, 503);
  assert.equal(signupFailure({})?.status, 503);
});

test('public news categories are unique and exclude drafts', async () => {
  await db.exec(`insert into posts (title, slug, category, status) values
    ('Satu', 'satu', 'Kegiatan', 'published'), ('Dua', 'dua', 'Kegiatan', 'published'),
    ('Tiga', 'tiga', 'Berita', 'published'), ('Draf', 'draf', 'Belum tayang', 'draft');
    set role anon;`);
  try {
    assert.deepEqual((await db.query('select category from published_post_categories()')).rows,
      [{ category: 'Berita' }, { category: 'Kegiatan' }]);
  } finally {
    await db.exec('reset role');
  }
});
