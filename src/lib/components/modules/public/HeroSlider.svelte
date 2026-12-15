<script lang="ts">
  import { ChevronLeft, ChevronRight, Pause, Play } from '@lucide/svelte';
  import { Button } from '#lib/components/ui/button';
  import type { ResolvedSiteSettings } from '#lib/server/services/cms.service';
  import type { AcademicYear, HeroSlide, RegistrationWave } from '#lib/types/database.types';

  interface Props {
    slides: Pick<HeroSlide, 'id' | 'eyebrow' | 'title' | 'subtitle' | 'image_url' |
      'primary_cta_label' | 'primary_cta_url' | 'secondary_cta_label' | 'secondary_cta_url'>[];
    settings: ResolvedSiteSettings;
    activeYear: Pick<AcademicYear, 'name'> | null;
    activeWave: Pick<RegistrationWave, 'name' | 'quota'> | null;
  }

  let { slides, settings, activeYear, activeWave }: Props = $props();

  let currentIndex = $state(0);
  let paused = $state(false);
  let hasTransitioned = $state(false);

  const safeIndex = $derived(slides.length > 0 ? currentIndex % slides.length : 0);
  const currentSlide = $derived(slides[safeIndex] ?? null);

  function goToSlide(nextIndex: number) {
    if (slides.length <= 1) return;
    const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
    if (normalized !== safeIndex) {
      hasTransitioned = true;
      currentIndex = normalized;
    }
  }

  $effect(() => {
    if (slides.length <= 1 || paused) return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = setInterval(() => {
      hasTransitioned = true;
      currentIndex = (currentIndex + 1) % slides.length;
    }, 6500);

    return () => clearInterval(timer);
  });

  function prevSlide() {
    goToSlide(currentIndex - 1);
  }

  function nextSlide() {
    goToSlide(currentIndex + 1);
  }
</script>

<section aria-label="Sorotan utama sekolah" class="relative overflow-hidden bg-[#0a362c] text-white">
  {#if currentSlide}
    <div class="relative min-h-[440px] sm:min-h-[520px] lg:min-h-[560px]">
      {#key currentSlide.id}
        <img
          src={currentSlide.image_url}
          alt={currentSlide.title}
          width="1440"
          height="640"
          loading="eager"
          fetchpriority={safeIndex === 0 ? 'high' : undefined}
          decoding="async"
          class={`absolute inset-0 h-full w-full object-cover ${
            hasTransitioned ? 'animate-hero-fade' : ''
          }`}
        />
      {/key}
      <div class="bg-hero-scrim absolute inset-0" aria-hidden="true"></div>

      <div class="relative mx-auto flex min-h-[440px] max-w-7xl flex-col justify-end px-4 py-12 sm:min-h-[520px] sm:px-6 lg:min-h-[560px] lg:px-8 lg:py-16">
        {#key currentSlide.id}
          <div class={`max-w-3xl space-y-4 ${hasTransitioned ? 'animate-hero-rise' : ''}`}>
            {#if currentSlide.eyebrow}
              <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
                {currentSlide.eyebrow}
              </p>
            {/if}

            <h1 class="font-display text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
              {currentSlide.title}
            </h1>

            {#if currentSlide.subtitle}
              <p class="max-w-2xl text-base leading-relaxed text-emerald-50/90 sm:text-lg">
                {currentSlide.subtitle}
              </p>
            {/if}

            <div class="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              {#if currentSlide.primary_cta_label && currentSlide.primary_cta_url}
                <Button href={currentSlide.primary_cta_url} variant="cta" size="lg">
                  {currentSlide.primary_cta_label}
                </Button>
              {:else}
                <Button href="/spmb" variant="cta" size="lg">Informasi SPMB</Button>
              {/if}

              {#if currentSlide.secondary_cta_label && currentSlide.secondary_cta_url}
                <Button href={currentSlide.secondary_cta_url} variant="glass-outline" size="lg">
                  {currentSlide.secondary_cta_label}
                </Button>
              {:else}
                <Button href="/profil" variant="glass-outline" size="lg">Profil Sekolah</Button>
              {/if}
            </div>
          </div>
        {/key}

        {#if slides.length > 1}
          <div class="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
            <div class="flex items-center gap-2" role="tablist" aria-label="Pilih slide hero">
              {#each slides as slide, idx}
                <button
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  onclick={() => goToSlide(idx)}
                  class={`h-2.5 rounded-full transition-[width,background-color] duration-200 ${
                    idx === safeIndex ? 'w-8 bg-accent' : 'w-2.5 bg-white/40 hover:bg-white/70'
                  }`}
                ></button>
              {/each}
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                onclick={() => {
                  paused = !paused;
                }}
                aria-label={paused ? 'Lanjutkan putar otomatis slide' : 'Jeda putar otomatis slide'}
                aria-pressed={paused}
                class="inline-flex size-10 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                {#if paused}
                  <Play class="size-4" strokeWidth={1.75} aria-hidden="true" />
                {:else}
                  <Pause class="size-4" strokeWidth={1.75} aria-hidden="true" />
                {/if}
              </button>
              <button
                type="button"
                onclick={prevSlide}
                aria-label="Slide sebelumnya"
                class="inline-flex size-10 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft class="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onclick={nextSlide}
                aria-label="Slide berikutnya"
                class="inline-flex size-10 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight class="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <div class="bg-brand-band">
      <div class="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div class="grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div class="space-y-5">
            <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
              {settings.ctaEyebrow}
            </p>
            <h1 class="font-display text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-5xl">
              {settings.schoolName}
            </h1>
            <p class="max-w-2xl text-base leading-relaxed text-emerald-100/90 sm:text-lg">
              {settings.tagline ||
                'Portal resmi informasi profil kelembagaan, kegiatan pendidikan, dan Sistem Penerimaan Murid Baru (SPMB) daring.'}
            </p>
            <div class="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
              <Button href="/spmb" variant="cta" size="lg">Informasi & Alur SPMB</Button>
              <Button href="/profil" variant="glass-outline" size="lg">Kenali Profil Sekolah</Button>
            </div>
          </div>

          <div class="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-xs">
            <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
              Status Gelombang SPMB
            </p>
            {#if activeYear && activeWave}
              <p class="mt-2 font-display text-xl font-bold text-white">
                Tahun Ajaran {activeYear.name} · {activeWave.name}
              </p>
              <p class="mt-1 text-sm text-emerald-100/85">
                Kuota gelombang: {activeWave.quota} calon murid.
              </p>
              <div class="mt-4">
                <Button href="/register" variant="cta" size="sm">Buat Akun Pendaftar</Button>
              </div>
            {:else}
              <p class="mt-2 font-display text-lg font-bold text-white">
                Jadwal gelombang sedang disiapkan panitia
              </p>
              <p class="mt-1 text-sm text-emerald-100/85">
                Pantau pengumuman resmi di Pusat Unduhan atau halaman Info SPMB.
              </p>
              <div class="mt-4">
                <Button href="/unduhan" variant="glass-outline" size="sm">Buka Pusat Unduhan</Button>
              </div>
            {/if}
          </div>
        </div>
      </div>
    </div>
  {/if}
</section>
