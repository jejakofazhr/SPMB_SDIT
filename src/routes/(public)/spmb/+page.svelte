<script lang="ts">
  import { CalendarDays, CheckCircle2, FileCheck2 } from '@lucide/svelte';
  import { EmptyState, SectionHeader } from '#lib/components/shared';
  import { Badge } from '#lib/components/ui/badge';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent, CardHeader, CardTitle } from '#lib/components/ui/card';
  import { formatSpmbSchedule } from '#lib/utils/format';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();

  const steps = [
    {
      num: '01',
      title: 'Buat Akun Orang Tua / Calon Siswa',
      desc: 'Daftar menggunakan email aktif dan nomor WhatsApp untuk mengakses Portal Pendaftar SPMB.'
    },
    {
      num: '02',
      title: 'Isi Formulir 4 Tahap + Simpan Draf',
      desc: 'Lengkapi biodata calon siswa, data orang tua/wali, asal sekolah, dan pilihan jalur seleksi.'
    },
    {
      num: '03',
      title: 'Unggah Dokumen Persyaratan Privat',
      desc: 'Unggah Pas Foto, Kartu Keluarga, Akta Kelahiran, dan berkas pendukung secara aman.'
    },
    {
      num: '04',
      title: 'Pantau Verifikasi & Unduh Kartu PDF',
      desc: 'Lacak status verifikasi panitia secara real-time dan unduh bukti pendaftaran ber-QR Code.'
    }
  ];

  const requirements = [
    {
      title: 'Dokumen Identitas Wajib',
      items: ['Pas Foto terbaru calon peserta didik (JPG/PNG)', 'Scan/Foto Kartu Keluarga (KK)', 'Scan/Foto Akta Kelahiran']
    },
    {
      title: 'Dokumen Akademik & Pendukung',
      items: ['Surat Keterangan Lulus TK/RA (bila tersedia)', 'Sertifikat prestasi (khusus jalur Prestasi)', 'Kartu KIP/PKH atau surat keterangan (khusus jalur Afirmasi)']
    }
  ];
</script>

<svelte:head>
  <title>Informasi SPMB | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Informasi gelombang, kuota, alur 4 langkah pendaftaran, dan syarat berkas SPMB ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="bg-brand-band py-14 text-white lg:py-16">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <div class="max-w-3xl space-y-4">
      <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
        Sistem Penerimaan Murid Baru (SPMB)
      </p>
      <h1 class="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
        Informasi Pendaftaran {data.settings.schoolName}
      </h1>
      <p class="text-base leading-relaxed text-emerald-100/90">
        Proses pendaftaran dilakukan secara daring dengan pelacakan status verifikasi berkas yang
        transparan.
      </p>
      <div class="flex flex-wrap gap-3 pt-2">
        <Button href="/register" variant="cta" size="lg">Daftar Akun SPMB</Button>
        <Button href="/login" variant="glass-outline" size="lg">Masuk Portal Pendaftar</Button>
        <Button href="/unduhan" variant="glass-outline" size="lg">Unduh Brosur PDF</Button>
      </div>
    </div>
  </div>
</section>

<section class="bg-background py-14 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
    <div class="space-y-6">
      <SectionHeader
        eyebrow="Jadwal & Kuota Aktif"
        title={data.activeYear ? `Tahun Ajaran ${data.activeYear.name}` : 'Gelombang Pendaftaran'}
        subtitle="Status gelombang ditarik langsung dari pengaturan SPMB panitia sekolah."
      />

      {#if data.activeYear && data.waves.length > 0}
        <div class="grid gap-5 md:grid-cols-2">
          {#each data.waves as wave}
            <Card class="p-6">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <Badge variant="secondary">{wave.isOpen ? 'Gelombang Dibuka' : wave.remainingQuota === 0 ? 'Kuota Penuh' : 'Di Luar Jadwal'}</Badge>
                  <h2 class="mt-2 font-display text-xl font-bold text-foreground">{wave.name}</h2>
                </div>
                <span class="rounded-lg bg-muted px-3 py-1.5 text-xs font-bold text-foreground tabular-nums">
                  Sisa {wave.remainingQuota}/{wave.quota}
                </span>
              </div>
              <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  class="h-full rounded-full bg-primary"
                  style={`width: ${Math.min(100, Math.round(((wave.quota - wave.remainingQuota) / Math.max(1, wave.quota)) * 100))}%`}
                ></div>
              </div>
              {#if wave.description}
                <p class="mt-2 text-sm text-muted-foreground">{wave.description}</p>
              {/if}
              <p class="mt-4 flex items-center gap-2 text-xs font-medium text-primary tabular-nums">
                <CalendarDays class="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{formatSpmbSchedule(wave.start_at)} s.d. {formatSpmbSchedule(wave.end_at)}</span>
              </p>
            </Card>
          {/each}
        </div>
      {:else}
        <EmptyState
          variant="empty"
          title="Pendaftaran ditutup"
          description="Jadwal dan kuota gelombang SPMB akan tampil otomatis setelah Admin mengaktifkan Tahun Ajaran dan Gelombang."
          actionLabel="Cek Pusat Unduhan"
          actionHref="/unduhan"
        />
      {/if}
    </div>

    <div class="space-y-6">
      <SectionHeader
        eyebrow="Tahapan Daring"
        title="Alur 4 Langkah Pendaftaran"
      />
      <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {#each steps as step}
          <Card class="p-5">
            <span class="inline-flex size-9 items-center justify-center rounded-lg bg-secondary font-display text-sm font-bold text-primary tabular-nums">
              {step.num}
            </span>
            <h3 class="mt-3 font-display text-base font-bold text-foreground">{step.title}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
          </Card>
        {/each}
      </div>
    </div>

    <div class="space-y-4">
      <SectionHeader
        eyebrow="Persiapan Berkas"
        title="Syarat Dokumen Pendaftaran"
      />
      <div class="grid gap-4 md:grid-cols-2">
        {#each requirements as group, index}
          <details
            open={index === 0}
            class="rounded-xl border border-border bg-card p-5"
          >
            <summary class="flex items-center justify-between gap-3 font-display text-base font-bold text-foreground">
              <span class="inline-flex items-center gap-2">
                <FileCheck2 class="size-5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                {group.title}
              </span>
            </summary>
            <ul class="mt-4 space-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
              {#each group.items as item}
                <li class="flex items-start gap-2">
                  <CheckCircle2 class="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={1.75} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              {/each}
            </ul>
          </details>
        {/each}
      </div>
    </div>
  </div>
</section>
