import assert from 'node:assert/strict';
import test from 'node:test';
import { registerHooks } from 'node:module';
import { createClient } from '@supabase/supabase-js';
import ExcelJS from 'exceljs';

const hooks = registerHooks({
  resolve(name, ctx, next) {
    const mocks = {
      '#lib/server/supabase': "export const SPMB_STAFF_ROLES=['verifier'], ADMIN_PANEL_ROLES=['verifier'], CMS_STAFF_ROLES=[]",
      '#lib/server/services/mail.service': 'export const sendCorrectionEmail=()=>{throw Error()}, sendSpmbStatusEmail=()=>{throw Error()}'
    };
    if (mocks[name]) return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(mocks[name]) };
    if (name.startsWith('#lib/')) return next(new URL('../src/lib/' + name.slice(5) + '.ts', import.meta.url).href, ctx);
    return next(name,ctx);
  }
});
const { GET: download } = await import('../src/routes/api/spmb/export/+server.ts');
const { GET: search } = await import('../src/routes/api/admin/search/+server.ts');
const { load: dashboard } = await import('../src/routes/(admin)/admin/+page.server.ts');
const { load: list } = await import('../src/routes/(admin)/admin/spmb/pendaftar/+page.server.ts');
const detail = await import('../src/routes/(admin)/admin/spmb/pendaftar/[id]/+page.server.ts');
hooks.deregister();

const selectedYearIds = Array.from({length: 2003}, (_,i)=>'REG-'+i);
function event(params = '', active = true, cap = 1000) {
  const academic_years = [
    {id:'past', name:'2025/2026', is_active:false},
    {id:'now', name:'2026/2027', is_active:active},
    {id:'future', name:'2027/2028', is_active:false}
  ];
  const registration_waves = academic_years.slice(0,2).map(y=>({
    id:'w-'+y.id, academic_year_id:y.id, name:'Gelombang 1', year:y
  }));
  const registrations = ['OLD',...selectedYearIds].map((id,i)=>({
    id, registration_number:id, full_name:i<2?'Arif':'Lina', track:'reguler',
    created_at:new Date().toISOString(), status:i===2?'draft':'submitted',
    wave_id:i?'w-now':'w-past', wave:registration_waves[i?1:0]
  }));
  const supabase = createClient('https://example.test','dummy',{global:{fetch:async(input,options)=>{
    const url = new URL(input);
    const table = url.pathname.split('/').pop();
    let rows = {academic_years,registration_waves,registrations}[table] ?? [];
    const p = url.searchParams;
    for (const [key,v] of p) {
      if (v.startsWith('eq.')) rows = rows.filter(r=>String(key.split('.').reduce((o,k)=>o?.[k],r))===v.slice(3));
      if (v.startsWith('in.')) rows = rows.filter(r=>v.slice(4,-1).split(',').includes(r[key]));
      if (key==='or') rows = rows.filter(r=>r.full_name.includes(v.split('%')[1]));
    }
    const offset = Number(p.get('offset'));
    const headers = {'content-range':'*/'+rows.length};
    if(options.method==='HEAD') return new Response(null,{headers});
    return Response.json(rows.slice(offset, offset+Math.min(cap,Number(p.get('limit')??1000))),{headers});
  }}});
  return {locals:{supabase,user:{id:'staff'},profile:{role:'verifier'}},url:new URL('https://example.test/?'+params)};
}

test('CSV contains exactly the active year across response limits', async()=>{
  const lines=(await (await download(event('format=csv'))).text()).trim().split('\r\n');
  const exportedIds=lines.slice(1).map(line=>line.split(',')[1]);
  assert.deepEqual(exportedIds, selectedYearIds);
  assert.match(lines[1],/2026\/2027/);
});

test('archive Excel and quick search use selected year despite identical wave names', async()=>{
  const request=event('year=past&q=Arif',false);
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(await (await download(request)).arrayBuffer());
  assert.equal(wb.worksheets[0].rowCount,2);
  assert.ok(wb.worksheets[0].getRow(2).values.includes('2025/2026'));
  const {items}=await (await search(request)).json();
  assert.deepEqual(items.map(i=>i.id),['reg-OLD']);
  assert.match(items[0].href,/year=past/);
});

test('list totals precede pagination and follow search filters',async()=>{
  const result=await list(event('page=2'));
  assert.equal(result.summary.total,2003);
  assert.equal(result.registrations[0].id,'REG-200');
  assert.deepEqual(result.waves.map(w=>w.id),['w-now']);
  assert.equal((await list(event('q=Arif'))).summary.total,1);
});

test('a short PostgREST response does not truncate or overrun a list page',async()=>{
  for(const page of [1,2,11]){
    const result=await list(event('page='+page,true,73));
    assert.deepEqual(result.registrations.map(r=>r.id),selectedYearIds.slice((page-1)*200,page*200));
  }
});

test('invalid dashboard year stays scoped in registration links',async()=>{
  for (const year of ['','invalid&status=all']) {
    const d=await dashboard(event('year='+encodeURIComponent(year)));
    assert.equal(d.listUrl,'/admin/spmb/pendaftar?year='+encodeURIComponent(year));
  }
});

test('dashboard includes only selected registrations, excluding drafts from occupied seats',async()=>{
  const d=await dashboard(event());
  assert.equal(d.counts.totalRegistrations,2003);
  assert.equal(d.occupied,2002);
  assert.equal(d.pendingCount,2002);
  assert.equal(d.dailyTrend.reduce((sum,p)=>sum+p.count,0),2003);
  assert.equal((await dashboard(event('year=past'))).counts.totalRegistrations,1);
});

test('empty scope, mismatched wave and missing active year never broaden results',async()=>{
  for(const [params,active] of [['wave=w-past',true],['year=bad',true],['year=future',true],['',false]]) {
    const request=event(params+'&format=csv&q=Arif',active);
    assert.equal((await list(request)).summary.total,0);
    assert.equal((await (await download(request)).text()).trim().split('\r\n').length,1);
    if(!params.startsWith('wave')) {
      assert.equal((await dashboard(request)).counts.totalRegistrations,0);
      assert.deepEqual((await (await search(request)).json()).items,[]);
    }
  }
});

test('archive detail is read only and rejects stale actions before processing input',async()=>{
  const request={...event('year=past'),params:{id:'OLD'},request:{formData:async()=>new FormData()}};
  assert.equal((await detail.load(request)).readOnly,true);
  for(const action of [detail.actions.reviewDocument,detail.actions.decideRegistration]) {
    assert.equal((await action(request)).status,403);
  }
});
