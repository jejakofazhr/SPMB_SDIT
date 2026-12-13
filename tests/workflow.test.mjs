import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const hooks = registerHooks({
  resolve(name, ctx, next) {
    const mocks = {
      '#lib/server/supabase': "export const SPMB_STAFF_ROLES=['admin','verifier']",
      '#lib/server/services/cms.service': "export const getSiteSettings=()=>({})",
      '#lib/server/services/mail.service': "export const sent=[], sendSpmbStatusEmail=m=>{sent.push(m);return {sent:true}}, sendCorrectionEmail=()=>({sent:true})"
    };
    if (mocks[name]) return {shortCircuit:true,url:'data:text/javascript,'+encodeURIComponent(mocks[name])};
    if (name.startsWith('#lib/')) return next(new URL('../src/lib/'+name.slice(5)+'.ts',import.meta.url).href,ctx);
    return next(name,ctx);
  }
});
const schema = await import('../src/lib/schemas/spmb.schema.ts');
const {sent} = await import('#lib/server/services/mail.service');
const {actions: portal} = await import('../src/routes/(spmb)/portal/+page.server.ts');
const {actions: staff} = await import('../src/routes/(admin)/admin/spmb/pendaftar/[id]/+page.server.ts');
hooks.deregister();

const reg = {id:randomUUID(), wave_id:randomUUID(), user_id:randomUUID(), wave:{year:{is_active:true}},
  status:'revision_needed', nik:'1234567890123456', full_name:'Uji', gender:'L', religion:'Islam',
  birth_place:'Solo',birth_date:'2019-11-10',address:'Alamat uji',previous_school:'TK Uji',
  parent_data:{father:{name:'Ayah',phone:'081234567891'},mother:{name:'Ibu'}},track:'reguler'};
const nextNik = '2234567890123456';
const round = {fields:['nik'],documents:{kk:'Buram'},changes:{},uploads:{},version:3};
test('only requested items unlock, saved values resume and reverting reopens items',()=>{
  assert.equal(typeof schema.correctionProgress,'function');
  const progress = (r, values={},uploads={})=>schema.correctionProgress(reg,r,values,uploads);
  const {editableKeys,missing} = progress(round);
  assert.deepEqual(editableKeys,['nik','kk']);
  assert.deepEqual(missing,['nik','kk']);
  assert.deepEqual(progress({...round,fields:[]}).editableKeys,['kk']);
  assert.deepEqual(progress({...round,documents:{}}).editableKeys,['nik']);
  const saved = {...round,changes:{nik:nextNik},uploads:{kk:{file_name:'baru.pdf'}}};
  assert.deepEqual(schema.correctionProgress(reg,saved).missing,[]);
  assert.deepEqual(progress(saved,{nik:reg.nik},saved.uploads).missing,['nik']);
  assert.deepEqual(progress(saved,{nik:'invalid'},saved.uploads).missing,['nik']);
});

function event(inputs, role='student', record=reg, request=round, documents=[]) {
  const calls=[];
  const supabase=createClient('https://school.test','dummy',{global:{fetch:async(input,options)=>{
    const url=new URL(input);
    const table=url.pathname.split('/').pop();
    if(options.method==='POST'){
      calls.push(JSON.parse(options.body));
      return Response.json(4);
    }
    let rows=({registrations:[record],registration_documents:documents,spmb_corrections:request?[request]:[],profiles:[{email:'a@example.test'}]})[table]??[];
    if(table==='registrations'||table==='registration_documents') for(const [k,v] of url.searchParams){
      if(v.startsWith('eq.')) rows=rows.filter(row=>String(k.split('.').reduce((a,b)=>a?.[b],row))===v.slice(3));
    }
    if(options.method==='PATCH') for(const row of rows) Object.assign(row,JSON.parse(options.body));
    return Response.json(rows);
  }}});
  const fd=new FormData();
  for(const [k,v] of Object.entries({registration_id:reg.id,version:'3',...inputs})) fd.set(k,v);
  return {calls,params:{id:reg.id},locals:{supabase,user:{id:reg.user_id},profile:{role}},request:{formData:async()=>fd}};
}

