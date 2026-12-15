<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, MediaUploader, SectionHeader, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { Achievement, Extracurricular } from '#lib/types/database.types';
  import { formatDateID } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let activeTab = $state('prestasi');

  let editingAch = $state<Achievement | null>(null);
  let achImgUrl = $state('');

  let editingEks = $state<Extracurricular | null>(null);
  let eksImgUrl = $state('');
</script>

<svelte:head>
  <title>Prestasi & Ekstrakurikuler | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Prestasi & Ekstrakurikuler"
    actionLabel="Lihat /prestasi"
    actionHref="/prestasi"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <Tabs bind:value={activeTab}>
    <TabsList>
      <TabsTrigger value="prestasi">Prestasi ({data.achievements.length})</TabsTrigger>
      <TabsTrigger value="ekskul">Ekstrakurikuler ({data.extracurriculars.length})</TabsTrigger>
    </TabsList>

    <TabsContent value="prestasi" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card class="h-fit">
          <CardHeader>
            <CardTitle>{editingAch ? 'Sunting Prestasi' : 'Tambah Prestasi Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              method="POST"
              action="?/saveAchievement"
              use:pendingForm={() => {
                return async ({ result, update }) => {
                  await update();
                  if (result.type === 'success') {
                    editingAch = null;
                    achImgUrl = '';
                  }
                };
              }}
              class="space-y-4"
            >
              <input type="hidden" name="id" value={editingAch?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="ach-title">Judul Prestasi / Lomba</Label>
                <Input id="ach-title" name="title" value={editingAch?.title ?? ''} required />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="ach-rank">Peringkat</Label>
                  <Input id="ach-rank" name="rank_badge" value={editingAch?.rank_badge ?? 'Juara 1'} required />
                </div>
                <div class="space-y-1.5">
                  <Label for="ach-level">Tingkat</Label>
                  <select
                    id="ach-level"
                    name="level"
                    value={editingAch?.level ?? 'Kabupaten'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="Sekolah">Sekolah</option>
                    <option value="Kabupaten">Kabupaten</option>
                    <option value="Provinsi">Provinsi</option>
                    <option value="Nasional">Nasional</option>
                    <option value="Internasional">Internasional</option>
                  </select>
                </div>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="ach-cat">Kategori</Label>
                  <Input id="ach-cat" name="category" value={editingAch?.category ?? 'Akademik'} required />
                </div>
                <div class="space-y-1.5">
                  <Label for="ach-date">Tanggal</Label>
                  <Input
                    id="ach-date"
                    name="achieved_at"
                    type="date"
                    value={editingAch?.achieved_at ?? new Date().toISOString().slice(0, 10)}
                    required
                  />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="ach-student">Nama Siswa / Tim</Label>
                <Input id="ach-student" name="student_or_team" value={editingAch?.student_or_team ?? ''} />
              </div>
              <div class="space-y-2">
                <Label for="ach-img">URL Foto Prestasi</Label>
                <Input id="ach-img" name="image_url" bind:value={achImgUrl} />
                <MediaUploader
                  folder="achievements"
                  label="Unggah Foto Prestasi"
                  currentUrl={achImgUrl}
                  onUploaded={(info) => {
                    achImgUrl = info.publicUrl;
                  }}
                />
              </div>
              <div class="space-y-1.5">
                <Label for="ach-desc">Deskripsi</Label>
                <Textarea id="ach-desc" name="description" value={editingAch?.description ?? ''} rows={3} />
              </div>
              <div class="space-y-1.5">
                <Label for="ach-status">Status</Label>
                <select
                  id="ach-status"
                  name="status"
                  value={editingAch?.status ?? 'published'}
                  class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="published">Dipublikasikan</option>
                  <option value="draft">Draf</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
              <div class="flex gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingAch ? 'Perbarui' : 'Simpan Prestasi'}</Button>
                {#if editingAch}
                  <Button
                    type="button"
                    variant="outline"
                    onclick={() => {
                      editingAch = null;
                      achImgUrl = '';
                    }}
                  >
                    Batal
                  </Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Prestasi</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.achievements.length > 0}
              {#each data.achievements as item}
                <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent">{item.rank_badge}</Badge>
                      <Badge variant="secondary">{item.level}</Badge>
                      <StatusBadge status={item.status} showDot={false} />
                    </div>
                    <p class="font-display text-sm font-bold text-foreground">{item.title}</p>
                    <p class="text-xs text-muted-foreground tabular-nums">
                      {item.student_or_team || item.category} · {formatDateID(item.achieved_at)}
                    </p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onclick={() => {
                        editingAch = item;
                        achImgUrl = item.image_url ?? '';
                      }}
                      aria-label={`Sunting ${item.title}`}
                    >
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                    <form method="POST" action="?/deleteAchievement" use:pendingForm>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus ${item.title}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada data prestasi" />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="ekskul" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card class="h-fit">
          <CardHeader>
            <CardTitle>{editingEks ? 'Sunting Ekstrakurikuler' : 'Tambah Ekstrakurikuler Baru'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              method="POST"
              action="?/saveExtracurricular"
              use:pendingForm={() => {
                return async ({ result, update }) => {
                  await update();
                  if (result.type === 'success') {
                    editingEks = null;
                    eksImgUrl = '';
                  }
                };
              }}
              class="space-y-4"
            >
              <input type="hidden" name="id" value={editingEks?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="eks-name">Nama Ekstrakurikuler</Label>
                <Input id="eks-name" name="name" value={editingEks?.name ?? ''} required />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="eks-sched">Jadwal Latihan</Label>
                  <Input id="eks-sched" name="schedule" value={editingEks?.schedule ?? ''} placeholder="Sabtu, 08.00 - 10.00" />
                </div>
                <div class="space-y-1.5">
                  <Label for="eks-coach">Nama Pembina</Label>
                  <Input id="eks-coach" name="coach_name" value={editingEks?.coach_name ?? ''} />
                </div>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="eks-theme">Tema Warna</Label>
                  <select
                    id="eks-theme"
                    name="icon_theme"
                    value={editingEks?.icon_theme ?? 'emerald'}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="emerald">Emerald</option>
                    <option value="amber">Amber</option>
                    <option value="teal">Teal</option>
                    <option value="sky">Sky</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label for="eks-order">Urutan</Label>
                  <Input id="eks-order" name="sort_order" type="number" value={editingEks?.sort_order ?? 0} />
                </div>
              </div>
              <div class="space-y-2">
                <Label for="eks-img">URL Foto Kegiatan</Label>
                <Input id="eks-img" name="image_url" bind:value={eksImgUrl} />
                <MediaUploader
                  folder="extracurriculars"
                  label="Unggah Foto Ekskul"
                  currentUrl={eksImgUrl}
                  onUploaded={(info) => {
                    eksImgUrl = info.publicUrl;
                  }}
                />
              </div>
              <div class="space-y-1.5">
                <Label for="eks-desc">Deskripsi</Label>
                <Textarea id="eks-desc" name="description" value={editingEks?.description ?? ''} rows={3} />
              </div>
              <label class="flex items-center gap-2 text-sm font-medium text-foreground">
                <input type="checkbox" name="is_active" checked={editingEks ? editingEks.is_active : true} class="size-4 accent-primary" />
                Aktif ditampilkan
              </label>
              <div class="flex gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingEks ? 'Perbarui' : 'Simpan Ekskul'}</Button>
                {#if editingEks}
                  <Button
                    type="button"
                    variant="outline"
                    onclick={() => {
                      editingEks = null;
                      eksImgUrl = '';
                    }}
                  >
                    Batal
                  </Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Ekstrakurikuler</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.extracurriculars.length > 0}
              {#each data.extracurriculars as item}
                <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-3.5">
                  <div class="min-w-0 space-y-1">
                    <p class="font-display text-sm font-bold text-foreground">{item.name}</p>
                    <p class="text-xs text-muted-foreground">
                      {item.schedule || 'Jadwal belum diatur'} · {item.coach_name || 'Pembina belum diisi'}
                    </p>
                  </div>
                  <div class="flex shrink-0 gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onclick={() => {
                        editingEks = item;
                        eksImgUrl = item.image_url ?? '';
                      }}
                      aria-label={`Sunting ${item.name}`}
                    >
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    </Button>
                    <form method="POST" action="?/deleteExtracurricular" use:pendingForm>
                      <input type="hidden" name="id" value={item.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus ${item.name}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                </div>
              {/each}
            {:else}
              <EmptyState variant="empty" title="Belum ada data ekstrakurikuler" />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>
  </Tabs>
</div>
