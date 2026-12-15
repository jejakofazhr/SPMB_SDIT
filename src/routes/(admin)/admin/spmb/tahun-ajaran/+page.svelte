<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { AcademicYear, RegistrationWave } from '#lib/types/database.types';
  import { formatDateID, formatNumberID } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let activeTab = $state('years');
  let editingYear = $state<AcademicYear | null>(null);
  let editingWave = $state<RegistrationWave | null>(null);

  const editableYears = $derived(data.years.filter((y) => !data.archivedIds.includes(y.id)));
  const yearNameById = $derived(
    Object.fromEntries(data.years.map((y) => [y.id, y.name])) as Record<string, string>
  );

  function toDatetimeLocal(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const offset = -7 * 60 * 60000; // WIB
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  }
</script>

<svelte:head>
  <title>Tahun Ajaran & Kuota SPMB | Admin</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="SPMB Daring (Khusus Admin)"
    headingLevel="h1"
    title="Tahun Ajaran & Gelombang SPMB"
    subtitle="Aktifkan satu tahun ajaran dan buka gelombang pendaftaran beserta kuota agar pendaftar dapat mulai mendaftar."
    actionLabel="Lihat /spmb"
    actionHref="/spmb"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal menyimpan">{form.error}</Alert>
  {/if}

  <Tabs bind:value={activeTab}>
    <TabsList>
      <TabsTrigger value="years">Tahun Ajaran ({data.years.length})</TabsTrigger>
      <TabsTrigger value="waves">Gelombang & Kuota ({data.waves.length})</TabsTrigger>
    </TabsList>

    <TabsContent value="years" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[400px_1fr]">
        <Card class="h-fit">
          <CardHeader>
            <CardTitle>{editingYear ? 'Sunting Tahun Ajaran' : 'Tambah Tahun Ajaran'}</CardTitle>
            <CardDescription>Mengaktifkan tahun baru akan mengarsipkan tahun aktif secara permanen.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              method="POST"
              action="?/saveYear"
              use:pendingForm={() => {
                return async ({ result, update }) => {
                  await update();
                  if (result.type === 'success') editingYear = null;
                };
              }}
              class="space-y-4"
            >
              <input type="hidden" name="id" value={editingYear?.id ?? ''} />
              <div class="space-y-1.5">
                <Label for="ay-name">Nama Tahun Ajaran</Label>
                <Input
                  id="ay-name"
                  name="name"
                  value={editingYear?.name ?? ''}
                  placeholder="2026/2027"
                  required
                />
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label for="ay-start">Tanggal Mulai</Label>
                  <Input
                    id="ay-start"
                    name="start_date"
                    type="date"
                    value={editingYear?.start_date ?? ''}
                    required
                  />
                </div>
                <div class="space-y-1.5">
                  <Label for="ay-end">Tanggal Selesai</Label>
                  <Input
                    id="ay-end"
                    name="end_date"
                    type="date"
                    value={editingYear?.end_date ?? ''}
                    required
                  />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="ay-quota">Total Kuota Siswa</Label>
                <Input
                  id="ay-quota"
                  name="total_quota"
                  type="number"
                  min="1"
                  value={editingYear?.total_quota ?? 120}
                  required
                />
              </div>
              <label class="flex items-center gap-2 text-sm font-medium text-foreground">
                <input
                  type="checkbox"
                  name="is_active"
                  checked={editingYear?.is_active ?? false}
                  class="size-4 accent-primary"
                />
                {editingYear?.is_active ? 'Tetap aktif (hapus centang untuk mengarsipkan permanen)' : 'Aktifkan tahun ajaran'}
              </label>
              <div class="flex gap-2">
                <Button type="submit" pendingLabel="Menyimpan…">{editingYear ? 'Perbarui' : 'Simpan Tahun Ajaran'}</Button>
                {#if editingYear}
                  <Button type="button" variant="outline" onclick={() => { editingYear = null; }}>
                    Batal
                  </Button>
                {/if}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Tahun Ajaran</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.years.length > 0}
              {#each data.years as year}
                <div class="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div class="space-y-1">
                    <div class="flex items-center gap-2">
                      <p class="font-display text-base font-bold text-foreground">{year.name}</p>
                      <Badge variant={year.is_active ? 'secondary' : 'outline'}>
                        {year.is_active ? 'Aktif' : data.archivedIds.includes(year.id) ? 'Arsip' : 'Persiapan'}
                      </Badge>
                    </div>
                    <p class="text-xs text-muted-foreground tabular-nums">
                      {formatDateID(year.start_date)} s.d. {formatDateID(year.end_date)} · Total Kuota {formatNumberID(year.total_quota)}
                    </p>
                  </div>
                  {#if !data.archivedIds.includes(year.id)}
                  <div class="flex shrink-0 gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => { editingYear = year; }}>
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Sunting
                    </Button>
                    {#if !year.is_active}
                    <form method="POST" action="?/deleteYear" use:pendingForm>
                      <input type="hidden" name="id" value={year.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus ${year.name}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                    {/if}
                  </div>
                  {/if}
                </div>
              {/each}
            {:else}
              <EmptyState
                variant="empty"
                title="Belum ada tahun ajaran"
                description="Buat tahun ajaran aktif terlebih dahulu sebelum menambahkan gelombang SPMB."
              />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>

    <TabsContent value="waves" class="mt-6">
      <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
        <Card class="h-fit">
          <CardHeader>
            <CardTitle>{editingWave ? 'Sunting Gelombang' : 'Tambah Gelombang Pendaftaran'}</CardTitle>
          </CardHeader>
          <CardContent>
            {#if editableYears.length === 0}
              <Alert variant="warning" title="Tahun ajaran belum dibuat">
                Buat minimal satu Tahun Ajaran pada tab sebelumnya agar gelombang dapat dikaitkan.
              </Alert>
            {:else}
              <form
                method="POST"
                action="?/saveWave"
                use:pendingForm={() => {
                  return async ({ result, update }) => {
                    await update();
                    if (result.type === 'success') editingWave = null;
                  };
                }}
                class="space-y-4"
              >
                <input type="hidden" name="id" value={editingWave?.id ?? ''} />
                <div class="space-y-1.5">
                  <Label for="w-year">Tahun Ajaran</Label>
                  <select
                    id="w-year"
                    name="academic_year_id"
                    value={editingWave?.academic_year_id ?? editableYears.find((y) => y.is_active)?.id ?? editableYears[0].id}
                    class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {#each editableYears as y}
                      <option value={y.id}>{y.name}{y.is_active ? ' (Aktif)' : ''}</option>
                    {/each}
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label for="w-name">Nama Gelombang</Label>
                  <Input
                    id="w-name"
                    name="name"
                    value={editingWave?.name ?? ''}
                    placeholder="Gelombang 1"
                    required
                  />
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="w-start">Waktu Buka (WIB)</Label>
                    <Input
                      id="w-start"
                      name="start_at"
                      type="datetime-local"
                      value={toDatetimeLocal(editingWave?.start_at)}
                      required
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="w-end">Waktu Tutup (WIB)</Label>
                    <Input
                      id="w-end"
                      name="end_at"
                      type="datetime-local"
                      value={toDatetimeLocal(editingWave?.end_at)}
                      required
                    />
                  </div>
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label for="w-quota">Kuota Gelombang</Label>
                    <Input
                      id="w-quota"
                      name="quota"
                      type="number"
                      min="1"
                      value={editingWave?.quota ?? 60}
                      required
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label for="w-fee">Biaya Pendaftaran (Rp)</Label>
                    <Input
                      id="w-fee"
                      name="registration_fee"
                      type="number"
                      min="0"
                      value={editingWave?.registration_fee ?? 0}
                    />
                  </div>
                </div>
                <div class="space-y-1.5">
                  <Label for="w-desc">Keterangan</Label>
                  <Textarea id="w-desc" name="description" value={editingWave?.description ?? ''} rows={2} />
                </div>
                <label class="flex items-center gap-2 text-sm font-medium text-foreground">
                  <input
                    type="checkbox"
                    name="is_active"
                    checked={editingWave ? editingWave.is_active : true}
                    class="size-4 accent-primary"
                  />
                  Gelombang dibuka untuk pendaftaran
                </label>
                <div class="flex gap-2">
                  <Button type="submit" pendingLabel="Menyimpan…">{editingWave ? 'Perbarui Gelombang' : 'Simpan Gelombang'}</Button>
                  {#if editingWave}
                    <Button type="button" variant="outline" onclick={() => { editingWave = null; }}>
                      Batal
                    </Button>
                  {/if}
                </div>
              </form>
            {/if}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Daftar Gelombang Pendaftaran</CardTitle></CardHeader>
          <CardContent class="space-y-3">
            {#if data.waves.length > 0}
              {#each data.waves as wave}
                {@const archived = data.archivedIds.includes(wave.academic_year_id)}
                {@const open = !archived && data.openWaveIds.includes(wave.id)}
                {@const used = data.waveCounts[wave.id] ?? 0}
                {@const remaining = Math.max(0, wave.quota - used)}
                <div class="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{yearNameById[wave.academic_year_id] ?? '-'}</Badge>
                      <Badge variant={open ? 'secondary' : 'outline'}>
                        {archived ? 'Arsip' : open ? 'Dibuka' : 'Ditutup'}
                      </Badge>
                    </div>
                    <p class="font-display text-base font-bold text-foreground">{wave.name}</p>
                    <p class="text-xs text-muted-foreground tabular-nums">
                      {formatDateID(wave.start_at)} s.d. {formatDateID(wave.end_at)} · Terisi {used}/{wave.quota} (Sisa {remaining})
                    </p>
                  </div>
                  {#if !archived}
                  <div class="flex shrink-0 gap-1.5">
                    <Button type="button" variant="outline" size="sm" onclick={() => { editingWave = wave; }}>
                      <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      Sunting
                    </Button>
                    <form method="POST" action="?/deleteWave" use:pendingForm>
                      <input type="hidden" name="id" value={wave.id} />
                      <Button type="submit" pendingLabel="Menghapus…" variant="destructive" size="sm" aria-label={`Hapus ${wave.name}`}>
                        <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </form>
                  </div>
                  {/if}
                </div>
              {/each}
            {:else}
              <EmptyState
                variant="empty"
                title="Belum ada gelombang pendaftaran"
                description="Tambahkan Gelombang 1 pada Tahun Ajaran aktif untuk membuka pendaftaran siswa."
              />
            {/if}
          </CardContent>
        </Card>
      </div>
    </TabsContent>
  </Tabs>
</div>
