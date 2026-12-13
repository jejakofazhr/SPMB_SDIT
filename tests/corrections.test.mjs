import assert from 'node:assert/strict';
import test, { before, after } from 'node:test';
import { randomUUID } from 'node:crypto';
import { setupDb } from './support/pg.mjs';

const [owner, other, staff, editor, year, wave, reg] = Array.from({length:7},()=>randomUUID());
const base = owner+'/'+reg+'/';
const oldPath = base+'kk.pdf';
let roundId;
const nextPath = () => base+roundId+'/kk-'+randomUUID()+'.pdf';
const metadata = path => ({file_name:'new.pdf',storage_path:path,file_size:123,mime_type:'application/pdf'});
let db;
const rows = async(sql,...args)=>(await db.query(sql,args)).rows;
const first = async(...args)=>(await rows(...args))[0];
const login = id=>rows("select set_config('request.jwt.claim.sub',$1,false)",id);
const apply = async (action,version,payload={}) =>
  (await first('select apply_spmb_correction($1,$2,$3,$4) as version',reg,action,version,payload)).version;
const official = ()=>first('select * from registrations where id=$1',reg);
const document = (type='kk')=>first('select * from registration_documents where doc_type=$1',type);
const request = {fields:['father_phone'],documents:{},note:'Periksa kembali'};
const upload = path=>rows(`insert into storage.objects(bucket_id,name,owner_id,metadata)
  values ('spmb-private',$1,$2,'{"size":123,"mimetype":"application/pdf"}')`,path,owner);
before(async()=>{
  db=await setupDb();
  for(const id of [owner,other,staff,editor]) await rows('insert into auth.users(id,email) values($1,$2)',id,id+'@example.test');
  await rows("update profiles set role='verifier' where id=$1",staff);
  await rows("update profiles set role='editor' where id=$1",editor);
  await rows("insert into academic_years(id,name,start_date,end_date,is_active,total_quota) values($1,'Aktif','2030-01-01','2031-01-01',true,1)",year);
  await rows("insert into registration_waves(id,academic_year_id,name,start_at,end_at,quota) values($1,$2,'Satu',now()-interval '2 days',now()+interval '1 day',1)",wave,year);
  await rows(`insert into registrations(id,wave_id,user_id,full_name,nik,gender,birth_place,birth_date,religion,address,previous_school,parent_data)
    values($1,$2,$3,'Uji Coba','1234567890123456','L','Solo','2019-01-01','Islam','Jalan Uji','TK Uji',
      '{"father":{"phone":"08123456789","name":"Ayah","nik":"secret"},"mother":{"name":"Ibu","phone":"08123456780","extra":3}}')`,reg,wave,owner);
  for(const type of ['kk','akta_kelahiran','pas_foto']){
    const path = base+type+'.pdf';
    await upload(path);
    await rows(`insert into registration_documents(registration_id,doc_type,storage_path,file_name,file_size,mime_type,status,revision_note)
      values($1,$2,$3,'lama.pdf',123,'application/pdf',$4,$5)`,reg,type,path,type==='kk'?'revision_needed':'verified',type==='kk'?'Buram':null);
  }
  await rows("update registrations set status='pending_verification'");
  await rows("update registration_waves set end_at=now()-interval '1 day'");
  await db.exec('set role authenticated');
});
after(()=>db?.close());

test('open includes flagged documents, rejects bypass and unrelated accounts',async()=>{
  for(const id of [owner,other,editor]) {
    await login(id);
    await assert.rejects(apply('open',0,request));
  }
  await login(staff);
  await assert.rejects(apply('open',0,{...request,fields:['father_nik']}));
  await assert.rejects(apply('open',0,{...request,note:''}));
  await assert.rejects(apply('open',0,{...request,note:'\n\n\t'}));
  assert.equal(await apply('open',0,request),1);
  roundId=(await first('select id from spmb_corrections')).id;
  assert.deepEqual((await first('select documents from spmb_corrections')).documents,{kk:'Buram'});
  await assert.rejects(apply('open',1,request));
  await assert.rejects(rows("update registrations set status='accepted'"));
  await assert.rejects(rows("update registration_documents set status='verified'"));
  await assert.rejects(rows("update spmb_corrections set fields='{}'"));
  for(const id of [other,editor]){
    await login(id);
    assert.deepEqual(await rows('select * from spmb_corrections'),[]);
    await assert.rejects(apply('save',1,{changes:{father_phone:'08111111111'}}));
    await assert.rejects(upload(nextPath()));
  }
});

