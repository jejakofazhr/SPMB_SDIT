<script lang="ts">
  import YearFilter from '#lib/components/modules/admin/YearFilter.svelte';
  import {
    Award,
    Building2,
    CalendarDays,
    CalendarRange,
    ClipboardCheck,
    Clock,
    FileDown,
    Images,
    Newspaper,
    Settings,
    Users
  } from '@lucide/svelte';
  import { page } from '$app/state';
  import { EmptyState, SectionHeader, StatCard, StatusBadge } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';
  import { formatDateID, formatNumberID } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const denied = $derived(page.url.searchParams.get('denied') === '1');
  const role = $derived(data.profile?.role ?? 'admin');
  const canViewSpmb = $derived(role === 'admin' || role === 'verifier');

  const listUrl = $derived(data.listUrl);
  const quotaProgress = $derived(
    data.year && data.year.total_quota > 0
      ? Math.min(100, Math.round((data.occupied / data.year.total_quota) * 100))
      : undefined
  );

  const maxTrend = $derived(Math.max(1, ...data.dailyTrend.map((d) => d.count)));

  const quickModules = $derived(
    [
      {
        title: 'Pendaftar SPMB',
        desc: 'Antrean pendaftar, Split-Screen Verifier, dan ekspor Excel/CSV.',
        href: listUrl,
        icon: ClipboardCheck,
        visible: role === 'admin' || role === 'verifier'
      },
      {
        title: 'Tahun Ajaran & Kuota',
        desc: 'Atur tahun ajaran aktif, buka-tutup gelombang pendaftaran, dan kuota kursi.',
        href: '/admin/spmb/tahun-ajaran',
        icon: CalendarRange,
        visible: role === 'admin'
      },
      {
        title: 'Beranda & Profil Sekolah',
        desc: 'Visi, misi, sambutan kepala sekolah, hero slider, dan program unggulan.',
        href: '/admin/cms/profil',
        icon: Building2,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Guru & Staf',
        desc: 'Direktori pimpinan, wali kelas, guru tahfidz, dan tenaga kependidikan.',
        href: '/admin/cms/guru',
        icon: Users,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Berita & Pengumuman',
        desc: 'Tulis artikel baru, atur status draf/publikasi, dan sampul berita.',
        href: '/admin/cms/berita',
        icon: Newspaper,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Agenda Sekolah',
        desc: 'Kelola kalender kegiatan dan ekspor jadwal (.ics) untuk orang tua.',
        href: '/admin/cms/agendas',
        icon: CalendarDays,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Prestasi & Ekskul',
        desc: 'Catat capaian lomba siswa dan jadwal pembinaan ekstrakurikuler.',
        href: '/admin/cms/prestasi',
        icon: Award,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Galeri & Media Library',
        desc: 'Kelola album foto, video YouTube, dan pustaka berkas cms-public.',
        href: '/admin/cms/galeri',
        icon: Images,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Pusat Unduhan (PDF)',
        desc: 'Unggah brosur SPMB, kalender akademik, dan surat edaran resmi.',
        href: '/admin/cms/unduhan',
        icon: FileDown,
        visible: role === 'admin' || role === 'editor'
      },
      {
        title: 'Pengaturan & User',
        desc: 'Identitas situs, kontak WhatsApp, dan manajemen 4 peran pengguna.',
        href: '/admin/settings',
        icon: Settings,
        visible: role === 'admin'
      }
    ].filter((mod) => mod.visible)
  );
</script>

