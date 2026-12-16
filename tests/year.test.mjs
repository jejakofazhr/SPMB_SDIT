import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setupDb } from './support/pg.mjs';

const [admin, a, b, c, legacy, year, next, old1, old2, first, second, third] =
  Array.from({ length: 12 }, () => randomUUID());
let db;
const query = (sql, ...args) => db.query(sql, args);
const rows = async (...args) => (await query(...args)).rows;
const signIn = (id) => query("select set_config('request.jwt.claim.sub', $1, false)", id);
const draft = (user, wave) => rows(
  "insert into registrations(user_id,wave_id,full_name) values ($1,$2,'Uji') returning id", user, wave
);
const submit = id => rows("update registrations set status='pending_verification' where id=$1 returning id", id);
const save = (id, name, is_active = true) => query('select save_spmb_year($1)', {
  id, name, is_active, start_date:'2030-07-01', end_date:'2031-06-30', total_quota:1
});
const addYear = (db, id, name, active) => db.query(
  "insert into academic_years(id,name,start_date,end_date,total_quota,is_active) values($1,$2,'2030-07-01','2031-06-30',1,$3)",
  [id,name,active]
);
const wave = (db,id,year,name) => db.query(
  "insert into registration_waves(id,academic_year_id,name,start_at,end_at,quota) values ($1,$2,$3,now()-interval '1 day',now()+interval '1 day',1)",
  [id,year,name]
);

before(async () => {
  db = await setupDb({ beforeMigration: async (db,file) => {
    if (!file.endsWith('_spmb_year.sql')) return;
    await db.query("insert into auth.users(id,email) values ($1,'legacy@example.test')",[c]);
    await addYear(db,legacy,'Lama',false);
    await wave(db,old1,legacy,'Satu');
    await wave(db,old2,legacy,'Dua');
    await db.query("insert into registrations(user_id,wave_id,full_name) values ($1,$2,'A'),($1,$3,'B')",[c,old1,old2]);
  }});
  for (const id of [a,b,admin]) await query("insert into auth.users(id,email) values ($1,$2)",id,id+'@example.test');
  await query("update profiles set role='admin' where id=$1",admin);
  await addYear(db,year,'Awal',true);
  await addYear(db,next,'Baru',false);
  await wave(db,first,year,'Satu');
  await wave(db,second,year,'Dua');
  await wave(db,third,next,'Satu');
  await db.exec('set role authenticated');
});
after(async () => db?.close());

test('one account, two simultaneous draft requests across waves', async () => {
  await signIn(a);
  // PGlite queues clients. Exercise both requests and verify transaction locks separately.
  const attempts = await Promise.allSettled([draft(a,first),draft(a,second)]);
  assert.equal(attempts.filter(x => x.status === 'fulfilled').length,1);
  assert.equal((await rows('select * from registrations')).length,1);
});

test('legacy duplicates stay readable with labels and cannot be reactivated', async () => {
  await signIn(c);
  assert.deepEqual(await rows('select r.full_name,y.name from registrations r join registration_waves w on w.id=r.wave_id join academic_years y on y.id=w.academic_year_id order by 1'),[
    {full_name:'A',name:'Lama'},{full_name:'B',name:'Lama'}
  ]);
  await assert.rejects(query("update registrations set full_name='X'"),/arsip|aktif/i);
  await signIn(admin);
  await assert.rejects(save(legacy,'Lama'),/arsip/i);
});

test('activation requires admin RPC and a failed switch leaves the previous year active', async () => {
  await signIn(a);
  await assert.rejects(save(next,'Baru'),/admin/i);
  await signIn(admin);
  assert.equal((await rows('update academic_years set is_active=false returning id')).length,0);
  await assert.rejects(save(next,'Awal'),/unique/i);
  assert.deepEqual(await rows('select id from academic_years where is_active'),[{id:year}]);
  await assert.rejects(query('update registration_waves set academic_year_id=$1 where id=$2',next,first),/pendaftar/i);
});

