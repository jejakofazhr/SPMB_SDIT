<script lang="ts">
  import {
    ArrowLeft,
    Check,
    Copy,
    ShieldCheck,
    Users,
    FileText,
    CalendarDays
  } from '@lucide/svelte';
  import {
    ConfirmDialog,
    EmptyState,
    SectionHeader,
    SmartImage,
    StatCard,
    StatusBadge
  } from '#lib/components/shared';
  import { Alert } from '#lib/components/ui/alert';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { Input } from '#lib/components/ui/input';
  import { Label } from '#lib/components/ui/label';
  import { Separator } from '#lib/components/ui/separator';
  import { Tabs, TabsContent, TabsList, TabsTrigger } from '#lib/components/ui/tabs';
  import { Textarea } from '#lib/components/ui/textarea';
  import { filterAdminNavByRole, SCHOOL_IDENTITY } from '#lib/config/navigation';
  import {
    ROLE_REGISTRY,
    STATUS_REGISTRY,
    type SystemStatus
  } from '#lib/config/status-registry';
  import type { UserRole } from '#lib/types/database.types';
  import { formatDateID, formatFileSize } from '#lib/utils/format';

  const colorTokens = [
    { name: 'Deep Forest', varName: '--brand-forest', hex: '#0A362C', lightText: true },
    { name: 'Primary Emerald', varName: '--primary', hex: '#047857', lightText: true },
    { name: 'Emerald Hover', varName: '--primary-hover', hex: '#065F46', lightText: true },
    { name: 'Accent Amber', varName: '--accent', hex: '#F59E0B', lightText: false },
    { name: 'Muted Surface', varName: '--muted', hex: '#F4F7F5', lightText: false },
    { name: 'Card Surface', varName: '--card', hex: '#FFFFFF', lightText: false },
    { name: 'Structural Border', varName: '--border', hex: '#DCE5E0', lightText: false },
    { name: 'Foreground Ink', varName: '--foreground', hex: '#0F1D17', lightText: true }
  ] as const;

  const statuses = Object.keys(STATUS_REGISTRY) as SystemStatus[];
  const allRoles: UserRole[] = ['student', 'editor', 'verifier', 'admin'];
  const staffPreviewRoles: UserRole[] = ['admin', 'editor', 'verifier'];

  let copiedHex = $state<string | null>(null);
  let activeStateTab = $state('empty');
  let retryCount = $state(0);
  let dialogOpen = $state(false);
  let dialogResult = $state('Belum ada aksi dialog.');
  let previewRole = $state<UserRole>('admin');
  let sampleTitle = $state('');
  let sampleNotes = $state('');

  const filteredSidebarGroups = $derived(filterAdminNavByRole(previewRole));
  const sampleFormattedDate = formatDateID('2026-12-03T08:00:00+07:00');
  const sampleFormattedSize = formatFileSize(2457600);

  async function copyHex(hex: string) {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(hex);
      }
      copiedHex = hex;
      setTimeout(() => {
        if (copiedHex === hex) copiedHex = null;
      }, 1800);
    } catch {
      copiedHex = hex;
    }
  }
</script>

<svelte:head>
  <title>Design System Emerald Academic | {SCHOOL_IDENTITY.name}</title>
</svelte:head>