test('atomic staged changes after closing, failed metadata preserves active object and references',async()=>{
  await login(owner);
  const before = await official(), untouched = await document('akta_kelahiran');
  await assert.rejects(apply('save',1,{changes:{mother_name:'X'}}));
  await assert.rejects(apply('save',1,{changes:{father_phone:'123'}}));
  assert.equal(await apply('save',1,{changes:{father_phone:'08111111111'}}),2);
  await assert.rejects(apply('save',1,{changes:{father_phone:'08122222222'}}));
  await assert.rejects(apply('submit',2));
  await assert.rejects(apply('save',2,{uploads:{kk:metadata(nextPath())}}));
  const activePath = (await document()).storage_path;
  assert.equal(activePath,oldPath);
  const path=nextPath();
  await upload(path);
  assert.equal(await apply('save',2,{uploads:{kk:metadata(path)}}),3);
  assert.deepEqual(await rows('delete from storage.objects returning name'),[]);
  assert.deepEqual(await official(),before);
  await assert.rejects(apply('submit',3,{changes:{father_phone:'08123456789'}}));
  assert.equal(await apply('submit',3,{changes:{father_phone:'08133333333'}}),4);
  await assert.rejects(apply('submit',3));
  const after=await official();
  assert.deepEqual(after.parent_data.mother, before.parent_data.mother);
  assert.equal(after.parent_data.father.phone,'08133333333');
  assert.equal(after.parent_data.father.nik,'secret');
  assert.equal(after.status,'pending_verification');
  assert.equal(after.registration_number,before.registration_number);
  assert.deepEqual(after.submitted_at,before.submitted_at);
  assert.deepEqual(await document('akta_kelahiran'),untouched);
  assert.equal((await document()).storage_path,path);
  assert.equal((await document()).status,'pending_verification');
  assert.deepEqual(await rows('delete from storage.objects returning name'),[{name:oldPath}]);
});

test('file-only cancellation discards proposals and rejects stale tabs in later rounds',async()=>{
  await login(staff);
  await assert.rejects(apply('open',4,{...request,fields:[]}));
  assert.equal(await apply('open',4,{...request,fields:[],documents:{kk:'Foto terpotong'}}),5);
  roundId=(await first('select id from spmb_corrections where closed_at is null')).id;
  await login(owner);
  const path=nextPath(), prior=await document();
  await upload(path);
  assert.equal(await apply('save',5,{uploads:{kk:metadata(path)}}),6);
  await login(staff);
  await assert.rejects(apply('cancel',6,{reason:'Salah'}));
  assert.equal(await apply('cancel',6,{reason:'Salah',confirmed:true}),7);
  assert.equal((await document()).storage_path,prior.storage_path);
  assert.equal((await document()).status,'pending_verification');
  assert.deepEqual(await rows('delete from storage.objects returning name'),[{name:path}]);
  assert.equal(await apply('open',7,request),8);
  await login(owner);
  await assert.rejects(apply('save',6,{changes:{father_phone:'08122222222'}}));
  assert.equal(await apply('submit',8,{changes:{father_phone:'08122222222'}}),9);
});

test('visible allowlist stays synchronized, whitespace and numerically unchanged scores do not complete a request',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {CORRECTION_FIELDS,correctionFieldComplete}=await import('../src/lib/schemas/spmb.schema.ts');
  const sql=await readFile(new URL('../supabase/migrations/20261213000003_spmb_corrections.sql',import.meta.url),'utf8');
  const fields=Object.keys(JSON.parse(sql.match(/limits constant jsonb := '([^']+)'/)[1]));
  assert.deepEqual(fields.sort(),Object.keys(CORRECTION_FIELDS).sort());
  assert.equal(correctionFieldComplete('average_score','95.00','95'),false);
  assert.equal(correctionFieldComplete('full_name',' Uji ','Uji'),false);
  assert.equal(correctionFieldComplete('father_nik','123',''),false);
  await login(staff);
  assert.equal(await apply('open',9,{...request,fields:['average_score','graduation_year','nik']}),10);
  await login(owner);
  await assert.rejects(apply('submit',10,{changes:{nik:'A',graduation_year:'2020',average_score:'99'}}));
  assert.equal(await apply('save',10,{changes:{average_score:'98.50',nik:'1234567890123457'}}),11);
  assert.equal(await apply('save',11,{changes:{nik:'1234567890123456'}}),12);
  assert.deepEqual((await first('select changes from spmb_corrections where closed_at is null')).changes,{average_score:'98.50'});
  assert.equal(await apply('submit',12,{changes:{nik:'1234567890123457',graduation_year:'2020'}}),13);
  assert.equal((await official()).graduation_year,2020);
});

