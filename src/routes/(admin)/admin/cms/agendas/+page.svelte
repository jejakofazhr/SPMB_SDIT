<script lang="ts">
  import { enhance } from '$app/forms';
  import { Pencil, Trash2 } from '@lucide/svelte';
  import { EmptyState, SectionHeader, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Textarea } from '#lib/components/ui/textarea';
  import type { Agenda } from '#lib/types/database.types';
  import { formatDateID } from '#lib/utils/format';
  import type { ActionData, PageData } from './$types';

  interface Props {
    data: PageData;
    form: ActionData;
  }

  let { data, form }: Props = $props();
  let editing = $state<Agenda | null>(null);

  function toDatetimeLocal(iso: string | null | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().slice(0, 16);
  }
</script>

<svelte:head>
  <title>Manajemen Agenda Sekolah | Admin CMS</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <SectionHeader
    eyebrow="CMS Profil & Publikasi"
    headingLevel="h1"
    title="Agenda & Kalender Sekolah"
    subtitle="Jadwal yang disimpan otomatis tampil di widget Beranda dan mendukung ekspor .ics."
    actionLabel="Lihat /agendas"
    actionHref="/agendas"
  />

  {#if form?.success}
    <Alert variant="success" title="Berhasil">{form.success}</Alert>
  {/if}
  {#if form?.error}
    <Alert variant="destructive" title="Gagal">{form.error}</Alert>
  {/if}

  <div class="grid gap-6 lg:grid-cols-[420px_1fr]">
    <Card class="h-fit">
      <CardHeader>
        <CardTitle>{editing ? 'Sunting Agenda' : 'Tambah Agenda Baru'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          method="POST"
          action="?/save"
          use:enhance={() => {
            return async ({ result, update }) => {
              await update();
              if (result.type === 'success') editing = null;
            };
          }}
          class="space-y-4"
        >
          <input type="hidden" name="id" value={editing?.id ?? ''} />
          <div class="space-y-1.5">
            <Label for="ag-title">Judul Kegiatan</Label>
            <Input id="ag-title" name="title" value={editing?.title ?? ''} required />
          </div>
          <div class="space-y-1.5">
            <Label for="ag-loc">Lokasi</Label>
            <Input id="ag-loc" name="location" value={editing?.location ?? ''} placeholder="Aula SDIT / Lapangan Sekolah" />
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="ag-start">Waktu Mulai</Label>
              <Input id="ag-start" name="start_at" type="datetime-local" value={toDatetimeLocal(editing?.start_at)} required />
            </div>
            <div class="space-y-1.5">
              <Label for="ag-end">Waktu Selesai (Opsional)</Label>
              <Input id="ag-end" name="end_at" type="datetime-local" value={toDatetimeLocal(editing?.end_at)} />
            </div>
          </div>
          <div class="space-y-1.5">
            <Label for="ag-status">Status</Label>
            <select
              id="ag-status"
              name="status"
              value={editing?.status ?? 'upcoming'}
              class="flex min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              <option value="upcoming">Akan Datang</option>
              <option value="ongoing">Berlangsung</option>
              <option value="completed">Selesai</option>
            </select>
          </div>
          <div class="space-y-1.5">
            <Label for="ag-desc">Deskripsi</Label>
            <Textarea id="ag-desc" name="description" value={editing?.description ?? ''} rows={3} />
          </div>
          <label class="flex items-center gap-2 text-sm font-medium text-foreground">
            <input type="checkbox" name="is_featured" checked={editing?.is_featured ?? false} class="size-4 accent-primary" />
            Tandai sebagai agenda utama
          </label>
          <div class="flex gap-2">
            <Button type="submit">{editing ? 'Perbarui Agenda' : 'Simpan Agenda'}</Button>
            {#if editing}
              <Button type="button" variant="outline" onclick={() => { editing = null; }}>Batal</Button>
            {/if}
          </div>
        </form>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Daftar Agenda ({data.agendas.length})</CardTitle>
      </CardHeader>
      <CardContent class="space-y-3">
        {#if data.agendas.length > 0}
          {#each data.agendas as agenda}
            <div class="flex items-start justify-between gap-3 rounded-xl border border-border p-4">
              <div class="min-w-0 space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <StatusBadge status={agenda.status} showDot={false} />
                  <span class="text-xs text-muted-foreground tabular-nums">
                    {formatDateID(agenda.start_at)}
                  </span>
                </div>
                <p class="font-display text-sm font-bold text-foreground">{agenda.title}</p>
                {#if agenda.location}
                  <p class="text-xs text-muted-foreground">{agenda.location}</p>
                {/if}
              </div>
              <div class="flex shrink-0 gap-1.5">
                <Button type="button" variant="outline" size="sm" onclick={() => { editing = agenda; }} aria-label={`Sunting ${agenda.title}`}>
                  <Pencil class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
                <form method="POST" action="?/delete" use:enhance>
                  <input type="hidden" name="id" value={agenda.id} />
                  <Button type="submit" variant="destructive" size="sm" aria-label={`Hapus ${agenda.title}`}>
                    <Trash2 class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  </Button>
                </form>
              </div>
            </div>
          {/each}
        {:else}
          <EmptyState variant="empty" title="Belum ada agenda sekolah" />
        {/if}
      </CardContent>
    </Card>
  </div>
</div>
