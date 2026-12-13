import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import { registerHooks } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import { setupDb } from './support/pg.mjs';
import { uploadPrivateSpmbDocument } from '../src/lib/server/services/private-storage.service.ts';
import * as service from '../src/lib/server/services/spmb.service.ts';
import { load as lookup } from '../src/routes/(public)/verifikasi/[number]/+page.server.ts';

const hooks = registerHooks({
  resolve(name, ctx, next) {
    const mocks = {
      '$app/env/public': "export const PUBLIC_APP_URL='https://school.test'",
      '#lib/server/supabase': "export const SPMB_STAFF_ROLES=['admin','verifier']; export const createAdminClient=()=>null",
      '#lib/server/services/cms.service': "export const getSiteSettings=()=>({schoolName:'Uji',address:'Uji'})"
    };
    if (mocks[name]) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(mocks[name]) };
    if (name.startsWith('#lib/')) return next(new URL('../src/lib/' + name.slice(5) + '.ts', import.meta.url).href, ctx);
    return next(name,ctx);
  }
});
const { GET } = await import('../src/routes/api/spmb/proof/[id]/+server.ts');
const { POST, DELETE } = await import('../src/routes/api/spmb/documents/+server.ts');
const { actions } = await import('../src/routes/(spmb)/portal/daftar/+page.server.ts');
hooks.deregister();

const [user, other, year, active, wave, open, id, draft] = Array.from({length:8},()=>randomUUID());
const oldYear = { id:year, name:'2025/2026', start_date:'2025-07-01', is_active:false };
const oldWave = { id:wave, name:'Satu', academic_year_id:year, year:oldYear };
const registration = { id, user_id:user, wave_id:wave, registration_number:'SPMB-123', status:'verified',
  full_name:'Contoh', track:'reguler', wave:oldWave };