<svelte:head>
  <title>Ringkasan Admin | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="mx-auto max-w-7xl space-y-6">
  <div class="flex flex-wrap items-end justify-between gap-5">
    <SectionHeader
      headingLevel="h1"
      title="Ringkasan sekolah"
      subtitle={data.year ? `Tahun ajaran ${data.year.name}` : SCHOOL_IDENTITY.name}
    />
    {#if canViewSpmb}
      <div class="rounded-xl border bg-card p-2.5 shadow-xs">
        <YearFilter years={data.years} year={data.year} />
      </div>
    {/if}
  </div>

  {#if denied}
    <Alert variant="warning" title="Akses rute dibatasi">
      Peran akun Anda tidak memiliki izin untuk membuka modul tersebut.
    </Alert>
  {/if}

  <div class="grid gap-4 sm:grid-cols-2 {canViewSpmb ? 'xl:grid-cols-[1.6fr_repeat(3,minmax(0,1fr))]' : ''}">
    {#if canViewSpmb}
      <Card class="rounded-2xl border-brand-forest-deep bg-(image:--feature-surface) text-feature-foreground shadow-md sm:col-span-2 xl:col-span-1">
        <CardHeader class="flex flex-row items-start justify-between gap-2 pb-3">
          <CardTitle as="h2" class="text-sm font-medium text-feature-muted">Kuota pendaftaran</CardTitle>
          <div class="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-200">
            <ClipboardCheck class="size-5" aria-hidden="true" />
          </div>
        </CardHeader>
        <CardContent class="space-y-3">
          <p class="text-4xl font-semibold tracking-tight tabular-nums">
            {formatNumberID(data.occupied)}
            {#if data.year}<span class="text-base text-feature-muted">/ {formatNumberID(data.year.total_quota)} kursi</span>{/if}
          </p>
          {#if quotaProgress !== undefined}
            <div class="flex items-center justify-between gap-3 text-xs text-feature-muted">
              <span>Kursi terpakai</span>
              <span class="font-semibold tabular-nums">{quotaProgress}%</span>
            </div>
            <div class="h-2 overflow-hidden rounded-full bg-white/20" role="progressbar"
              aria-label="Kuota pendaftaran terpakai" aria-valuenow={quotaProgress} aria-valuemin={0} aria-valuemax={100}>
              <div class="h-full rounded-full bg-emerald-300" style:width={quotaProgress + '%'}></div>
            </div>
          {:else}
            <p class="text-sm text-feature-muted">Belum ada tahun ajaran yang dipilih.</p>
          {/if}
        </CardContent>
      </Card>
    {/if}
    {#if canViewSpmb}
    <StatCard
      label="Antrean Verifikasi"
      value={formatNumberID(data.pendingCount)}
      icon={Clock}
      hint="Menunggu pemeriksaan berkas"
      class="rounded-2xl shadow-xs"
    />
    {/if}
    <StatCard
      label="Berita Dipublikasikan"
      value={formatNumberID(data.counts.publishedPosts)}
      icon={Newspaper}
      hint="Tayang di situs sekolah"
      class="rounded-2xl shadow-xs"
    />
    <StatCard
      label="Agenda Aktif"
      value={formatNumberID(data.counts.upcomingAgendas)}
      icon={CalendarDays}
      class="rounded-2xl shadow-xs"
      hint={`Guru aktif: ${formatNumberID(data.counts.activeStaff)} · PDF: ${formatNumberID(data.counts.activeDownloads)}`}
    />
  </div>

  {#if canViewSpmb}
    <div class="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      <Card class="rounded-2xl shadow-xs">
        <CardHeader>
          <CardTitle>Tren Pendaftaran Harian (14 Hari Terakhir)</CardTitle>
          <CardDescription>Jumlah pendaftar baru setiap hari.</CardDescription>
        </CardHeader>
        <CardContent>
          <div class="flex h-44 items-end gap-1.5 pt-4" role="img" aria-label="Grafik tren pendaftaran 14 hari terakhir">
            {#each data.dailyTrend as point}
              {@const barPct = point.count > 0 ? Math.max(12, Math.round((point.count / maxTrend) * 100)) : 4}
              <div class="flex flex-1 flex-col items-center gap-1.5">
                <span class="text-[10px] font-bold tabular-nums text-muted-foreground">
                  {point.count > 0 ? point.count : ''}
                </span>
                <div class="flex h-28 w-full items-end">
                  <div
                    class={`w-full rounded-t-md transition-all ${
                      point.count > 0 ? 'bg-primary' : 'bg-muted'
                    }`}
                    style={`height: ${barPct}%`}
                    title={`${point.label}: ${point.count} pendaftar`}
                  ></div>
                </div>
                <span class="hidden text-[9px] text-muted-foreground sm:block">
                  {point.label.split(' ')[0]}
                </span>
              </div>
            {/each}
          </div>
        </CardContent>
      </Card>

      <Card class="rounded-2xl shadow-xs">
        <CardHeader class="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle>Antrean Verifikasi Prioritas</CardTitle>
            <CardDescription>Pendaftar terlama yang menunggu verifikasi.</CardDescription>
          </div>
          <Button href={`${listUrl}${listUrl.includes('?') ? '&' : '?'}status=pending`} variant="ghost" size="sm">
            Semua
          </Button>
        </CardHeader>
        <CardContent class="space-y-2.5">
          {#if data.pendingQueue.length > 0}
            {#each data.pendingQueue as reg}
              <a
                href={`/admin/spmb/pendaftar/${reg.id}?year=${data.year?.id}`}
                class="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/60 p-3 transition-colors hover:border-primary hover:bg-muted"
              >
                <div class="min-w-0">
                  <p class="truncate font-display text-sm font-bold text-foreground">
                    {reg.full_name}
                  </p>
                  <p class="text-xs text-muted-foreground tabular-nums">
                    {reg.registration_number} · {formatDateID(reg.submitted_at ?? reg.created_at)}
                  </p>
                </div>
                <StatusBadge status={reg.status} showDot={false} />
              </a>
            {/each}
          {:else}
            <EmptyState
              variant="empty"
              title="Antrean verifikasi kosong"
              description="Semua pendaftar yang masuk sudah diperiksa atau belum ada pengajuan baru."
            />
          {/if}
        </CardContent>
      </Card>
    </div>
  {/if}

  <div class="space-y-4">
    <h2 class="font-display text-lg font-bold text-foreground">Akses Cepat Modul CMS & SPMB</h2>
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {#each quickModules as mod}
        {@const Icon = mod.icon}
        <a href={mod.href} class="group block">
          <Card class="h-full rounded-2xl shadow-xs transition-colors group-hover:border-primary">
            <CardHeader class="pb-2">
              <div class="mb-2 flex size-10 items-center justify-center rounded-xl bg-secondary text-primary">
                <Icon class="size-5" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <CardTitle class="text-base group-hover:text-primary">{mod.title}</CardTitle>
              <CardDescription>{mod.desc}</CardDescription>
            </CardHeader>
            <CardContent class="pt-0 text-xs font-semibold text-primary">Buka modul</CardContent>
          </Card>
        </a>
      {/each}
    </div>
  </div>
</div>