test('draft can switch only to an open wave in the same year', async () => {
  await signIn(admin);
  await query('update registration_waves set is_active=false where id=$1',second);
  await signIn(a);
  const move = id => rows('update registrations set wave_id=$1 returning wave_id',id);
  await assert.rejects(move(third),/tahun/i);
  await assert.rejects(move(second),/gelombang/i);
  await signIn(admin);
  await query('update registration_waves set is_active=true where id=$1',second);
  await signIn(a);
  assert.deepEqual(await move(second),[{wave_id:second}]);
});

test('last annual seat across waves, rejection frees seat but prevents another draft', async () => {
  await signIn(b);
  const [{id:bid}] = await draft(b,first);
  await signIn(admin);
  const [{id:aid}] = await rows('select id from registrations where user_id=$1',a);
  const attempts = await Promise.allSettled([submit(aid),submit(bid)]);
  assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);
  assert.match(attempts.find(x=>x.status==='rejected').reason.message,/kuota/i);
  const winner = attempts.find(x=>x.status==='fulfilled').value[0].id;
  const [{user_id}] = await rows("update registrations set status='rejected' where id=$1 returning user_id",winner);
  await signIn(user_id);
  await assert.rejects(draft(user_id,winner===aid?first:second),/tahun/i);
  await signIn(admin);
  await submit(winner===aid?bid:aid);
});

test('switch freezes rows, QR, logs, draft metadata and objects while allowing new registration', async () => {
  await signIn(c);
  const [{id}] = await draftAfterQuotaIncrease();
  const path = c+'/'+id+'/kk.pdf';
  await query("insert into storage.objects(bucket_id,name) values ('spmb-private',$1)",path);
  await query("insert into registration_documents(registration_id,doc_type,file_name,storage_path,mime_type,file_size) values ($1,'kk','kk.pdf',$2,'application/pdf',123)",id,path);
  await signIn(admin);
  const snapshot = () => Promise.all(['registrations','registration_logs','registration_documents','registration_qr_cards','storage.objects'].map(t=>rows('select * from '+t+' order by 1')));
  const before = await snapshot();
  await save(next,'Baru');
  await assert.rejects(save(year,'Awal'),/arsip/i);
  await assert.rejects(query("update registrations set full_name='X' where id=$1",id),/arsip|aktif/i);
  await assert.rejects(query('delete from registration_documents where registration_id=$1',id),/arsip|aktif/i);
  await signIn(c);
  assert.equal((await rows('delete from storage.objects where name=$1 returning name',path)).length,0);
  await assert.rejects(query("insert into storage.objects(bucket_id,name) values ('spmb-private',$1)",path+'.new'),/policy/i);
  await signIn(admin);
  assert.deepEqual(await snapshot(),before);
  await signIn(a);
  assert.equal((await draft(a,third)).length,1);
  await signIn(admin);
  await save(next,'Baru',false);
  assert.equal((await rows('select * from academic_years where is_active')).length,0);
  await assert.rejects(save(next,'Baru'),/arsip/i);
});

async function draftAfterQuotaIncrease() {
  await signIn(admin);
  await query("select save_spmb_year($1)", { id:year,name:'Awal',start_date:'2030-07-01',end_date:'2031-06-30',is_active:true,total_quota:3 });
  await signIn(c);
  return draft(c,second);
}
test('admin counts include historical drafts but exclude them from occupied seats', async () => {
  await signIn(admin);
  assert.deepEqual(await rows('select * from spmb_wave_counts() where wave_id=$1',old1),[
    {wave_id:old1, used:0, has_registrations:true, is_open:false}
  ]);
  await signIn(a);
  assert.equal((await rows('select * from spmb_wave_counts()')).length,0);
});