<div class="min-h-screen bg-muted">
  <header class="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xs">
    <div class="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
      <div class="flex items-center gap-3">
        <a
          href="/"
          class="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted"
        >
          <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
          Beranda
        </a>
        <div class="hidden sm:block">
          <p class="font-display text-sm font-bold text-foreground">
            Emerald Academic Design System
          </p>
          <p class="text-xs text-muted-foreground">{SCHOOL_IDENTITY.name}</p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <Button href="/login" variant="outline" size="sm">Masuk</Button>
        <Button href="/register" variant="cta" size="sm">Daftar SPMB</Button>
      </div>
    </div>
  </header>

  <main class="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
    <section class="space-y-6">
      <SectionHeader
        eyebrow="Layer 0 · Token & Tipografi"
        headingLevel="h1"
        title="Pratinjau Sistem Desain Emerald Academic"
        subtitle="Verifikasi palet warna, skala tipografi Poppins, komponen Layer 1 + Layer 2, 3 state antarmuka (Empty, Loading, Error), serta visibilitas Sidebar Admin per peran."
      />

      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {#each colorTokens as token}
          <button
            type="button"
            onclick={() => copyHex(token.hex)}
            aria-label={`Salin warna ${token.name} ${token.hex}`}
            class="group flex flex-col justify-between rounded-xl border border-border bg-card p-3 text-left transition-colors hover:border-primary"
          >
            <div
              class="flex h-20 w-full items-end justify-between rounded-lg border border-black/10 p-3"
              style={`background-color: ${token.hex}; color: ${token.lightText ? '#FFFFFF' : '#0F1D17'};`}
            >
              <span class="text-xs font-bold tabular-nums">{token.hex}</span>
              <span class="inline-flex items-center gap-1 text-[11px] font-semibold opacity-90">
                {#if copiedHex === token.hex}
                  <Check class="size-3.5" strokeWidth={2} aria-hidden="true" />
                  Tersalin
                {:else}
                  <Copy class="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                  Salin
                {/if}
              </span>
            </div>
            <div class="mt-3 px-1">
              <p class="font-display text-sm font-bold text-foreground">{token.name}</p>
              <p class="text-xs text-muted-foreground"><code>{token.varName}</code></p>
            </div>
          </button>
        {/each}
      </div>
    </section>

    <Separator />

    <section class="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle as="h2">Skala Tipografi (Poppins)</CardTitle>
          <CardDescription>
            Seluruh judul dan teks isi memakai keluarga font Poppins agar selaras dengan wireframe FigCraft.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4">
          <div class="space-y-1 border-b border-border pb-3">
            <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">Eyebrow Label</p>
            <p class="font-display text-3xl font-extrabold leading-tight tracking-tight">
              Display Hero Headline
            </p>
          </div>
          <div class="space-y-1 border-b border-border pb-3">
            <p class="font-display text-2xl font-bold leading-tight">Section Title 24px-30px</p>
            <p class="font-display text-lg font-semibold leading-snug">Card Title 16px-18px</p>
          </div>
          <div class="space-y-1.5">
            <p class="text-[15px] leading-relaxed text-muted-foreground">
              Paragraf isi (15px) dipakai pada sambutan kepala sekolah, artikel berita, dan deskripsi
              modul agar tetap nyaman dibaca di layar ponsel maupun desktop.
            </p>
            <p class="text-xs font-medium text-muted-foreground tabular-nums">
              Format utilitas tunggal: {sampleFormattedDate} · Ukuran PDF contoh: {sampleFormattedSize}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle as="h2">Varian Tombol (Layer 1)</CardTitle>
          <CardDescription>
            Setiap tombol memiliki target sentuh minimum 44px dan indikator fokus keyboard yang jelas.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-5">
          <div class="flex flex-wrap gap-2.5">
            <Button variant="default">Aksi Utama</Button>
            <Button variant="cta">Daftar SPMB</Button>
            <Button variant="secondary">Sekunder</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="destructive">Hapus Data</Button>
            <Button variant="default" disabled>Nonaktif</Button>
          </div>

          <div class="bg-brand-band rounded-xl p-5 text-white">
            <p class="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
              Varian Di Atas Pita Deep Forest
            </p>
            <div class="flex flex-wrap gap-2.5">
              <Button variant="cta">Daftar Sekarang</Button>
              <Button variant="glass-outline">Lihat Panduan</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>

    <section class="space-y-6">
      <SectionHeader
        eyebrow="Single Source of Truth"
        title="Registri Status & Kartu Metrik (Layer 2)"
        subtitle="Seluruh lencana CMS, Agenda, dan SPMB ditarik dari STATUS_REGISTRY tanpa duplikasi kelas warna."
      />

      <Card>
        <CardContent class="space-y-5 pt-6">
          <div>
            <p class="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              12 Status Resmi (CMS, Agenda, SPMB)
            </p>
            <div class="flex flex-wrap gap-2">
              {#each statuses as status}
                <StatusBadge {status} />
              {/each}
            </div>
          </div>

          <Separator />

          <div>
            <p class="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              4 Peran RBAC Resmi (Tanpa Super Admin)
            </p>
            <div class="flex flex-wrap gap-2">
              {#each allRoles as role}
                {@const meta = ROLE_REGISTRY[role]}
                <span
                  class={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                >
                  {role} · {meta.label}
                </span>
              {/each}
            </div>
          </div>
        </CardContent>
      </Card>

      <div class="grid gap-4 md:grid-cols-3">
        <StatCard
          label="Pendaftar Gelombang Aktif"
          value="[REAL DATA]"
          hint="Angka ditampilkan setelah gelombang SPMB dibuat pada Milestone 3."
          icon={Users}
        />
        <StatCard
          label="Dokumen Unduhan Resmi"
          value="[REAL DATA]"
          hint="Terkoneksi ke tabel public_downloads dan bucket cms-public."
          icon={FileText}
        />
        <div class="bg-brand-band rounded-xl p-1">
          <StatCard
            variant="band"
            label="Agenda Terdekat"
            value="[REAL DATA]"
            hint="Varian band untuk pita statistik beranda sekolah."
            icon={CalendarDays}
            class="h-full border-0 bg-transparent"
          />
        </div>
      </div>
    </section>

    <section class="space-y-6">
      <SectionHeader
        eyebrow="Ketahanan UI (R-27 · R-32 · R-39)"
        title="Tabs State Data, SmartImage, Formulir & Dialog"
        subtitle="Uji perpindahan tab dengan keyboard (panah kiri/kanan), state kosong/muat/gagal, serta dialog konfirmasi yang dapat ditutup dengan Escape."
      />

      <div class="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle as="h2">3 State Data Wajib (EmptyState)</CardTitle>
            <CardDescription>
              Pilih tab di bawah untuk memeriksa tampilan state kosong, memuat, dan gagal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs bind:value={activeStateTab}>
              <TabsList>
                <TabsTrigger value="empty">Empty State</TabsTrigger>
                <TabsTrigger value="loading">Loading State</TabsTrigger>
                <TabsTrigger value="error">Error State</TabsTrigger>
              </TabsList>

              <TabsContent value="empty">
                <EmptyState
                  variant="empty"
                  title="Belum ada dokumen pada kategori ini"
                  description="Admin atau Editor dapat mengunggah brosur SPMB, kalender akademik, atau surat edaran melalui menu Pusat Unduhan."
                  actionLabel="Kembali ke Beranda"
                  actionHref="/"
                />
              </TabsContent>

              <TabsContent value="loading">
                <EmptyState variant="loading" title="Memuat daftar dokumen sekolah" />
              </TabsContent>

              <TabsContent value="error">
                <EmptyState
                  variant="error"
                  title="Koneksi ke database terputus"
                  description={`Gagal mengambil data dari Supabase. Percobaan ulang: ${retryCount}x.`}
                  actionLabel="Coba Muat Ulang"
                  onAction={() => {
                    retryCount += 1;
                  }}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div class="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">SmartImage & Rasio Tetap (R-40)</CardTitle>
              <CardDescription>
                Fallback bermerek Emerald otomatis muncul saat URL foto kosong atau gagal dimuat.
              </CardDescription>
            </CardHeader>
            <CardContent class="grid grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <SmartImage
                  src={null}
                  alt="Placeholder fasilitas sekolah rasio 4 banding 3"
                  aspectClass="aspect-[4/3]"
                  fallbackLabel="[Foto Fasilitas · 4:3]"
                />
                <p class="text-xs text-muted-foreground">Fasilitas / Berita (4:3)</p>
              </div>
              <div class="space-y-1.5">
                <SmartImage
                  src={null}
                  alt="Placeholder potret guru rasio 4 banding 5"
                  aspectClass="aspect-[4/5]"
                  fallbackLabel="[Foto Guru · 4:5]"
                />
                <p class="text-xs text-muted-foreground">Guru & Staf (4:5)</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">Formulir & ConfirmDialog</CardTitle>
              <CardDescription>
                Contoh input berlabel jelas dan dialog konfirmasi yang mendukung tombol Escape.
              </CardDescription>
            </CardHeader>
            <CardContent class="space-y-4">
              <div class="space-y-1.5">
                <Label for="ds-title">Judul Dokumen Contoh</Label>
                <Input
                  id="ds-title"
                  bind:value={sampleTitle}
                  placeholder="Contoh: Brosur SPMB Tahun Ajaran Baru"
                />
              </div>
              <div class="space-y-1.5">
                <Label for="ds-notes">Catatan Verifikasi</Label>
                <Textarea
                  id="ds-notes"
                  bind:value={sampleNotes}
                  placeholder="Tulis catatan singkat..."
                />
              </div>
              <div class="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="destructive"
                  onclick={() => {
                    dialogOpen = true;
                  }}
                >
                  Buka Dialog Konfirmasi
                </Button>
                <span class="text-xs font-medium text-muted-foreground">{dialogResult}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>

    <section class="space-y-6 pb-8">
      <SectionHeader
        eyebrow="Blueprint Sidebar Admin (Page 12)"
        title="Simulasi Visibilitas Menu 10 Item Berdasarkan Peran"
        subtitle="Ganti peran staf di bawah untuk memverifikasi item menu yang tampil untuk Admin, Editor, dan Verifikator."
      />

      <Card>
        <CardContent class="space-y-5 pt-6">
          <div class="flex flex-wrap items-center gap-2">
            {#each staffPreviewRoles as role}
              <Button
                type="button"
                variant={previewRole === role ? 'default' : 'outline'}
                size="sm"
                aria-pressed={previewRole === role}
                onclick={() => {
                  previewRole = role;
                }}
              >
                <ShieldCheck class="size-4" strokeWidth={1.75} aria-hidden="true" />
                Peran: {role}
              </Button>
            {/each}
          </div>

          <div class="grid gap-6 lg:grid-cols-[300px_1fr]">
            <div class="rounded-2xl bg-[#0a362c] p-5 text-emerald-50">
              <div class="mb-5 flex items-center gap-2.5 border-b border-white/15 pb-4">
                <img
                  src={SCHOOL_IDENTITY.logoUrl}
                  alt={`Logo ${SCHOOL_IDENTITY.name}`}
                  width="36"
                  height="36"
                  loading="lazy"
                  decoding="async"
                  class="size-9 shrink-0 rounded-lg bg-white object-contain p-0.5"
                />
                <div>
                  <p class="font-display text-xs font-bold text-white">{SCHOOL_IDENTITY.shortName}</p>
                  <p class="text-[11px] text-emerald-200/80">Panel Admin Terpadu</p>
                </div>
              </div>

              <div class="space-y-5">
                {#each filteredSidebarGroups as group}
                  <div class="space-y-1.5">
                    <p class="px-2 text-[10px] font-bold uppercase tracking-[0.08em] text-emerald-300/80">
                      {group.label}
                    </p>
                    <ul class="space-y-1">
                      {#each group.items as item}
                        <li
                          class="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-emerald-50/90"
                        >
                          <span>{item.label}</span>
                          {#if item.badge}
                            <span class="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                              {item.badge}
                            </span>
                          {:else}
                            <span class="text-[10px] text-emerald-200/70">M{item.milestone}</span>
                          {/if}
                        </li>
                      {/each}
                    </ul>
                  </div>
                {/each}
              </div>
            </div>

            <div class="flex flex-col justify-between gap-4 rounded-xl border border-border bg-muted/60 p-5">
              <div class="space-y-2">
                <Badge variant="secondary">Role aktif: {previewRole}</Badge>
                <h3 class="font-display text-lg font-bold text-foreground">
                  {ROLE_REGISTRY[previewRole].label}
                </h3>
                <p class="text-sm leading-relaxed text-muted-foreground">
                  {ROLE_REGISTRY[previewRole].description}
                </p>
              </div>
              <Alert variant="info" title="Catatan Kontrak RBAC">
                Seluruh menu bersumber tunggal dari <code>src/lib/config/navigation.ts</code> dan
                penjagaan server memakai <code>canAccessAdminPath()</code> di <code>src/hooks.server.ts</code>.
              </Alert>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  </main>
</div>

<ConfirmDialog
  bind:open={dialogOpen}
  title="Konfirmasi Penghapusan Contoh"
  description="Dialog ini membuktikan perilaku buka, tutup lewat Escape, serta aksi konfirmasi yang tercatat."
  confirmLabel="Ya, Konfirmasi"
  cancelLabel="Batal"
  variant="destructive"
  onConfirm={() => {
    dialogResult = 'Aksi dikonfirmasi oleh pengguna.';
  }}
  onCancel={() => {
    dialogResult = 'Aksi dibatalkan oleh pengguna.';
  }}
/>