const tables = {
  registrations:[registration,{...registration,id:draft,status:'draft'}],
  academic_years:[oldYear],
  registration_waves:[oldWave],
  registration_documents:[], registration_logs:[],
  registration_qr_cards:[{reg_no_hash:createHash('sha256').update('SPMB-123').digest('hex'),academic_year:oldYear.name}]
};
const writes = [];
function client(broken=false) {
  return createClient('https://example.test','dummy',{global:{fetch:async (input,options)=>{
    const url = new URL(input);
    const name = url.pathname.split('/').pop();
    if (broken) return Response.json({message:'database error'},{status:400});
    if (name==='spmb_availability') return Response.json({activeYear:{id:active},waves:[{id:open,isOpen:true}]});
    if (options.method !== 'GET') writes.push(name);
    let rows = tables[name] ?? [];
    for (const [key,value] of url.searchParams) {
      if (value.startsWith('eq.')) rows = rows.filter(row=>key.split('.').reduce((o,k)=>o?.[k],row)===value.slice(3));
    }
    if (url.searchParams.get('limit')) rows=rows.slice(0,Number(url.searchParams.get('limit')));
    return Response.json(rows);
  }}});
}
const locals = {user:{id:user},supabase:client()};
test('year scoped before selecting registration, no active year, and query errors',async()=>{
  const newYear = await service.getStudentRegistrationBundle(locals.supabase,user,active);
  assert.equal(newYear.registration,null);
  assert.equal((await service.getStudentRegistrationBundle(locals.supabase,user,null)).registration,null);
  await assert.rejects(service.getStudentRegistrationBundle(client(true),user,active));
});
test('archive allows individual IDs from same year only for owner',async()=>{
  const beforeArchive = structuredClone(tables);
  const records = await service.getStudentHistory(locals.supabase,user);
  assert.deepEqual(records.map(r=>r.id),[id,draft]);
  const bundle = await service.getStudentRegistrationBundle(locals.supabase,user,year,draft);
  assert.equal(bundle.registration.id,draft);
  assert.equal(bundle.academicYear.name,oldYear.name);
  assert.equal((await service.getStudentRegistrationBundle(locals.supabase,other,year,id)).registration,null);
  const afterArchive = structuredClone(tables);
  assert.deepEqual(afterArchive,beforeArchive);
});
test('stale tab cannot save or upload into archive',async()=>{
  const fd = new FormData();
  for (const [key,value] of Object.entries({registration_id:draft,wave_id:open,year_id:active,full_name:'Nama Siswa',doc_type:'kk'})) fd.set(key,value);
  fd.set('file',new File(['abc'],'kk.pdf',{type:'application/pdf'}));
  const request = {formData:async()=>fd};
  assert.ok([403,409].includes((await actions.saveDraft({request,locals})).status));
  assert.ok([403,404,409].includes((await POST({request,locals})).status));
  assert.deepEqual(writes,[]);
});
test('switch after Storage upload before metadata commit leaves original bytes and reference intact',async()=>{
  const original = {id:randomUUID(), storage_path:user+'/'+draft+'/kk.pdf'};
  const objects = new Map([[original.storage_path,'original']]);
  const beforeArchive = structuredClone(original);
  let archived = false;
  const query = {
    select(){return this}, eq(){return this}, update(){return this},
    maybeSingle:async()=>({data:original}),
    single:async()=>{assert.ok(archived); return {error:{message:'Tahun ajaran tidak aktif.'}}}
  };
  const storage = {
    upload:async(path,bytes,opts)=>{
      assert.equal(opts.upsert,false);
      objects.set(path,bytes);
      archived=true;
      return {};
    },
    remove:async paths=>{for(const path of paths) objects.delete(path)}
  };
  const result = await uploadPrivateSpmbDocument({from:()=>query,storage:{from:()=>storage}},{
    userId:user, registrationId:draft, docType:'kk', file:new File(['new'],'kk.pdf',{type:'application/pdf'})
  });
  assert.ok(result.error);
  assert.equal(objects.get(original.storage_path),'original');
  assert.deepEqual(original,beforeArchive);
});
test('historical PDF and QR, no access by other account or draft',async()=>{
  const params = {id,number:'spmb-123'};
  const url = new URL('https://school.test');
  const response = await GET({params,locals,url});
  assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0,4).toString(),'%PDF');
  assert.equal((await lookup({params,locals})).card.academic_year,oldYear.name);
  await assert.rejects(GET({params,locals:{...locals,user:{id:other}},url}),{status:403});
  await assert.rejects(GET({params:{id:draft},locals,url}),{status:400});
});
test('public availability includes occupied seats in closed waves and caps remaining seats',async t=>{
  const db = await setupDb();
  t.after(()=>db.close());
  await db.query("insert into auth.users(id,email) values ($1,'a@example.test')",[user]);
  await db.query("insert into academic_years(id,name,start_date,end_date,total_quota,is_active) values($1,'Baru','2030-01-01','2031-01-01',2,true)",[active]);
  for (const w of [wave,open]) await db.query("insert into registration_waves(id,academic_year_id,name,start_at,end_at,quota) values ($1,$2,$3,now()-interval '1 day',now()+interval '1 day',3)",[w,active,w.slice(0,8)]);
  await db.query("insert into registrations(user_id,wave_id,full_name) values ($1,$2,'Contoh')",[user,wave]);
  await db.exec("update registrations set status='pending_verification'");
  await db.query("update registration_waves set is_active=false where id=$1",[wave]);
  await db.exec('set role anon');
  const context = async () => (await db.query('select spmb_availability() as ctx')).rows[0].ctx;
  const publicData = await context();
  assert.deepEqual(publicData.waves.map(w=>[w.id,w.remainingQuota,w.isOpen]),[[open,1,true]]);
  assert.ok(!JSON.stringify(publicData).includes(user));
  await db.exec("reset role; update registration_waves set end_at=now()-interval '1 hour' where is_active; set role anon");
  assert.equal((await context()).waves[0].isOpen,false);
  await db.exec("reset role; update registration_waves set end_at=now()+interval '1 hour' where is_active; update academic_years set total_quota=1; set role anon");
  assert.equal((await context()).waves[0].isOpen,false);
  await db.exec("reset role; update academic_years set is_active=false; set role anon");
  assert.deepEqual(await context(),{activeYear:null,waves:[]});
});


test('portal displays both schedule boundaries in WIB', async () => {
  const { readFile } = await import('node:fs/promises');
  const { formatSpmbSchedule } = await import('../src/lib/utils/format.ts');
  const page = await readFile(new URL('../src/routes/(spmb)/portal/+page.svelte',import.meta.url),'utf8');
  for (const key of ['start_at','end_at']) assert.ok(page.includes('formatSpmbSchedule(wave.'+key+')'));
  assert.match(formatSpmbSchedule('2030-01-01T18:30:00Z'),/2 Jan 2030.*01[.:]30 WIB/);
});

test('concurrent replacement prevents deletion of metadata and Storage bytes', async () => {
  const doc = {id: randomUUID(), registration_id:draft, storage_path:'original.pdf'};
  const removed = [];
  const supabase = createClient('https://example.test','dummy',{global:{fetch:async(input,opts)=>{
    const url = new URL(input);
    if (opts.method==='DELETE') {
      if (url.pathname.includes('/storage/')) removed.push(opts.body);
      return Response.json(url.searchParams.get('storage_path')==='eq.original.pdf' ? [] : [{id:doc.id}]);
    }
    return Response.json(url.pathname.endsWith('/registrations') ? [{id:draft,status:'draft'}] : [doc]);
  }}});
  const request = {json:async()=>({documentId:doc.id})};
  const response = await DELETE({request,locals:{...locals,supabase}});
  assert.equal(response.status,409);
  assert.deepEqual(removed,[]);
});
