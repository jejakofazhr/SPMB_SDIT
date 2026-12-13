<script lang="ts">
  import { ArrowLeft, ShieldCheck, FileCheck2, BellRing } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { SCHOOL_IDENTITY } from '#lib/config/navigation';

  interface Props {
    children?: Snippet;
  }

  let { children }: Props = $props();
</script>

<div class="min-h-screen bg-workspace lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
  <aside
    class="hidden flex-col justify-between bg-(image:--feature-surface) px-10 py-9 text-feature-foreground lg:flex xl:px-14"
    aria-label="Informasi Portal Sekolah"
  >
    <div>
      <a
        href="/"
        class="inline-flex items-center gap-3 rounded-lg text-white transition-opacity hover:opacity-90"
      >
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="44"
          height="44"
          decoding="async"
          class="size-11 shrink-0 rounded-xl bg-white object-contain p-1"
        />
        <div>
          <p class="font-display text-sm font-bold leading-tight text-white">
            {SCHOOL_IDENTITY.name}
          </p>
          <p class="text-xs text-feature-muted">{SCHOOL_IDENTITY.portalLabel}</p>
        </div>
      </a>

      </div>

    <div class="max-w-lg py-14">
      <div class="space-y-4">
        <p class="text-xs font-semibold uppercase tracking-[0.08em] text-amber-300">
          Penerimaan Murid Baru
        </p>
        <h2 class="font-display text-3xl font-semibold leading-tight xl:text-4xl text-white">
          Mulai perjalanan sekolah di SDIT Insan Mulia.
        </h2>
        <p class="text-base leading-relaxed text-feature-muted">
          Daftar, lengkapi berkas calon siswa, dan ikuti proses penerimaan melalui portal sekolah.
        </p>
      </div>

      <ul class="mt-8 divide-y divide-white/15 border-y border-white/15 text-sm text-feature-foreground">
        <li class="flex items-center gap-3 py-3.5">
          <ShieldCheck class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Isi dan simpan biodata calon siswa</span>
        </li>
        <li class="flex items-center gap-3 py-3.5">
          <FileCheck2 class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Unggah dokumen pendaftaran secara privat</span>
        </li>
        <li class="flex items-center gap-3 py-3.5">
          <BellRing class="mt-0.5 size-5 shrink-0 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
          <span>Pantau hasil verifikasi dari panitia</span>
        </li>
      </ul>
    </div>

    <div class="flex items-center justify-between border-t border-white/15 pt-6 text-xs text-emerald-200/80">
      <span>{SCHOOL_IDENTITY.shortName}</span>
      <a href="/spmb" class="underline underline-offset-4 hover:text-white">Informasi SPMB</a>
    </div>
  </aside>

  <div class="flex min-h-screen flex-col">
    <header class="flex items-center justify-between border-b border-border bg-background px-4 py-3.5 sm:px-6 lg:hidden">
      <a href="/" class="inline-flex items-center gap-2.5">
        <img
          src={SCHOOL_IDENTITY.logoUrl}
          alt={`Logo ${SCHOOL_IDENTITY.name}`}
          width="36"
          height="36"
          decoding="async"
          class="size-9 shrink-0 rounded-lg border border-border/80 bg-white object-contain p-0.5"
        />
        <span class="font-display text-sm font-bold text-foreground">
          {SCHOOL_IDENTITY.shortName}
        </span>
      </a>
      <a
        href="/"
        class="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
        Beranda
      </a>
    </header>

    <main class="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:p-12">
      <div class="w-full max-w-[30rem] space-y-4">
        <div class="hidden lg:block">
          <a
            href="/"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft class="size-4" strokeWidth={1.75} aria-hidden="true" />
            Kembali ke Beranda
          </a>
        </div>

        {@render children?.()}
      </div>
    </main>
  </div>
</div>
