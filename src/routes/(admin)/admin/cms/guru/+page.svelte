<script lang="ts">
  import { enhance } from '$app/forms';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, MediaUploader, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import type { StaffDepartment, StaffMember } from '#lib/types/database.types';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();

  let editing = $state<StaffMember | null>(null);
  let photoUrl = $state('');

  const deptLabel: Record<StaffDepartment, string> = {
    pimpinan: 'Pimpinan',
    guru_kelas: 'Guru Kelas',
    tahfidz: 'Guru Tahfidz',
    staf: 'Staf & TU'
  };

  function startEdit(member: StaffMember) {
    editing = member;
    photoUrl = member.photo_url ?? '';
  }

  function resetForm() {
    editing = null;
    photoUrl = '';
  }
</script>

<svelte:head>
  <title>Manajemen Guru & Staf | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Manajemen Guru & Staf"
    subtitle="Kelola direktori pendidik dan tenaga kependidikan yang tampil pada halaman publik /guru."
    actionLabel="Lihat /guru"
    actionHref="/guru"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <div class="grid gap-6 lg:grid-cols-[400px_1fr]">
    <Card class="h-fit">
      <CardHeader>
        <CardTitle>{editing ? 'Sunting Data Guru / Staf' : 'Tambah Guru / Staf Baru'}</CardTitle>
        <CardDescription>Satu formulir terpadu untuk tambah dan ubah data.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          method="POST"
          action="?/save"
          use:enhance={() => {
            return async ({ result, update }) => {
              await update();
              if (result.type === 'success') resetForm();
            };
          }}
          class="space-y-4"
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />

          <div class="space-y-1.5">
            <Label for="staff-name">Nama Lengkap & Gelar</Label>
            <Input id="staff-name" name="full_name" value={editing?.full_name ?? ''} required />
          </div>

          <div class="space-y-1.5">
            <Label for="staff-role">Jabatan / Bidang Tugas</Label>
            <Input
              id="staff-role"
              name="role_title"
              value={editing?.role_title ?? ''}
              placeholder="Contoh: Wali Kelas 3A"
              required
            />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="staff-dept">Unit / Bidang</Label>
              <select
                id="staff-dept"
                name="department"
                value={editing?.department ?? 'guru_kelas'}
                class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="pimpinan">Pimpinan</option>
                <option value="guru_kelas">Guru Kelas</option>
                <option value="tahfidz">Guru Tahfidz</option>
                <option value="staf">Staf & TU</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label for="staff-order">Urutan Tampil</Label>
              <Input id="staff-order" name="sort_order" type="number" value={editing?.sort_order ?? 0} />
            </div>
          </div>

          <div class="space-y-2">
            <Label for="staff-photo">URL Foto Profil (Rasio 4:5)</Label>
            <Input id="staff-photo" name="photo_url" bind:value={photoUrl} />
            <MediaUploader
              folder="staff"
              label="Unggah Foto Guru / Staf"
              currentUrl={photoUrl}
              onUploaded={(info) => {
                photoUrl = info.publicUrl;
              }}
            />
          </div>

          <label class="flex items-center gap-2 text-sm font-medium text-foreground">
            <input type="checkbox" name="is_active" checked={editing ? editing.is_active : true} class="size-4 accent-primary" />
            Tampilkan di direktori publik
          </label>

          <div class="flex flex-wrap gap-2">
            <Button type="submit">{editing ? 'Perbarui Data' : 'Simpan Guru / Staf'}</Button>
            {#if editing}
              <Button type="button" variant="outline" onclick={resetForm}>Batal</Button>
            {/if}
          </div>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Daftar Guru & Staf ({data.staff.length})</CardTitle>
      </CardHeader>
      <CardContent class="space-y-3">
        {#if data.staff.length > 0}
          {#each data.staff as member}
            <div class="flex flex-col gap-3 rounded-xl border border-border p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-3.5">
                <div class="w-12 shrink-0">
                  <SmartImage
                    src={member.photo_url}
                    alt={member.full_name}
                    width={96}
                    height={120}
                    aspectClass="aspect-[4/5]"
                    fallbackLabel="4:5"
                  />
                </div>
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <Badge variant={member.department === 'pimpinan' ? 'secondary' : 'outline'}>
                      {deptLabel[member.department]}
                    </Badge>
                    {#if !member.is_active}
                      <Badge variant="destructive">Disembunyikan</Badge>
                    {/if}
                    <span class="text-xs text-muted-foreground">Urutan #{member.sort_order}</span>
                  </div>
                  <p class="mt-1 font-display text-sm font-bold text-foreground">{member.full_name}</p>
                  <p class="text-xs text-muted-foreground">{member.role_title}</p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" onclick={() => startEdit(member)}>
                  <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Sunting
                </Button>
                <form method="POST" action="?/delete" use:enhance>
                  <input type="hidden" name="id" value={member.id} />
                  <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus ${member.full_name}`}>
                    <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </form>
              </div>
            </div>
          {/each}
        {:else}
          <EmptyState
            variant="empty"
            title="Belum ada data guru & staf"
            description="Tambahkan pimpinan, guru kelas, guru tahfidz, dan staf melalui formulir di samping."
          />
        {/if}
      </CardContent>
    </Card>
  </div>
</div>