test('preparation year activates via RPC, draft holds locks and wave capacity is enforced', async () => {
  await signIn(admin);
  const [{id}] = await rows('select save_spmb_year($1) as id',{
    id:'',name:'Akhir',start_date:'2030-07-01',end_date:'2031-06-30',is_active:false,total_quota:4
  });
  const waveId = randomUUID();
  await wave(db,waveId,id,'Satu');
  await query('select save_spmb_year($1)',{
    id,name:'Akhir',start_date:'2030-07-01',end_date:'2031-06-30',is_active:true,total_quota:4
  });
  await signIn(a);
  await db.exec('begin');
  let draftId;
  try {
    [{id:draftId}] = await draft(a,waveId);
    const locks = await rows("select locktype,mode,relation::regclass::text as name from pg_locks where pid=pg_backend_pid() and granted");
    assert.ok(locks.some(x=>x.locktype==='advisory'));
    for (const name of ['academic_years','registration_waves']) {
      assert.ok(locks.some(x=>x.name===name && x.mode==='RowShareLock'));
    }
  } finally {
    await db.exec('commit');
  }
  await signIn(b);
  const [{id:other}] = await draft(b,waveId);
  await submit(other);
  await signIn(a);
  await assert.rejects(submit(draftId),/kuota/i);
});
test('new drafts cannot choose a number that aliases a historical QR', async () => {
  await signIn(admin);
  const [{id}] = await rows('select id from academic_years where is_active');
  const otherWave = randomUUID();
  await wave(db,otherWave,id,'Extra');
  const [{registration_number}] = await rows("select registration_number from registrations where status<>'draft' limit 1");
  await signIn(c);
  await assert.rejects(query(
    "insert into registrations(user_id,wave_id,full_name,registration_number) values ($1,$2,'Uji',$3)",
    c,otherWave,registration_number.toLowerCase()
  ),/nomor/i);
});
test('wave badges require an active year, available seat and current opening window', async () => {
  await signIn(admin);
  const [{id}] = await rows('select save_spmb_year($1) as id',{
    id:'',name:'Jadwal',start_date:'2030-07-01',end_date:'2031-06-30',is_active:false,total_quota:1
  });
  const waveId=randomUUID();
  await wave(db,waveId,id,'Uji');
  const open = async () => (await rows('select * from spmb_wave_counts() where wave_id=$1',waveId))[0]?.is_open;
  assert.equal(await open(),false);
  await save(id,'Jadwal');
  assert.equal(await open(),true);
  await query("update registration_waves set start_at=now()+interval '1 hour' where id=$1",waveId);
  assert.equal(await open(),false);
  await query("update registration_waves set start_at=now()-interval '1 day',end_at=now()-interval '1 hour' where id=$1",waveId);
  assert.equal(await open(),false);
  await query("update registration_waves set end_at=now()+interval '1 hour' where id=$1",waveId);
  await signIn(c);
  const [{id:reg}] = await draft(c,waveId);
  await submit(reg);
  await signIn(admin);
  assert.equal(await open(),false);
});

test('wave creation assigns a period and ignores submitted fees and year IDs', async () => {
  const payload = {
    name: 'Gelombang bebas biaya',
    start_at: '2032-07-01T00:00:00+07:00',
    end_at: '2032-07-02T00:00:00+07:00',
    quota: 60,
    is_active: true,
    academic_year_id: legacy,
    registration_fee: 250000
  };
  const create = (wavePayload) => rows('select create_spmb_wave($1) as id', wavePayload);

  await signIn(a);
  await assert.rejects(create(payload), /admin/i);
  await signIn(admin);
  const [current] = await rows('select id, name from academic_years where is_active');
  await save(current.id, current.name, false);

  await assert.rejects(create({ ...payload, end_at: payload.start_at }), /chk_wave_dates/i);
  assert.deepEqual(await rows('select id from academic_years where is_active'), []);

  const [{ id }] = await create(payload);
  const [{ id: secondId }] = await create({ ...payload, name: 'Gelombang berikutnya' });
  const [period] = await rows('select id, name from academic_years where is_active');
  assert.equal(period.name, '2032/2033');
  assert.deepEqual(
    await rows(
      'select academic_year_id, registration_fee::int as fee from registration_waves where id in ($1,$2)',
      id, secondId
    ),
    [{ academic_year_id: period.id, fee: 0 }, { academic_year_id: period.id, fee: 0 }]
  );
});