for (const action of ['reviewDocument','decideRegistration']) {
  test(action+' rejects an old verifier tab after another requests corrections and student resubmits under same IDs',async()=>{
    const before='2026-12-13T00:00:00.123456+00:00';
    const after='2026-12-13T00:00:01.123456+00:00';
    const record={...reg,status:'pending_verification',updated_at:before};
    const doc={id:randomUUID(),registration_id:reg.id,status:'pending_verification',storage_path:'first.pdf',updated_at:before};
    const closed={...round,closed_at:after,version:5};
    const tab=updated_at=>event({document_id:doc.id,status:'verified',updated_at},'verifier',record,closed,[doc]);
    const old=tab(before);
    Object.assign(record,{updated_at:after,nik:nextNik});
    Object.assign(doc,{updated_at:after,storage_path:'replacement.pdf'});
    const target=action==='reviewDocument'?doc:record;
    const previous=sent.length;
    assert.equal((await staff[action](old)).status,409);
    assert.equal(target.status,'pending_verification');
    assert.equal(sent.length,previous);
    assert.ok((await staff[action](tab(after))).success);
    assert.equal(target.status,'verified');
    assert.equal(sent.length,previous+Number(action==='decideRegistration'));
  });
}

test('save and submit carry latest typed value, reject closed, duplicate or stale round, draft and archive',async()=>{
  assert.ok(portal?.correction);
  for(const action of ['save','submit']){
    const inputs={action,'change:nik':nextNik};
    const e=event(inputs);
    assert.equal((await portal.correction(e)).version,4);
    assert.deepEqual(e.calls,[{reg_id:reg.id,action,expected_version:3,payload:{changes:{nik:nextNik}}}]);
    for(const blocked of [
      event(inputs,'student',reg,null),event(inputs,'student',reg,{...round,version:4,closed_at:'today'}),
      event(inputs,'student',reg,{...round,version:5}),event(inputs,'student',{...reg,status:'draft'}),
      event(inputs,'student',{...reg,wave:{year:{is_active:false}}}),event(inputs,'editor'),
      event({...inputs,'change:mother_phone':'123'})
    ]) {
      assert.ok((await portal.correction(blocked)).status>=400);
      assert.deepEqual(blocked.calls,[]);
    }
  }
});

test('staff confirm legacy, cancel explicitly and cannot decide in open round',async()=>{
  assert.ok(staff.correction);
  const legacy=event({action:'open',version:'0',field:'nik',document:'kk','reason:kk':'Buram',note:'Cek KK'},'verifier',reg,null);
  assert.ok((await staff.correction(legacy)).success);
  assert.deepEqual(legacy.calls[0].payload,{fields:['nik'],documents:{kk:'Buram'},note:'Cek KK'});
  const inputs={action:'cancel',reason:'Kesalahan'};
  assert.equal((await staff.correction(event(inputs,'admin'))).status,400);
  const cancel=event({...inputs,confirmed:'on'},'admin');
  assert.ok((await staff.correction(cancel)).success);
  assert.deepEqual(cancel.calls[0].payload,{reason:'Kesalahan',confirmed:true});
  assert.equal((await staff.decideRegistration(event({status:'verified'},'admin'))).status,409);
});

test('legacy revision cannot be decided before confirmation and archive rejects new requests',async()=>{
  const legacy=event({status:'verified'},'admin',reg,null);
  assert.equal((await staff.decideRegistration(legacy)).status,409);
  assert.deepEqual(legacy.calls,[]);
  const archived=event({action:'open',version:0,field:'nik',note:'Uji'},'admin',
    {...reg,status:'pending_verification',wave:{year:{is_active:false}}},null);
  assert.equal((await staff.correction(archived)).status,403);
  assert.deepEqual(archived.calls,[]);
});
