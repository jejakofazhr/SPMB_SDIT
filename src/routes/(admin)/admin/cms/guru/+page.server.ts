import { fail } from '@sveltejs/kit';
import { staffMemberSchema } from '#lib/schemas/cms.schema';
import type { StaffMember } from '#lib/types/database.types';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  if (!locals.supabase) return { staff: [] as StaffMember[] };
  const { data } = await locals.supabase
    .from('staff_members')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('full_name', { ascending: true });
  return { staff: data ?? [] };
};

export const actions: Actions = {
  save: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const fd = await request.formData();
    const parsed = staffMemberSchema.safeParse({
      id: String(fd.get('id') ?? ''),
      full_name: String(fd.get('full_name') ?? ''),
      role_title: String(fd.get('role_title') ?? ''),
      department: String(fd.get('department') ?? 'guru_kelas'),
      photo_url: String(fd.get('photo_url') ?? ''),
      sort_order: fd.get('sort_order') ?? 0,
      is_active: fd.get('is_active') === 'on'
    });

    if (!parsed.success) {
      return fail(400, { error: 'Periksa nama, jabatan, dan bidang guru/staf.' });
    }

    const payload = {
      full_name: parsed.data.full_name,
      role_title: parsed.data.role_title,
      department: parsed.data.department,
      photo_url: parsed.data.photo_url || null,
      sort_order: parsed.data.sort_order,
      is_active: parsed.data.is_active
    };

    const query = parsed.data.id
      ? locals.supabase.from('staff_members').update(payload).eq('id', parsed.data.id)
      : locals.supabase.from('staff_members').insert(payload);

    const { error } = await query;
    if (error) return fail(500, { error: error.message });
    return { success: 'Data guru/staf berhasil disimpan.' };
  },

  delete: async ({ request, locals }) => {
    if (!locals.supabase) return fail(503, { error: 'Koneksi Supabase belum aktif.' });
    const id = String((await request.formData()).get('id') ?? '');
    if (!id) return fail(400, { error: 'ID guru/staf tidak valid.' });
    const { error } = await locals.supabase.from('staff_members').delete().eq('id', id);
    if (error) return fail(500, { error: error.message });
    return { success: 'Data guru/staf berhasil dihapus.' };
  }
};