test('legacy request requires confirmation, then year switch freezes changes and proposals',async()=>{
  const legacy=randomUUID();
  await db.exec("reset role; update academic_years set total_quota=2; update registration_waves set quota=2,end_at=now()+interval '1 day'");
  await rows("insert into registrations(id,wave_id,user_id,full_name,status) values($1,$2,$3,'Legacy','revision_needed')",legacy,wave,other);
  await rows(`insert into registration_documents(registration_id,doc_type,storage_path,file_name,file_size,mime_type,status)
      values($1,'kk',$2,'lama.pdf',123,'application/pdf','revision_needed')`,legacy,other+'/'+legacy+'/kk.pdf');
  await db.exec('set role authenticated');
  const legacyApply=async(action,version,payload)=>
    (await first('select apply_spmb_correction($1,$2,$3,$4) as version',legacy,action,version,payload)).version;
  await login(other);
  await assert.rejects(legacyApply('save',0,{changes:{father_phone:'08122222223'}}));
  await login(staff);
  assert.equal(await legacyApply('open',0,{...request,documents:{kk:'Perlu foto baru'}}),1);
  await login(other);
  const active=(await first('select id from spmb_corrections where closed_at is null')).id;
  const path=other+'/'+legacy+'/'+active+'/kk-'+randomUUID()+'.pdf';
  await rows(`insert into storage.objects(bucket_id,name,owner_id,metadata)
    values ('spmb-private',$1,$2,'{"size":123,"mimetype":"application/pdf"}')`,path,other);
  const before=await first('select * from registrations where id=$1',legacy);
  await db.exec("reset role; update academic_years set is_active=false, archived_at=now(); set role authenticated");
  await assert.rejects(legacyApply('save',1,{uploads:{kk:metadata(path)}}),/aktif/);
  await assert.rejects(rows("insert into storage.objects(bucket_id,name,owner_id) values ('spmb-private',$1,$2)",
    other+'/'+legacy+'/'+active+'/kk-'+randomUUID()+'.pdf',other));
  assert.deepEqual(await rows('delete from storage.objects returning name'),[]);
  await login(staff);
  await assert.rejects(legacyApply('cancel',1,{confirmed:true,reason:'Batal'}),/aktif/);
  assert.deepEqual(await first('select * from registrations where id=$1',legacy),before);
});

test('Storage failure or metadata conflict never removes original or previous proposal',async()=>{
  const {uploadPrivateSpmbDocument}=await import('../src/lib/server/services/private-storage.service.ts');
  const previous=nextPath();
  const removed=[];
  const params={userId:owner,registrationId:reg,docType:'kk',file:new File(['123'],'kk.pdf',{type:'application/pdf'}),correctionVersion:1};
  let mode='storage', uploaded;
  const chain={
    select(){return this},eq(){return this},is(){return this},
    maybeSingle:async()=>({data:{id:roundId,documents:{kk:'Buram'},uploads:{kk:metadata(previous)}}})
  };
  const client={
    from:()=>chain, rpc:async()=> mode==='metadata'?{error:{message:'Conflict'}}:{data:2},
    storage:{from:()=>({
      upload:async(path,bytes,options)=>{
        assert.equal(options.upsert,false);
        uploaded=path;
        return mode==='storage'?{error:{message:'Failed'}}:{};
      },
      remove:async paths=>{removed.push(...paths);return {}}
    })}
  };
  assert.ok((await uploadPrivateSpmbDocument(client,params)).error);
  assert.deepEqual(removed,[]);
  mode='metadata';
  assert.ok((await uploadPrivateSpmbDocument(client,params)).error);
  assert.deepEqual(removed,[uploaded]);
  assert.ok(!removed.includes(previous) && !removed.includes(oldPath));
  mode='ok';
  const saved=await uploadPrivateSpmbDocument(client,params);
  assert.equal(saved.version,2);
  assert.equal(saved.data.storage_path,uploaded);
  assert.equal(removed.at(-1),previous);
});

test('only committed opening and cancellation send one notice, email failure leaves RPC success',async()=>{
  const {registerHooks}=await import('node:module');
  const hooks=registerHooks({resolve(name,ctx,next){
    if (name==='#lib/server/services/mail.service') return {shortCircuit:true,url:'data:text/javascript,'+
      encodeURIComponent('export const calls=[];export const sendCorrectionEmail=async(...args)=>{calls.push(args);return {sent:false}}')};
    if(name.startsWith('#lib/'))return next(new URL('../src/lib/'+name.slice(5)+'.ts',import.meta.url).href,ctx);
    return next(name,ctx);
  }});
  const {applyCorrection}=await import('../src/lib/server/services/correction.service.ts');
  const {calls}=await import('#lib/server/services/mail.service');
  hooks.deregister();
  let round=null,fail=true;
  const client={
    from(table){return {
      select(){return this},eq(){return this},limit(){return this},order(){return this},
      maybeSingle:async()=>({data:table==='spmb_corrections'?round:table==='profiles'?{email:'owner@example.test'}:{user_id:owner,parent_data:{}}})
    }},
    rpc:async(_,args)=>fail?{error:{message:'conflict'}}:{data:args.expected_version+1}
  };
  assert.ok((await applyCorrection(client,reg,'open',0,request)).error);
  assert.deepEqual(calls,[]);
  fail=false;
  const result=await applyCorrection(client,reg,'open',0,request);
  assert.equal(result.version,1);
  assert.match(result.mailNote,/gagal/);
  round={version:1,fields:request.fields,uploads:{}};
  assert.equal((await applyCorrection(client,reg,'save',1,{changes:{father_phone:'08199999999'}})).version,2);
  round.version=2;
  assert.equal((await applyCorrection(client,reg,'cancel',2,{reason:'Salah',confirmed:true})).version,3);
  assert.deepEqual(calls,[
    ['owner@example.test','open','spmb-'+reg+'-1'],
    ['owner@example.test','cancel','spmb-'+reg+'-3']
  ]);
});
