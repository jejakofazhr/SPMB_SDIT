<script lang="ts">
  import YearFilter from '#lib/components/modules/admin/YearFilter.svelte';
  import { ClipboardCheck, Download, Eye, Search, Users, AlertTriangle, CheckCircle2 } from '@lucide/svelte';
  import { EmptyState, SectionHeader, StatCard, StatusBadge } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { SELECTION_TRACK_META } from '#lib/schemas/spmb.schema';
  import { formatDateID, formatNumberID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  const waveNameById = $derived(
    Object.fromEntries(data.waves.map((w) => [w.id, w.name])) as Record<string, string>
  );

  function reportParams() {
    const params = new URLSearchParams({ year: data.year?.id ?? '' });
    if (data.filters.q) params.set('q', data.filters.q);
    if (data.filters.status !== 'all') params.set('status', data.filters.status);
    if (data.filters.track !== 'all') params.set('track', data.filters.track);
    if (data.filters.waveId !== 'all') params.set('wave', data.filters.waveId);
    return params;
  }

  function buildExportUrl(format: 'xlsx' | 'csv') {
    const params = reportParams();
    params.set('format', format);
    return `/api/spmb/export?${params}`;
  }

  function pageUrl(page: number) {
    const params = reportParams();
    params.set('page', String(page));
    return `?${params}`;
  }
</script>

<svelte:head>
  <title>Daftar Pendaftar SPMB | Admin</title>
</svelte:head>

<div class="mx-auto max-w-6xl space-y-6">
  <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <SectionHeader
      eyebrow="SPMB Daring · Antrean Verifikasi"
      headingLevel="h1"
      title="Data Pendaftar SPMB"
      subtitle="Cari calon siswa berdasarkan nama, nomor registrasi, atau NISN, lalu tinjau berkas di Split-Screen Verifier."
    />
    <div class="flex shrink-0 flex-wrap gap-2">
      <Button href={buildExportUrl('xlsx')} variant="default" size="sm">
        <Download class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Ekspor Excel (.xlsx)
      </Button>
      <Button href={buildExportUrl('csv')} variant="outline" size="sm">
        <Download class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Ekspor CSV
      </Button>
    </div>
  </div>

  <YearFilter years={data.years} year={data.year} />
  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
    <StatCard label="Total Pendaftar" value={formatNumberID(data.summary.total)} icon={Users} />
    <StatCard
      label="Antrean Verifikasi"
      value={formatNumberID(data.summary.pending)}
      icon={ClipboardCheck}
    />
    <StatCard
      label="Perlu Revisi"
      value={formatNumberID(data.summary.revision)}
      icon={AlertTriangle}
    />
    <StatCard
      label="Terverifikasi / Diterima"
      value={formatNumberID(data.summary.verified + data.summary.accepted)}
      icon={CheckCircle2}
    />
  </div>

  <Card>
    <CardContent class="pt-6">
      <form method="GET" action="/admin/spmb/pendaftar" class="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
        <input type="hidden" name="year" value={data.year?.id ?? ''} />
        <div class="relative">
          <Search
            class="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <label for="spmb-q" class="sr-only">Cari nama, nomor registrasi, atau NISN</label>
          <Input
            id="spmb-q"
            name="q"
            type="search"
            value={data.filters.q}
            placeholder="Cari nama, SPMB-2026-..., atau NISN..."
            class="pl-10"
          />
        </div>

        <select
          name="wave"
          aria-label="Filter gelombang"
          value={data.filters.waveId}
          class="min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Gelombang</option>
          {#each data.waves as wave}
            <option value={wave.id}>{wave.name}</option>
          {/each}
        </select>

        <select
          name="track"
          aria-label="Filter jalur seleksi"
          value={data.filters.track}
          class="min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Jalur</option>
          <option value="reguler">Reguler</option>
          <option value="prestasi">Prestasi</option>
          <option value="afirmasi">Afirmasi</option>
          <option value="zonasi">Zonasi</option>
        </select>

        <select
          name="status"
          aria-label="Filter status pendaftaran"
          value={data.filters.status}
          class="min-h-11 rounded-lg border border-input bg-background px-3 text-sm"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Antrean Verifikasi</option>
          <option value="submitted">Dikirim</option>
          <option value="draft">Draf</option>
          <option value="pending_verification">Menunggu Verifikasi</option>
          <option value="revision_needed">Perlu Revisi</option>
          <option value="verified">Terverifikasi</option>
          <option value="accepted">Diterima</option>
          <option value="rejected">Ditolak</option>
        </select>

        <Button type="submit">Terapkan</Button>
      </form>
    </CardContent>
  </Card>

  {#if data.registrations.length > 0}
    <Card class="overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[760px] text-left text-sm">
          <thead class="border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              <th class="px-5 py-3.5">No. Registrasi</th>
              <th class="px-5 py-3.5">Calon Siswa</th>
              <th class="px-5 py-3.5">Gelombang & Jalur</th>
              <th class="px-5 py-3.5">Status</th>
              <th class="px-5 py-3.5">Tanggal</th>
              <th class="px-5 py-3.5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            {#each data.registrations as reg}
              <tr class="hover:bg-muted/30">
                <td class="px-5 py-4 font-mono text-xs font-bold text-primary">
                  {reg.registration_number}
                </td>
                <td class="px-5 py-4">
                  <p class="font-display font-bold text-foreground">{reg.full_name}</p>
                  <p class="text-xs text-muted-foreground">
                    {reg.previous_school || 'Asal sekolah belum diisi'}
                  </p>
                </td>
                <td class="px-5 py-4">
                  <p class="text-xs font-semibold text-foreground">
                    {waveNameById[reg.wave_id] ?? '-'}
                  </p>
                  <Badge variant="outline" class="mt-1">
                    {SELECTION_TRACK_META[reg.track].label}
                  </Badge>
                </td>
                <td class="px-5 py-4">
                  <StatusBadge status={reg.status} />
                </td>
                <td class="px-5 py-4 text-xs text-muted-foreground tabular-nums">
                  {formatDateID(reg.submitted_at ?? reg.created_at)}
                </td>
                <td class="px-5 py-4 text-right">
                  <Button href={`/admin/spmb/pendaftar/${reg.id}?year=${data.year?.id}`} variant="outline" size="sm">
                    <Eye class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                    Tinjau
                  </Button>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </Card>
    {#if data.summary.total > data.pageSize}
      <nav aria-label="Halaman pendaftar" class="flex items-center justify-end gap-3 text-sm">
        {#if data.page > 1}<Button href={pageUrl(data.page - 1)} variant="outline">Sebelumnya</Button>{/if}
        Halaman {data.page} dari {Math.ceil(data.summary.total / data.pageSize)}
        {#if data.page * data.pageSize < data.summary.total}
          <Button href={pageUrl(data.page + 1)} variant="outline">Berikutnya</Button>
        {/if}
      </nav>
    {/if}
  {:else}
    <EmptyState
      variant="empty"
      title="Belum ada data pendaftar"
      description="Pendaftar baru dari Portal Siswa SPMB akan otomatis masuk ke daftar antrean ini."
    />
  {/if}
</div>
