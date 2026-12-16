<script lang="ts">
  import { pendingForm } from '#lib/actions/pending-form';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, SectionHeader } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { RegistrationWave } from '#lib/types/database.types';
  import { formatSpmbSchedule } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let editingWave = $state<RegistrationWave | null>(null);

  function toDatetimeLocal(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const wibOffset = 7 * 60 * 60 * 1000;
    return new Date(d.getTime() + wibOffset).toISOString().slice(0, 16);
  }
</script>

<svelte:head>
  <title>Gelombang Pendaftaran SPMB | Admin</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="SPMB Daring (Khusus Admin)"
    headingLevel="h1"
    title="Gelombang Pendaftaran SPMB"
    subtitle="Atur jadwal, kuota, dan status buka setiap gelombang pendaftaran."
    actionLabel="Lihat Halaman SPMB"
    actionHref="/spmb"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal memproses">{form.error}</Alert>
  {/if}

  <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
    <Card class="h-fit">
      <CardHeader>
        <CardTitle>{editingWave ? 'Sunting Gelombang' : 'Tambah Gelombang Pendaftaran'}</CardTitle>
      </CardHeader>
      <CardContent>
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
          <div class="space-y-1.5">
            <Label for="w-quota">Kuota Gelombang</Label>
            <Input
              id="w-quota"
              name="quota"
              type="number"
              min="1"
              max="5000"
              value={editingWave?.quota ?? 60}
              required
            />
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
      </CardContent>
    </Card>

    <Card>
      <CardHeader><CardTitle>Daftar Gelombang Pendaftaran</CardTitle></CardHeader>
      <CardContent class="space-y-3">
        {#if data.waves.length > 0}
          {#each data.waves as wave}
            {@const archived = data.archivedWaveIds.includes(wave.id)}
            {@const open = !archived && data.openWaveIds.includes(wave.id)}
            {@const used = data.waveCounts[wave.id] ?? 0}
            {@const remaining = Math.max(0, wave.quota - used)}
            <div class="flex flex-col gap-3 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <Badge variant={open ? 'secondary' : 'outline'}>
                    {archived ? 'Arsip' : open ? 'Dibuka' : 'Ditutup'}
                  </Badge>
                </div>
                <p class="font-display text-base font-bold text-foreground">{wave.name}</p>
                <p class="text-xs text-muted-foreground tabular-nums">
                  {formatSpmbSchedule(wave.start_at)} s.d. {formatSpmbSchedule(wave.end_at)} · Terisi {used}/{wave.quota} (Sisa {remaining})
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
            description="Tambahkan gelombang beserta jadwal dan kuota untuk membuka pendaftaran siswa."
          />
        {/if}
      </CardContent>
    </Card>
  </div>
</div>
