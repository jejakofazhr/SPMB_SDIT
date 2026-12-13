<script lang="ts">
  import { EmptyState, SectionHeader, SmartImage } from '#lib/components/shared';
  import { Button } from '#lib/components/ui/button';
  import { Card, CardContent } from '#lib/components/ui/card';
  import type { PageData } from './$types';

  interface Props {
    data: PageData;
  }

  let { data }: Props = $props();
  const profile = $derived(data.schoolProfile);
</script>

<svelte:head>
  <title>Profil Sekolah | {data.settings.schoolName}</title>
  <meta
    name="description"
    content={`Visi, misi, identitas akreditasi, kurikulum, dan fasilitas belajar ${data.settings.schoolName}.`}
  />
</svelte:head>

<section class="border-b border-border bg-muted/60 py-10 lg:py-14">
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
    <nav aria-label="Breadcrumb" class="mb-3 text-xs font-medium text-muted-foreground">
      <a href="/" class="hover:text-primary hover:underline">Beranda</a>
      <span class="mx-1.5">/</span>
      <span class="text-foreground">Profil Sekolah</span>
    </nav>

    <SectionHeader
      headingLevel="h1"
      title={`Profil ${data.settings.schoolName}`}
      subtitle={data.settings.tagline ||
        'Visi, misi, identitas akreditasi, kurikulum terpadu, serta fasilitas lingkungan belajar sekolah.'}
      actionLabel="Direktori Guru & Staf"
      actionHref="/guru"
    />
  </div>
</section>

<section class="bg-background py-14 lg:py-16">
  <div class="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
    <div class="grid gap-8 lg:grid-cols-[1.05fr_1fr]">
      <div class="flex flex-col justify-between rounded-2xl bg-[#0a362c] p-7 text-white shadow-sm sm:p-9">
        <div class="space-y-3">
          <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
            Visi Sekolah
          </p>
          <p class="font-display text-xl font-bold leading-snug sm:text-2xl">
            {profile.vision ||
              'Rumusan Visi resmi sekolah dikelola langsung melalui menu Beranda & Profil Sekolah di Panel Admin.'}
          </p>
        </div>

        <div class="mt-8 grid gap-3 border-t border-white/15 pt-5 text-xs sm:grid-cols-3">
          <div class="rounded-lg bg-white/10 p-3">
            <p class="text-emerald-200/80">NPSN</p>
            <p class="mt-0.5 font-semibold text-white tabular-nums">
              {profile.npsn || '[REAL DATA]'}
            </p>
          </div>
          <div class="rounded-lg bg-white/10 p-3">
            <p class="text-emerald-200/80">Akreditasi</p>
            <p class="mt-0.5 font-semibold text-white">
              {profile.accreditation || '[REAL DATA]'}
            </p>
          </div>
          <div class="rounded-lg bg-white/10 p-3">
            <p class="text-emerald-200/80">Kurikulum</p>
            <p class="mt-0.5 font-semibold text-white">
              {profile.curriculum || '[REAL DATA]'}
            </p>
          </div>
        </div>
      </div>

      <Card class="p-7 sm:p-9">
        <p class="text-xs font-semibold uppercase tracking-[0.08em] text-primary">
          Misi & Arah Pembinaan
        </p>
        <h2 class="mt-1 font-display text-xl font-bold text-foreground">
          Langkah Strategis Pendidikan
        </h2>

        {#if profile.missions.length > 0}
          <ol class="mt-5 space-y-3.5">
            {#each profile.missions as mission, idx}
              <li class="flex items-start gap-3">
                <span
                  class="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-secondary font-display text-xs font-bold text-primary tabular-nums"
                >
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <p class="text-sm leading-relaxed text-muted-foreground">{mission}</p>
              </li>
            {/each}
          </ol>
        {:else}
          <div class="mt-5">
            <EmptyState
              variant="empty"
              title="Poin misi sekolah belum diisi"
              description="Admin atau Editor dapat menuliskan daftar misi sekolah melalui menu Beranda & Profil Sekolah."
            />
          </div>
        {/if}
      </Card>
    </div>

    <div class="space-y-6">
      <SectionHeader
        eyebrow="Sarana & Prasarana"
        title="Fasilitas & Lingkungan Belajar Sekolah"
        subtitle="Ruang belajar dan fasilitas pendukung kegiatan akademik serta pembiasaan ibadah."
        actionLabel="Kenali Guru & Staf"
        actionHref="/guru"
      />

      {#if profile.facilities.length > 0}
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {#each profile.facilities as facility}
            <Card class="overflow-hidden">
              <SmartImage
                src={facility.image_url}
                alt={facility.title}
                aspectClass="aspect-[4/3]"
                fallbackLabel={`[Foto ${facility.title} · 4:3]`}
                class="rounded-none border-0 border-b border-border"
              />
              <CardContent class="p-4">
                <h3 class="font-display text-base font-bold text-foreground">{facility.title}</h3>
                {#if facility.description}
                  <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {facility.description}
                  </p>
                {/if}
              </CardContent>
            </Card>
          {/each}
        </div>
      {:else}
        <EmptyState
          variant="empty"
          title="Daftar fasilitas belum ditambahkan"
          description="Tambahkan daftar ruang kelas, masjid/ruang tahfidz, perpustakaan, dan fasilitas lainnya melalui CMS Profil Sekolah."
        />
      {/if}
    </div>

    <div class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-muted p-6">
      <div class="space-y-1">
        <h2 class="font-display text-lg font-bold text-foreground">
          Ingin mengetahui informasi pendaftaran murid baru?
        </h2>
        <p class="text-sm text-muted-foreground">
          Pelajari syarat berkas, jadwal gelombang aktif, dan brosur resmi di halaman SPMB.
        </p>
      </div>
      <div class="flex flex-wrap gap-3">
        <Button href="/spmb" variant="cta">Lihat Info SPMB</Button>
        <Button href="/unduhan" variant="outline">Pusat Unduhan PDF</Button>
      </div>
    </div>
  </div>
</section>
